const test = require("node:test");
const assert = require("node:assert/strict");
const { executeNativeCode } = require("../electron/compiler.cjs");

test("JavaScript 函数模式会逐项评测并保留用户输出", async () => {
  const result = await executeNativeCode({
    language: "javascript",
    mode: "function",
    code: "function solution(nums) { console.log('checked'); return nums.reduce((sum, value) => sum + value, 0); }",
    tests: [
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 }
    ]
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.cases.map((item) => item.passed), [true, true]);
  assert.match(result.output, /checked/);
});

test("JavaScript 完整程序模式会隔离运行每个标准输入用例", async () => {
  const result = await executeNativeCode({
    language: "javascript",
    mode: "program",
    code: "const fs = require('fs'); const values = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number); console.log(values.reduce((sum, value) => sum + value, 0));",
    cases: [
      { input: "1 2 3\n", expected: "6" },
      { input: "10 -3\n", expected: "7" }
    ]
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.cases.map((item) => item.passed), [true, true]);
});

test("评测服务拒绝无效请求", async () => {
  const result = await executeNativeCode({ language: "ruby", mode: "program", code: "", cases: [] });
  assert.equal(result.ok, false);
  assert.match(result.error, /不支持的编程语言/);
});
