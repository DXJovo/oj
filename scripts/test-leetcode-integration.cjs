const path = require("path");
const { fetchLeetCodeProblem } = require("../electron/leetcode.cjs");
const { executeNativeCode } = require("../electron/compiler.cjs");

async function main() {
  const slug = "maximum-number-of-vowels-in-a-substring-of-given-length";
  const cacheDir = path.join(__dirname, "..", ".catalog-test-cache");
  const detail = await fetchLeetCodeProblem(slug, cacheDir);
  const metadata = JSON.parse(detail.metaData);
  const checks = {
    number: detail.number === "1456",
    chineseTitle: detail.title.includes("元音"),
    richContent: detail.contentHtml.length > 500,
    parameters: Array.isArray(metadata.params) && metadata.params.length === 2,
    examples: detail.exampleTestcases.split(/\r?\n/).filter(Boolean).length >= 6,
    snippets: detail.codeSnippets.length >= 4,
    cached: detail.source === "network" || detail.source === "cache"
  };
  if (Object.values(checks).some((value) => !value)) throw new Error(`题面接入校验失败：${JSON.stringify(checks)}`);
  const localRun = await executeNativeCode({
    language: "javascript",
    mode: "function",
    code: `function solution(s, k) {
  let count = 0;
  let best = 0;
  for (let index = 0; index < s.length; index += 1) {
    count += "aeiou".includes(s[index]) ? 1 : 0;
    if (index >= k) count -= "aeiou".includes(s[index - k]) ? 1 : 0;
    best = Math.max(best, count);
  }
  return best;
}`,
    tests: [
      { args: ["abciiidef", 3], expected: 3 },
      { args: ["aeiou", 2], expected: 2 },
      { args: ["leetcode", 3], expected: 2 }
    ]
  });
  checks.localCompiler = localRun.ok && localRun.cases?.length === 3 && localRun.cases.every((item) => item.passed);
  if (!checks.localCompiler) throw new Error(`本地样例评测失败：${JSON.stringify(localRun)}`);
  console.log(JSON.stringify({ slug, source: detail.source, checks }, null, 2));
}

main().catch((error) => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
