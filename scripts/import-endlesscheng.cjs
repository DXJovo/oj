const fs = require("fs/promises");
const path = require("path");

const SOURCE_URL = "https://leetcode.cn/discuss/post/3141566/ru-he-ke-xue-shua-ti-by-endlesscheng-q3yd/";

const categories = [
  { id: "sliding-window", title: "滑动窗口与双指针", subtitle: "定长 / 不定长 / 单序列 / 双序列 / 三指针 / 分组循环", postId: "0viNMK" },
  { id: "binary-search", title: "二分算法", subtitle: "二分答案 / 最小化最大值 / 最大化最小值 / 第 K 小", postId: "SqopEo" },
  { id: "monotonic-stack", title: "单调栈", subtitle: "基础 / 矩形面积 / 贡献法 / 最小字典序", postId: "9oZFK9" },
  { id: "grid", title: "网格图", subtitle: "DFS / BFS / 综合应用", postId: "YiXPXW" },
  { id: "bitwise", title: "位运算", subtitle: "基础 / 性质 / 拆位 / 试填 / 恒等式 / 思维", postId: "dHn9Vk" },
  { id: "graph", title: "图论算法", subtitle: "DFS / BFS / 拓扑排序 / 基环树 / 最短路 / 最小生成树 / 网络流", postId: "01LUak" },
  { id: "dynamic-programming", title: "动态规划", subtitle: "入门 / 背包 / 划分 / 状态机 / 区间 / 状压 / 数位 / 树形 / 博弈 / 概率期望", postId: "tXLS3i" },
  { id: "data-structures", title: "常用数据结构", subtitle: "枚举技巧 / 前缀和 / 差分 / 栈 / 队列 / 堆 / 字典树 / 并查集 / 树状数组 / 线段树", postId: "mOr1u6" },
  { id: "mathematics", title: "数学算法", subtitle: "数论 / 组合 / 概率期望 / 博弈 / 计算几何 / 随机算法", postId: "IYT3ss" },
  { id: "greedy", title: "贪心与思维", subtitle: "基本贪心 / 反悔 / 区间 / 字典序 / 数学 / 构造", postId: "g6KTKL" },
  { id: "linked-tree-backtracking", title: "链表、树与回溯", subtitle: "前后指针 / 快慢指针 / DFS / BFS / 直径 / LCA", postId: "K0n2gO" },
  { id: "string", title: "字符串", subtitle: "KMP / Z 函数 / Manacher / 字符串哈希 / AC 自动机 / 后缀数组 / 子序列自动机", postId: "SJFwQI" }
];

function decodeHtml(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function plainText(value) {
  return decodeHtml(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function difficultyFromRating(rating) {
  if (!rating) return "未知";
  if (rating < 1400) return "简单";
  if (rating < 1900) return "中等";
  return "困难";
}

function parsePage(html, category) {
  let section = category.title;
  let subsection = "基础";
  let order = 0;
  const entries = [];
  const tokenPattern = /<h([2-4])[^>]*>([\s\S]*?)<\/h\1>|<li[^>]*>([\s\S]*?)<\/li>/gi;
  for (const token of html.matchAll(tokenPattern)) {
    if (token[1]) {
      const heading = plainText(token[2]).replace(/^§\s*/, "");
      if (!heading) continue;
      if (token[1] === "2") {
        section = heading;
        subsection = "基础";
      } else {
        subsection = heading;
      }
      continue;
    }

    const itemHtml = token[3];
    const trailingText = plainText(itemHtml);
    const ratingMatch = trailingText.match(/(?:^|\s)(\d{3,4})(?:\s|$)/);
    const rating = ratingMatch ? Number(ratingMatch[1]) : undefined;
    const anchorPattern = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    for (const anchor of itemHtml.matchAll(anchorPattern)) {
      const label = plainText(anchor[2]);
      const titleMatch = label.match(/^(\d+)\.\s*(.+)$/);
      if (!titleMatch) continue;
      const href = decodeHtml(anchor[1]);
      let target = href;
      try {
        const parsed = new URL(href, "https://leetcode.cn");
        target = parsed.pathname === "/link/" ? parsed.searchParams.get("target") || href : parsed.href;
      } catch {}
      const problemMatch = target.match(/^https:\/\/leetcode\.cn\/problems\/([^/?#]+)\/?(?:[?#].*)?$/);
      if (!problemMatch) continue;
      entries.push({
        slug: problemMatch[1],
        number: titleMatch[1],
        title: titleMatch[2].trim(),
        url: `https://leetcode.cn/problems/${problemMatch[1]}/`,
        rating,
        difficulty: difficultyFromRating(rating),
        track: { categoryId: category.id, section, subsection, order: order++ }
      });
    }
  }
  return entries;
}

async function main() {
  const allEntries = [];
  const categoryRows = [];
  for (const category of categories) {
    const sourceUrl = `https://leetcode.cn/discuss/post/${category.postId}/`;
    const response = await fetch(sourceUrl, { headers: { "user-agent": "Mozilla/5.0 CodeFlow Catalog Importer" } });
    if (!response.ok) throw new Error(`${category.title} 请求失败：${response.status}`);
    const entries = parsePage(await response.text(), category);
    if (!entries.length) throw new Error(`${category.title} 未解析到题目`);
    allEntries.push(...entries);
    categoryRows.push({ ...category, sourceUrl, count: new Set(entries.map((entry) => entry.slug)).size });
    console.log(`${category.title}: ${entries.length}`);
  }

  const problemMap = new Map();
  for (const entry of allEntries) {
    const existing = problemMap.get(entry.slug);
    if (existing) {
      if (!existing.tracks.some((track) => track.categoryId === entry.track.categoryId && track.section === entry.track.section && track.subsection === entry.track.subsection)) {
        existing.tracks.push(entry.track);
      }
      if (!existing.rating && entry.rating) {
        existing.rating = entry.rating;
        existing.difficulty = entry.difficulty;
      }
    } else {
      const { track, ...problem } = entry;
      problemMap.set(entry.slug, { id: `catalog:${entry.slug}`, ...problem, tracks: [track] });
    }
  }

  const output = `// Generated by scripts/import-endlesscheng.cjs from ${SOURCE_URL}\n` +
    `export type CatalogDifficulty = "简单" | "中等" | "困难" | "未知";\n\n` +
    `export type StudyCategory = { id: string; title: string; subtitle: string; postId: string; sourceUrl: string; count: number };\n` +
    `export type StudyTrack = { categoryId: string; section: string; subsection: string; order: number };\n` +
    `export type StudyProblem = { id: string; slug: string; number: string; title: string; url: string; rating?: number; difficulty: CatalogDifficulty; tracks: StudyTrack[] };\n\n` +
    `export const studyCatalogSource = ${JSON.stringify(SOURCE_URL)};\n` +
    `export const studyCategories: StudyCategory[] = ${JSON.stringify(categoryRows, null, 2)};\n\n` +
    `export const studyProblems: StudyProblem[] = ${JSON.stringify([...problemMap.values()], null, 2)};\n`;

  const target = path.join(__dirname, "..", "src", "studyCatalog.generated.ts");
  await fs.writeFile(target, output, "utf8");
  console.log(`总计 ${problemMap.size} 道去重题目，已写入 ${target}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
