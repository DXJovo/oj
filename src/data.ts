export type Platform = "LeetCode" | "牛客" | "本地";
export type Difficulty = "简单" | "中等" | "困难";
export type ProblemStatus = "todo" | "attempted" | "solved";

export type TestCase = {
  args: unknown[];
  expected: unknown;
  hidden?: boolean;
};

export type Problem = {
  id: string;
  platform: Platform;
  number: string;
  title: string;
  difficulty: Difficulty;
  acceptance: number;
  tags: string[];
  category: string;
  url: string;
  description: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  starter: string;
  tests: TestCase[];
  contentHtml?: string;
  sampleOnly?: boolean;
  cacheSource?: "network" | "cache";
};

const jsStarter = (params: string, body = "") =>
  `function solution(${params}) {\n  ${body || "// 在这里编写你的解法"}\n}\n`;

export const problems: Problem[] = [
  {
    id: "lc-1",
    platform: "LeetCode",
    number: "1",
    title: "两数之和",
    difficulty: "简单",
    acceptance: 53.8,
    tags: ["数组", "哈希表"],
    category: "数据结构",
    url: "https://leetcode.cn/problems/two-sum/",
    description:
      "给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出和为目标值的两个整数，并返回它们的数组下标。你可以假设每种输入只会对应一个答案。",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" }
    ],
    constraints: ["2 <= nums.length <= 10⁴", "只会存在一个有效答案", "不能重复使用同一个元素"],
    starter: jsStarter("nums, target", "const seen = new Map();\n  // 继续完成"),
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1], hidden: true }
    ]
  },
  {
    id: "lc-20",
    platform: "LeetCode",
    number: "20",
    title: "有效的括号",
    difficulty: "简单",
    acceptance: 44.5,
    tags: ["栈", "字符串"],
    category: "数据结构",
    url: "https://leetcode.cn/problems/valid-parentheses/",
    description:
      "给定一个只包括圆括号、方括号和花括号的字符串 s，判断字符串是否有效。左括号必须用相同类型的右括号闭合，并以正确顺序闭合。",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" }
    ],
    constraints: ["1 <= s.length <= 10⁴", "s 仅由括号字符组成"],
    starter: jsStarter("s"),
    tests: [
      { args: ["()[]{}"], expected: true },
      { args: ["(]"], expected: false },
      { args: ["([{}])"], expected: true, hidden: true }
    ]
  },
  {
    id: "lc-21",
    platform: "LeetCode",
    number: "21",
    title: "合并两个有序链表",
    difficulty: "简单",
    acceptance: 66.8,
    tags: ["链表", "递归"],
    category: "数据结构",
    url: "https://leetcode.cn/problems/merge-two-sorted-lists/",
    description:
      "将两个升序链表合并为一个新的升序链表并返回。新链表由拼接给定的两个链表的所有节点组成。在本地练习中使用数组模拟链表。",
    examples: [{ input: "list1 = [1,2,4], list2 = [1,3,4]", output: "[1,1,2,3,4,4]" }],
    constraints: ["两个列表中的节点数目范围是 [0, 50]", "节点值按非递减顺序排列"],
    starter: jsStarter("list1, list2"),
    tests: [
      { args: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
      { args: [[], []], expected: [] },
      { args: [[], [0]], expected: [0], hidden: true }
    ]
  },
  {
    id: "lc-53",
    platform: "LeetCode",
    number: "53",
    title: "最大子数组和",
    difficulty: "中等",
    acceptance: 55.1,
    tags: ["数组", "动态规划", "分治"],
    category: "算法",
    url: "https://leetcode.cn/problems/maximum-subarray/",
    description:
      "给你一个整数数组 nums，请你找出一个具有最大和的连续子数组，返回其最大和。请尝试使用 O(n) 的算法解决。",
    examples: [
      { input: "nums = [-2,1,-3,4,-1,2,1,-5,4]", output: "6", explanation: "连续子数组 [4,-1,2,1] 的和最大" }
    ],
    constraints: ["1 <= nums.length <= 10⁵", "-10⁴ <= nums[i] <= 10⁴"],
    starter: jsStarter("nums"),
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23, hidden: true }
    ]
  },
  {
    id: "lc-70",
    platform: "LeetCode",
    number: "70",
    title: "爬楼梯",
    difficulty: "简单",
    acceptance: 54.2,
    tags: ["记忆化搜索", "数学", "动态规划"],
    category: "算法",
    url: "https://leetcode.cn/problems/climbing-stairs/",
    description:
      "假设你正在爬楼梯，需要 n 阶才能到达楼顶。每次可以爬 1 或 2 个台阶，计算有多少种不同的方法可以爬到楼顶。",
    examples: [
      { input: "n = 2", output: "2" },
      { input: "n = 3", output: "3" }
    ],
    constraints: ["1 <= n <= 45"],
    starter: jsStarter("n"),
    tests: [
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [10], expected: 89, hidden: true }
    ]
  },
  {
    id: "lc-121",
    platform: "LeetCode",
    number: "121",
    title: "买卖股票的最佳时机",
    difficulty: "简单",
    acceptance: 58.9,
    tags: ["数组", "动态规划"],
    category: "算法",
    url: "https://leetcode.cn/problems/best-time-to-buy-and-sell-stock/",
    description:
      "给定数组 prices，第 i 个元素表示某支股票第 i 天的价格。选择某一天买入，并在未来某一天卖出，返回能够获得的最大利润。",
    examples: [{ input: "prices = [7,1,5,3,6,4]", output: "5" }],
    constraints: ["1 <= prices.length <= 10⁵", "0 <= prices[i] <= 10⁴"],
    starter: jsStarter("prices"),
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
      { args: [[2, 4, 1]], expected: 2, hidden: true }
    ]
  },
  {
    id: "lc-200",
    platform: "LeetCode",
    number: "200",
    title: "岛屿数量",
    difficulty: "中等",
    acceptance: 60.4,
    tags: ["深度优先搜索", "广度优先搜索", "并查集"],
    category: "算法",
    url: "https://leetcode.cn/problems/number-of-islands/",
    description:
      "给你一个由 '1'（陆地）和 '0'（水）组成的二维网格，请你计算网格中岛屿的数量。岛屿由水平或垂直方向相邻的陆地连接而成。",
    examples: [{ input: 'grid = [["1","1","0"],["0","1","0"],["1","0","1"]]', output: "3" }],
    constraints: ["m == grid.length", "n == grid[i].length", "网格仅由 '0' 或 '1' 组成"],
    starter: jsStarter("grid"),
    tests: [
      { args: [[["1", "1", "0"], ["0", "1", "0"], ["1", "0", "1"]]], expected: 3 },
      { args: [[["1", "1"], ["1", "1"]]], expected: 1 },
      { args: [[["0"]]], expected: 0, hidden: true }
    ]
  },
  {
    id: "lc-215",
    platform: "LeetCode",
    number: "215",
    title: "数组中的第K个最大元素",
    difficulty: "中等",
    acceptance: 64.1,
    tags: ["数组", "分治", "堆", "快速选择"],
    category: "数据结构",
    url: "https://leetcode.cn/problems/kth-largest-element-in-an-array/",
    description:
      "给定整数数组 nums 和整数 k，请返回数组中第 k 个最大的元素。注意是排序后的第 k 个最大元素，而不是第 k 个不同元素。",
    examples: [{ input: "nums = [3,2,1,5,6,4], k = 2", output: "5" }],
    constraints: ["1 <= k <= nums.length <= 10⁵"],
    starter: jsStarter("nums, k"),
    tests: [
      { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
      { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 },
      { args: [[1], 1], expected: 1, hidden: true }
    ]
  },
  {
    id: "nc-bm1",
    platform: "牛客",
    number: "BM1",
    title: "反转链表",
    difficulty: "简单",
    acceptance: 61.7,
    tags: ["链表", "双指针"],
    category: "数据结构",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "给定一个单链表的头结点，请反转该链表并返回反转后链表的头结点。本地练习以数组表示链表节点顺序。",
    examples: [{ input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" }],
    constraints: ["0 <= 节点数 <= 1000"],
    starter: jsStarter("head"),
    tests: [
      { args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
      { args: [[1]], expected: [1] },
      { args: [[]], expected: [], hidden: true }
    ]
  },
  {
    id: "nc-bm5",
    platform: "牛客",
    number: "BM5",
    title: "合并K个已排序的链表",
    difficulty: "困难",
    acceptance: 48.6,
    tags: ["链表", "堆", "分治"],
    category: "数据结构",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "合并 k 个升序链表并将结果作为一个升序链表返回。本地练习中每个链表使用数组表示。",
    examples: [{ input: "lists = [[1,4,5],[1,3,4],[2,6]]", output: "[1,1,2,3,4,4,5,6]" }],
    constraints: ["0 <= k <= 10⁴", "所有链表元素总数不超过 10⁴"],
    starter: jsStarter("lists"),
    tests: [
      { args: [[[1, 4, 5], [1, 3, 4], [2, 6]]], expected: [1, 1, 2, 3, 4, 4, 5, 6] },
      { args: [[]], expected: [] },
      { args: [[[], [1]]], expected: [1], hidden: true }
    ]
  },
  {
    id: "nc-bm19",
    platform: "牛客",
    number: "BM19",
    title: "寻找峰值",
    difficulty: "中等",
    acceptance: 49.3,
    tags: ["二分查找", "数组"],
    category: "算法",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "给定一个长度为 n 的数组 nums，请返回任意一个峰值的索引。峰值元素严格大于相邻元素，可假设数组两侧为负无穷。",
    examples: [{ input: "nums = [2,4,1,2,7,8,4]", output: "1 或 5" }],
    constraints: ["1 <= nums.length <= 2 * 10⁵", "相邻元素不相等"],
    starter: jsStarter("nums"),
    tests: [
      { args: [[1, 2, 3, 1]], expected: 2 },
      { args: [[1]], expected: 0 },
      { args: [[1, 2]], expected: 1, hidden: true }
    ]
  },
  {
    id: "nc-bm30",
    platform: "牛客",
    number: "BM30",
    title: "二叉搜索树与双向链表",
    difficulty: "中等",
    acceptance: 45.8,
    tags: ["树", "中序遍历", "递归"],
    category: "数据结构",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "输入一棵二叉搜索树，将该二叉搜索树转换成一个排序的双向链表。本地练习使用数组模拟树的中序结果。",
    examples: [{ input: "values = [10,6,14,4,8,12,16]", output: "[4,6,8,10,12,14,16]" }],
    constraints: ["节点值互不相同", "节点数不超过 1000"],
    starter: jsStarter("values"),
    tests: [
      { args: [[10, 6, 14, 4, 8, 12, 16]], expected: [4, 6, 8, 10, 12, 14, 16] },
      { args: [[]], expected: [] },
      { args: [[2, 1, 3]], expected: [1, 2, 3], hidden: true }
    ]
  },
  {
    id: "nc-bm50",
    platform: "牛客",
    number: "BM50",
    title: "两数之和",
    difficulty: "简单",
    acceptance: 56.3,
    tags: ["数组", "哈希表"],
    category: "数据结构",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "给出一个整型数组 numbers 和目标值 target，请返回两个加起来等于 target 的数字下标。牛客版本下标从 1 开始。",
    examples: [{ input: "numbers = [3,2,4], target = 6", output: "[2,3]" }],
    constraints: ["数组中必定存在答案", "返回下标从 1 开始"],
    starter: jsStarter("numbers, target"),
    tests: [
      { args: [[3, 2, 4], 6], expected: [2, 3] },
      { args: [[20, 70, 110, 150], 90], expected: [1, 2] },
      { args: [[1, 5, 3], 4], expected: [1, 3], hidden: true }
    ]
  },
  {
    id: "nc-bm65",
    platform: "牛客",
    number: "BM65",
    title: "最长公共子序列（二）",
    difficulty: "中等",
    acceptance: 39.7,
    tags: ["字符串", "动态规划"],
    category: "算法",
    url: "https://www.nowcoder.com/exam/oj/ta?tpId=295",
    description:
      "给定两个字符串 s1 和 s2，返回它们最长的公共子序列。如果不存在公共子序列则返回空字符串。",
    examples: [{ input: 's1 = "1A2C3D4B56", s2 = "B1D23A456A"', output: '"123456"' }],
    constraints: ["1 <= 字符串长度 <= 5000"],
    starter: jsStarter("s1, s2"),
    tests: [
      { args: ["abcde", "ace"], expected: "ace" },
      { args: ["abc", "abc"], expected: "abc" },
      { args: ["abc", "def"], expected: "", hidden: true }
    ]
  }
];

export const categories = [
  { name: "数组与字符串", tags: ["数组", "字符串", "哈希表"], color: "#13b884" },
  { name: "链表、栈与队列", tags: ["链表", "栈", "队列"], color: "#3b82f6" },
  { name: "树与图", tags: ["树", "图", "并查集"], color: "#8b5cf6" },
  { name: "动态规划", tags: ["动态规划", "记忆化搜索"], color: "#f59e0b" },
  { name: "搜索与回溯", tags: ["深度优先搜索", "广度优先搜索", "回溯"], color: "#ef6461" },
  { name: "排序与二分", tags: ["排序", "二分查找", "快速选择", "堆"], color: "#0ea5e9" }
];
