const fs = require("fs/promises");
const path = require("path");

const LEETCODE_QUERY = `query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionFrontendId
    title
    translatedTitle
    content
    translatedContent
    difficulty
    stats
    topicTags { name translatedName slug }
    codeSnippets { lang langSlug code }
    exampleTestcases
    sampleTestCase
    metaData
  }
}`;

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    return null;
  }
}

async function fetchLeetCodeProblem(slug, cacheDir) {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,160}$/.test(slug)) throw new Error("题目标识无效。");
  const cacheFile = path.join(cacheDir, `${slug}.json`);
  const cached = await readJson(cacheFile);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("https://leetcode.cn/graphql/", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0 CodeFlow Desktop",
        referer: `https://leetcode.cn/problems/${slug}/`
      },
      body: JSON.stringify({ operationName: "questionData", variables: { titleSlug: slug }, query: LEETCODE_QUERY }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`力扣题面请求失败（${response.status}）。`);
    const payload = await response.json();
    const question = payload?.data?.question;
    if (!question) throw new Error("力扣没有返回这道题的公开题面。");
    const detail = {
      slug,
      number: question.questionFrontendId,
      title: question.translatedTitle || question.title,
      contentHtml: question.translatedContent || question.content || "",
      difficulty: question.difficulty,
      stats: question.stats,
      tags: (question.topicTags || []).map((tag) => tag.translatedName || tag.name).filter(Boolean),
      codeSnippets: question.codeSnippets || [],
      exampleTestcases: question.exampleTestcases || question.sampleTestCase || "",
      metaData: question.metaData || "{}",
      cachedAt: new Date().toISOString()
    };
    await fs.mkdir(cacheDir, { recursive: true });
    await fs.writeFile(cacheFile, JSON.stringify(detail), "utf8");
    return { ...detail, source: "network" };
  } catch (error) {
    if (cached) return { ...cached, source: "cache" };
    if (error?.name === "AbortError") throw new Error("获取题面超时，请检查网络后重试。");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { fetchLeetCodeProblem };
