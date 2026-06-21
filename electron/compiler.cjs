const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const runtimeCache = new Map();

function commandPath(names) {
  for (const name of names) {
    const lookup = process.platform === "win32"
      ? spawnSync("where.exe", [name], { encoding: "utf8", windowsHide: true })
      : spawnSync("which", [name], { encoding: "utf8" });
    const found = lookup.status === 0 ? lookup.stdout.split(/\r?\n/).find(Boolean) : null;
    if (found) return found.trim();
  }
  return null;
}

function inspectRuntime(key, names, versionArgs = ["--version"]) {
  if (runtimeCache.has(key)) return runtimeCache.get(key);
  const executable = commandPath(names);
  if (!executable) {
    const missing = { available: false };
    runtimeCache.set(key, missing);
    return missing;
  }
  const result = spawnSync(executable, versionArgs, { encoding: "utf8", windowsHide: true });
  const version = `${result.stdout || ""}\n${result.stderr || ""}`.trim().split(/\r?\n/)[0];
  const runtime = { available: result.status === 0, executable, version };
  runtimeCache.set(key, runtime);
  return runtime;
}

function detectRuntimes() {
  const python = inspectRuntime("python", ["python", "python3"]);
  const cpp = inspectRuntime("cpp", ["g++", "clang++"]);
  const javac = inspectRuntime("javac", ["javac"]);
  const java = inspectRuntime("java", ["java"]);
  return {
    python: publicRuntime(python),
    cpp: publicRuntime(cpp),
    java: { available: javac.available && java.available, version: javac.available && java.available ? javac.version : undefined }
  };
}

function publicRuntime(runtime) {
  return { available: runtime.available, version: runtime.version };
}

function runProcess(command, args, { cwd, input = "", timeout = 5000, env } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env, windowsHide: true, shell: false });
    let stdout = "";
    let stderr = "";
    let finished = false;
    const limit = 256 * 1024;
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      child.kill("SIGKILL");
      resolve({ code: -1, stdout, stderr, timedOut: true });
    }, timeout);

    child.stdout.on("data", (chunk) => { if (stdout.length < limit) stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { if (stderr.length < limit) stderr += chunk.toString(); });
    child.on("error", (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: error.message, timedOut: false });
    });
    child.on("close", (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut: false });
    });
    if (input) child.stdin.write(input);
    child.stdin.end();
  });
}

function validateRequest(request) {
  if (!request || !["javascript", "python", "cpp", "java"].includes(request.language)) throw new Error("不支持的编程语言。");
  if (typeof request.code !== "string" || request.code.length > 100000) throw new Error("代码内容无效或过长。");
  if (!['program', 'function'].includes(request.mode)) throw new Error("评测模式无效。");
  if (request.mode === "program") {
    if (!Array.isArray(request.cases) || request.cases.length > 50) throw new Error("测试用例无效。");
    for (const item of request.cases) {
      if (typeof item.input !== "string" || typeof item.expected !== "string") throw new Error("测试用例格式无效。");
    }
  } else if (!Array.isArray(request.tests) || request.tests.length > 50 || request.tests.some((item) => !Array.isArray(item.args))) {
    throw new Error("函数测试用例无效。");
  }
  return request;
}

async function executeNativeCode(rawRequest) {
  let request;
  try {
    request = validateRequest(rawRequest);
  } catch (error) {
    return { ok: false, output: "", error: error.message };
  }

  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), "codeflow-"));
  try {
    if (request.mode === "function") return await runFunctionCode(request, workdir);
    if (request.language === "javascript") return await runJavaScript(request, workdir);
    if (request.language === "python") return await runPython(request, workdir);
    if (request.language === "cpp") return await runCpp(request, workdir);
    return await runJava(request, workdir);
  } catch (error) {
    return { ok: false, output: "", error: error instanceof Error ? error.message : "编译环境运行失败。" };
  } finally {
    await fs.rm(workdir, { recursive: true, force: true }).catch(() => {});
  }
}

async function runFunctionCode(request, workdir) {
  if (request.language === "javascript") return runFunctionJavaScript(request, workdir);
  if (request.language === "python") return runFunctionPython(request, workdir);
  if (request.language === "cpp") return runFunctionCpp(request, workdir);
  return runFunctionJava(request, workdir);
}

async function runFunctionJavaScript(request, workdir) {
  const source = path.join(workdir, "main.js");
  const harness = `${request.code}\n\n(async () => {\n  const tests = ${JSON.stringify(request.tests)};\n  for (let index = 0; index < tests.length; index += 1) {\n    const actual = await solution(...structuredClone(tests[index].args));\n    process.stdout.write("\\n__CODEFLOW_RESULT__:" + index + ":" + JSON.stringify(actual ?? null) + "\\n");\n  }\n})().catch((error) => { console.error(error?.stack || error); process.exitCode = 1; });\n`;
  await fs.writeFile(source, harness, "utf8");
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: "1" };
  const run = await runProcess(process.execPath, [source], { cwd: workdir, env, timeout: 6000 });
  return functionRunResult(run, request.tests);
}

async function runFunctionPython(request, workdir) {
  const runtime = inspectRuntime("python", ["python", "python3"]);
  if (!runtime.available) return unavailable("Python");
  const source = path.join(workdir, "main.py");
  const harness = `import copy\nimport json\n\n${request.code}\n\n_codeflow_tests = json.loads(${JSON.stringify(JSON.stringify(request.tests))})\nfor _index, _test in enumerate(_codeflow_tests):\n    _actual = solution(*copy.deepcopy(_test["args"]))\n    print("__CODEFLOW_RESULT__:" + str(_index) + ":" + json.dumps(_actual, ensure_ascii=False, separators=(",", ":")))\n`;
  await fs.writeFile(source, harness, "utf8");
  const compiled = await runProcess(runtime.executable, ["-m", "py_compile", source], { cwd: workdir, timeout: 10000 });
  if (compiled.code !== 0) return compileFailure(compiled, "Python 语法检查失败。");
  const run = await runProcess(runtime.executable, [source], { cwd: workdir, timeout: 6000 });
  return functionRunResult(run, request.tests);
}

function cppLiteral(value) {
  if (Array.isArray(value)) {
    const sample = value.find((item) => item !== null && item !== undefined);
    const childType = cppValueType(sample ?? 0);
    return `vector<${childType}>{${value.map(cppLiteral).join(",")}}`;
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return `${Number(value) || 0}LL`;
}

function cppValueType(value) {
  if (Array.isArray(value)) {
    const sample = value.find((item) => item !== null && item !== undefined);
    return `vector<${cppValueType(sample ?? 0)}>`;
  }
  if (typeof value === "string") return "string";
  if (typeof value === "boolean") return "bool";
  return "long long";
}

async function runFunctionCpp(request, workdir) {
  const runtime = inspectRuntime("cpp", ["g++", "clang++"]);
  if (!runtime.available) return unavailable("C++");
  const source = path.join(workdir, "main.cpp");
  const executable = path.join(workdir, process.platform === "win32" ? "main.exe" : "main");
  const calls = request.tests.map((test, index) => `  { auto actual = solution(${test.args.map(cppLiteral).join(", ")}); cout << "\\n__CODEFLOW_RESULT__:${index}:" << cfJson(actual) << '\\n'; }`).join("\n");
  const harness = `${request.code}\n\nstring cfEscape(const string& value) { string out = "\\\""; for (char ch : value) { if (ch == '\\\\' || ch == '\\"') out += '\\\\'; out += ch; } return out + "\\\""; }\nstring cfJson(const string& value) { return cfEscape(value); }\nstring cfJson(const char* value) { return cfEscape(value); }\nstring cfJson(bool value) { return value ? "true" : "false"; }\ntemplate <typename T, typename enable_if<is_arithmetic<T>::value && !is_same<T, bool>::value, int>::type = 0> string cfJson(T value) { return to_string(value); }\ntemplate <typename T> string cfJson(const vector<T>& values) { string out = "["; for (size_t i = 0; i < values.size(); ++i) { if (i) out += ","; out += cfJson(values[i]); } return out + "]"; }\n\nint main() {\n${calls}\n  return 0;\n}\n`;
  await fs.writeFile(source, harness, "utf8");
  const compiled = await runProcess(runtime.executable, [source, "-std=c++17", "-O2", "-o", executable], { cwd: workdir, timeout: 15000 });
  if (compiled.code !== 0) return compileFailure(compiled, "C++ 编译失败。");
  const run = await runProcess(executable, [], { cwd: workdir, timeout: 6000 });
  return functionRunResult(run, request.tests);
}

function javaLiteral(value) {
  if (Array.isArray(value)) {
    const sample = value.find((item) => item !== null && item !== undefined);
    const childType = javaValueType(sample ?? 0);
    return `new ${childType}[]{${value.map(javaLiteral).join(",")}}`;
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return String(value);
  return `${Number(value) || 0}L`;
}

function javaValueType(value) {
  if (Array.isArray(value)) {
    const sample = value.find((item) => item !== null && item !== undefined);
    return `${javaValueType(sample ?? 0)}[]`;
  }
  if (typeof value === "string") return "String";
  if (typeof value === "boolean") return "boolean";
  return "long";
}

async function runFunctionJava(request, workdir) {
  const javac = inspectRuntime("javac", ["javac"]);
  const java = inspectRuntime("java", ["java"]);
  if (!javac.available || !java.available) return unavailable("Java");
  const source = path.join(workdir, "Main.java");
  const calls = request.tests.map((test, index) => `    System.out.println("__CODEFLOW_RESULT__:${index}:" + toJson(Solution.solution(${test.args.map(javaLiteral).join(", ")})));`).join("\n");
  const harness = `${request.code}\n\nclass Main {\n  static String escape(String value) { return "\\\"" + value.replace("\\\\", "\\\\\\\\").replace("\\\"", "\\\\\\\"") + "\\\""; }\n  static String toJson(Object value) {\n    if (value == null) return "null";\n    if (value instanceof String) return escape((String) value);\n    if (value instanceof Boolean || value instanceof Number) return String.valueOf(value);\n    if (value.getClass().isArray()) {\n      StringJoiner out = new StringJoiner(",", "[", "]");\n      for (int i = 0; i < java.lang.reflect.Array.getLength(value); i++) out.add(toJson(java.lang.reflect.Array.get(value, i)));\n      return out.toString();\n    }\n    return escape(String.valueOf(value));\n  }\n  public static void main(String[] args) {\n${calls}\n  }\n}\n`;
  await fs.writeFile(source, harness, "utf8");
  const compiled = await runProcess(javac.executable, ["-encoding", "UTF-8", source], { cwd: workdir, timeout: 15000 });
  if (compiled.code !== 0) return compileFailure(compiled, "Java 编译失败。");
  const run = await runProcess(java.executable, ["-cp", workdir, "Main"], { cwd: workdir, timeout: 6000 });
  return functionRunResult(run, request.tests);
}

function functionRunResult(run, tests) {
  const marker = "__CODEFLOW_RESULT__:";
  const actualByIndex = new Map();
  const visibleOutput = [];
  for (const line of run.stdout.replace(/\r\n/g, "\n").split("\n")) {
    if (!line.startsWith(marker)) {
      if (line.trim()) visibleOutput.push(line);
      continue;
    }
    const separator = line.indexOf(":", marker.length);
    const index = Number(line.slice(marker.length, separator));
    try { actualByIndex.set(index, JSON.parse(line.slice(separator + 1))); } catch { actualByIndex.set(index, line.slice(separator + 1)); }
  }
  const results = tests.map((test, index) => {
    const actual = actualByIndex.get(index);
    return {
      passed: actualByIndex.has(index) && JSON.stringify(actual) === JSON.stringify(test.expected),
      output: typeof actual === "string" ? actual : JSON.stringify(actual ?? null),
      expected: typeof test.expected === "string" ? test.expected : JSON.stringify(test.expected)
    };
  });
  const incomplete = results.some((_item, index) => !actualByIndex.has(index));
  const error = run.timedOut ? "运行超时：函数测试超过 6 秒。" : run.code !== 0 ? (run.stderr || "函数运行异常退出。") : incomplete ? "部分测试未返回结果。" : undefined;
  return { ok: !error, cases: results, output: visibleOutput.join("\n"), error, timedOut: run.timedOut };
}

async function runJavaScript(request, workdir) {
  const source = path.join(workdir, "main.js");
  await fs.writeFile(source, request.code, "utf8");
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: "1" };
  return runCases(process.execPath, [source], request.cases, { cwd: workdir, env });
}

async function runPython(request, workdir) {
  const runtime = inspectRuntime("python", ["python", "python3"]);
  if (!runtime.available) return unavailable("Python");
  const source = path.join(workdir, "main.py");
  await fs.writeFile(source, request.code, "utf8");
  const compiled = await runProcess(runtime.executable, ["-m", "py_compile", source], { cwd: workdir, timeout: 10000 });
  if (compiled.code !== 0) return compileFailure(compiled, "Python 语法检查失败。");
  return runCases(runtime.executable, [source], request.cases, { cwd: workdir });
}

async function runCpp(request, workdir) {
  const runtime = inspectRuntime("cpp", ["g++", "clang++"]);
  if (!runtime.available) return unavailable("C++");
  const source = path.join(workdir, "main.cpp");
  const executable = path.join(workdir, process.platform === "win32" ? "main.exe" : "main");
  await fs.writeFile(source, request.code, "utf8");
  const compiled = await runProcess(runtime.executable, [source, "-std=c++17", "-O2", "-o", executable], { cwd: workdir, timeout: 15000 });
  if (compiled.code !== 0) return compileFailure(compiled, "C++ 编译失败。");
  return runCases(executable, [], request.cases, { cwd: workdir });
}

async function runJava(request, workdir) {
  const javac = inspectRuntime("javac", ["javac"]);
  const java = inspectRuntime("java", ["java"]);
  if (!javac.available || !java.available) return unavailable("Java");
  const source = path.join(workdir, "Main.java");
  await fs.writeFile(source, request.code, "utf8");
  const compiled = await runProcess(javac.executable, ["-encoding", "UTF-8", source], { cwd: workdir, timeout: 15000 });
  if (compiled.code !== 0) return compileFailure(compiled, "Java 编译失败。");
  return runCases(java.executable, ["-cp", workdir, "Main"], request.cases, { cwd: workdir });
}

async function runCases(command, args, cases, options) {
  const results = [];
  for (let index = 0; index < cases.length; index += 1) {
    const item = cases[index];
    const run = await runProcess(command, args, { ...options, input: item.input, timeout: 4000 });
    const caseResult = {
      passed: run.code === 0 && normalizeOutput(run.stdout) === normalizeOutput(item.expected),
      output: run.stdout.trimEnd(),
      expected: item.expected.trimEnd()
    };
    results.push(caseResult);
    if (run.timedOut) return { ok: false, cases: results, output: formatOutputs(results), error: `测试 ${index + 1} 运行超时：超过 4 秒。`, timedOut: true };
    if (run.code !== 0) return { ok: false, cases: results, output: formatOutputs(results), error: run.stderr || `测试 ${index + 1} 异常退出。` };
  }
  return { ok: true, cases: results, output: formatOutputs(results) };
}

function normalizeOutput(value) {
  return value.replace(/\r\n/g, "\n").split("\n").map((line) => line.trimEnd()).join("\n").trim();
}

function formatOutputs(results) {
  if (results.length === 1) return results[0].output || "（无输出）";
  return results.map((item, index) => `[测试 ${index + 1}]\n${item.output || "（无输出）"}`).join("\n\n");
}

function compileFailure(result, fallback) {
  return { ok: false, output: result.stdout || "", error: result.stderr || fallback, timedOut: result.timedOut };
}

function unavailable(label) {
  return { ok: false, output: "", error: `未检测到 ${label} 本地编译环境，请先安装并加入 PATH。` };
}

module.exports = { detectRuntimes, executeNativeCode };
