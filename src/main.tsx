import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditor, Position } from "monaco-editor";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Braces,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  Flame,
  FolderHeart,
  Gauge,
  Github,
  Globe2,
  House,
  Import,
  LayoutDashboard,
  Lightbulb,
  ListFilter,
  Moon,
  MoreHorizontal,
  Network,
  PanelLeftClose,
  Play,
  Plus,
  RefreshCcw,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  SquareTerminal,
  Star,
  Sun,
  Target,
  TimerReset,
  Trophy,
  UserRound,
  X
} from "lucide-react";
import { categories, problems, type Difficulty, type Platform, type Problem } from "./data";
import { studyCatalogSource, studyCategories, studyProblems, type CatalogDifficulty, type StudyProblem } from "./studyCatalog.generated";
import { dateKey, loadState, saveState, type UserState } from "./storage";
import "./styles.css";

type Page = "dashboard" | "problems" | "workspace" | "analytics" | "assistant" | "favorites";
type NavigationPage = Exclude<Page, "workspace">;
type Modal = "profile" | "import" | null;
type LanguageId = "javascript" | "python" | "cpp" | "java";
type RuntimeInfo = { available: boolean; version?: string };
type ConsoleTab = "tests" | "output";

const CodeEditor = React.lazy(() => import("./CodeEditor"));

const languages: Array<{ id: LanguageId; label: string }> = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python 3" },
  { id: "cpp", label: "C++ 17" },
  { id: "java", label: "Java" }
];

const monacoLanguage: Record<LanguageId, string> = {
  javascript: "javascript",
  python: "python",
  cpp: "cpp",
  java: "java"
};

const languageExtension: Record<LanguageId, string> = {
  javascript: "js",
  python: "py",
  cpp: "cpp",
  java: "java"
};

let monacoConfigured = false;

function configureMonaco(monaco: Monaco) {
  if (monacoConfigured) return;
  monacoConfigured = true;
  monaco.editor.defineTheme("codeflow-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6F7C8B", fontStyle: "italic" },
      { token: "keyword", foreground: "C792EA" },
      { token: "string", foreground: "A8D990" },
      { token: "number", foreground: "F6C177" },
      { token: "type", foreground: "78DCE8" }
    ],
    colors: {
      "editor.background": "#171C23",
      "editor.foreground": "#D7E0EA",
      "editorLineNumber.foreground": "#596573",
      "editorLineNumber.activeForeground": "#AAB6C4",
      "editorCursor.foreground": "#78E6C1",
      "editor.selectionBackground": "#315B704D",
      "editor.inactiveSelectionBackground": "#315B7030",
      "editorIndentGuide.background1": "#29313B",
      "editorIndentGuide.activeBackground1": "#465362",
      "editorSuggestWidget.background": "#202832",
      "editorSuggestWidget.border": "#394553",
      "editorSuggestWidget.selectedBackground": "#2B594D"
    }
  });
  monaco.editor.defineTheme("codeflow-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7A8694", fontStyle: "italic" },
      { token: "keyword", foreground: "7C3AED" },
      { token: "string", foreground: "16784B" },
      { token: "number", foreground: "B45309" },
      { token: "type", foreground: "0369A1" }
    ],
    colors: {
      "editor.background": "#F7F9FC",
      "editor.foreground": "#263241",
      "editorLineNumber.foreground": "#A4AFBC",
      "editorLineNumber.activeForeground": "#536173",
      "editorCursor.foreground": "#0EAA7B",
      "editor.selectionBackground": "#A7E8D366",
      "editor.inactiveSelectionBackground": "#A7E8D333",
      "editorIndentGuide.background1": "#E3E8EF",
      "editorIndentGuide.activeBackground1": "#BCC6D2",
      "editorSuggestWidget.background": "#FFFFFF",
      "editorSuggestWidget.border": "#DCE3EA",
      "editorSuggestWidget.selectedBackground": "#E3F7F0"
    }
  });

  const snippets: Record<string, Array<{ label: string; detail: string; insertText: string }>> = {
    javascript: [
      { label: "for-index", detail: "索引循环", insertText: "for (let ${1:i} = 0; ${1:i} < ${2:nums}.length; ${1:i}++) {\n  ${3}\n}" },
      { label: "map", detail: "创建 Map", insertText: "const ${1:seen} = new Map();" },
      { label: "sort-number", detail: "数字升序排序", insertText: "${1:nums}.sort((a, b) => a - b);" }
    ],
    python: [
      { label: "for-enumerate", detail: "带下标遍历", insertText: "for ${1:i}, ${2:value} in enumerate(${3:nums}):\n    ${4:pass}" },
      { label: "dict", detail: "创建字典", insertText: "${1:seen} = {}" },
      { label: "sort", detail: "原地排序", insertText: "${1:nums}.sort()" },
      { label: "list-comprehension", detail: "列表推导式", insertText: "[${1:x} for ${1:x} in ${2:items} if ${3:condition}]" }
    ],
    cpp: [
      { label: "for-index", detail: "索引循环", insertText: "for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n  ${3}\n}" },
      { label: "vector", detail: "创建 vector", insertText: "vector<${1:int}> ${2:values};" },
      { label: "unordered-map", detail: "创建哈希表", insertText: "unordered_map<${1:long long}, ${2:long long}> ${3:seen};" },
      { label: "sort", detail: "升序排序", insertText: "sort(${1:nums}.begin(), ${1:nums}.end());" }
    ],
    java: [
      { label: "for-index", detail: "索引循环", insertText: "for (int ${1:i} = 0; ${1:i} < ${2:nums}.length; ${1:i}++) {\n  ${3}\n}" },
      { label: "hash-map", detail: "创建 HashMap", insertText: "Map<${1:Long}, ${2:Long}> ${3:seen} = new HashMap<>();" },
      { label: "sort", detail: "数组排序", insertText: "Arrays.sort(${1:nums});" },
      { label: "array-list", detail: "创建 ArrayList", insertText: "List<${1:Long}> ${2:values} = new ArrayList<>();" }
    ]
  };

  Object.entries(snippets).forEach(([language, entries]) => {
    monaco.languages.registerCompletionItemProvider(language, {
      provideCompletionItems(model: MonacoEditor.ITextModel, position: Position) {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        };
        return {
          suggestions: entries.map((entry) => ({
            ...entry,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range
          }))
        };
      }
    });
  });
}

const platformUrls = {
  LeetCode: "https://leetcode.cn/problemset/",
  牛客: "https://www.nowcoder.com/exam/oj"
};

const navItems: Array<{ id: NavigationPage; label: string; shortLabel: string; icon: React.ElementType }> = [
  { id: "dashboard", label: "首页面板", shortLabel: "首页", icon: LayoutDashboard },
  { id: "problems", label: "题库总览", shortLabel: "题库", icon: BookOpen },
  { id: "assistant", label: "AI 助手", shortLabel: "助手", icon: Sparkles },
  { id: "analytics", label: "数据统计", shortLabel: "统计", icon: BarChart3 },
  { id: "favorites", label: "我的收藏", shortLabel: "收藏", icon: FolderHeart }
];

function openExternal(url: string) {
  if (window.desktop) return window.desktop.openExternal(url);
  window.open(url, "_blank", "noopener,noreferrer");
  return Promise.resolve(true);
}

function cls(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}

function displayValue(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function App() {
  const params = new URLSearchParams(window.location.search);
  const requestedPage = params.get("page");
  const requestedProblem = params.get("problem");
  const availablePages: Page[] = ["dashboard", "problems", "workspace", "analytics", "assistant", "favorites"];
  const initialPage = availablePages.includes(requestedPage as Page) ? (requestedPage as Page) : "dashboard";
  const [page, setPage] = useState<Page>(initialPage);
  const requestedProblemExists = problems.some((problem) => problem.id === requestedProblem) || studyProblems.some((problem) => problem.id === requestedProblem);
  const [selectedId, setSelectedId] = useState(requestedProblemExists ? requestedProblem! : "lc-1");
  const [state, setState] = useState<UserState>(loadState);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState("");
  const dark = state.theme === "dark";

  useEffect(() => {
    saveState(state);
  }, [state]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selected = problems.find((problem) => problem.id === selectedId);
  const selectedCatalog = studyProblems.find((problem) => problem.id === selectedId);
  const solvedCount = studyProblems.filter((problem) => catalogProblemStatus(problem, state) === "solved").length
    + problems.filter((problem) => problem.platform !== "LeetCode" && state.statuses[problem.id] === "solved").length;
  const trackedCount = studyProblems.length + problems.filter((problem) => problem.platform !== "LeetCode").length;

  const updateState = (patch: Partial<UserState>) => setState((current) => ({ ...current, ...patch }));

  const openProblem = (id: string) => {
    setSelectedId(id);
    setState((current) => ({
      ...current,
      recent: [id, ...current.recent.filter((item) => item !== id)].slice(0, 6),
      lastOpenedAt: { ...current.lastOpenedAt, [id]: new Date().toISOString() }
    }));
    setPage("workspace");
  };

  return (
    <div className="app-shell">
      <Header
        page={page}
        setPage={setPage}
        dark={dark}
        setDark={(value) => updateState({ theme: value ? "dark" : "light" })}
        name={state.name}
        onProfile={() => setModal("profile")}
        notify={setToast}
      />
      <main className={cls("main", page === "workspace" && "main-workspace")}>
        {page === "dashboard" && (
          <Dashboard
            state={state}
            solvedCount={solvedCount}
            trackedCount={trackedCount}
            openProblem={openProblem}
            goProblems={() => setPage("problems")}
            goAnalytics={() => setPage("analytics")}
            openImport={() => setModal("import")}
          />
        )}
        {page === "problems" && (
          <ProblemLibrary
            state={state}
            openProblem={openProblem}
            setState={setState}
            openImport={() => setModal("import")}
          />
        )}
        {page === "workspace" && (
          selectedCatalog ? (
            <CatalogWorkspace
              catalogProblem={selectedCatalog}
              state={state}
              setState={setState}
              onBack={() => setPage("problems")}
              notify={setToast}
              dark={dark}
            />
          ) : (
            <Workspace
              problem={selected ?? problems[0]}
              state={state}
              setState={setState}
              onBack={() => setPage("problems")}
              notify={setToast}
              dark={dark}
            />
          )
        )}
        {page === "assistant" && <AssistantPage state={state} setState={setState} openProblem={openProblem} notify={setToast} />}
        {page === "analytics" && <Analytics state={state} openProblem={openProblem} />}
        {page === "favorites" && (
          <Favorites state={state} openProblem={openProblem} setState={setState} />
        )}
      </main>
      <nav className="mobile-nav" aria-label="主导航">
        {navItems.map((item) => {
          const Icon = item.icon;
          return <button key={item.id} className={cls(page === item.id && "active")} onClick={() => setPage(item.id)}><Icon size={19} /><span>{item.shortLabel}</span></button>;
        })}
      </nav>
      {modal === "profile" && (
        <ProfileModal state={state} onClose={() => setModal(null)} onSave={updateState} />
      )}
      {modal === "import" && (
        <ImportModal
          onClose={() => setModal(null)}
          notify={setToast}
          goProblems={() => setPage("problems")}
        />
      )}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}

function Header({
  page,
  setPage,
  dark,
  setDark,
  name,
  onProfile,
  notify
}: {
  page: Page;
  setPage: (page: Page) => void;
  dark: boolean;
  setDark: (value: boolean) => void;
  name: string;
  onProfile: () => void;
  notify: (message: string) => void;
}) {
  return (
    <header className="topbar">
      <button className="brand" onClick={() => setPage("dashboard")}>
        <span className="brand-mark">
          <span />
          <span />
        </span>
        <span>CodeFlow</span>
        <small>刷题台</small>
      </button>
      <nav className="nav-tabs">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={cls(page === item.id && "active")}
            onClick={() => setPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button className="icon-button" title={dark ? "切换浅色模式" : "切换深色模式"} onClick={() => setDark(!dark)}>
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <button className="icon-button notification" title="通知" onClick={() => notify("暂无新通知")}>
          <Bell size={19} />
        </button>
        <button className="profile-button" onClick={onProfile}>
          <span className="avatar">{name.slice(0, 1)}</span>
          <span>{name}</span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}

function Dashboard({
  state,
  solvedCount,
  trackedCount,
  openProblem,
  goProblems,
  goAnalytics,
  openImport
}: {
  state: UserState;
  solvedCount: number;
  trackedCount: number;
  openProblem: (id: string) => void;
  goProblems: () => void;
  goAnalytics: () => void;
  openImport: () => void;
}) {
  const todayCount = state.activity[dateKey()] ?? 0;
  const progress = Math.min(100, Math.round((todayCount / state.goal) * 100));
  const recentProblems = state.recent.map(findPracticeItem).filter(Boolean) as Array<Problem | StudyProblem>;
  const recommendation = problems.find((problem) => state.statuses[problem.id] !== "solved") ?? problems[0];
  const streak = calculateStreak(state.activity);
  const longestStreak = calculateLongestStreak(state.activity);
  const solvedThisWeek = sumRecentDays(state.activity, 7);
  const secondsThisWeek = sumRecentDays(state.studyByDate, 7);
  const topicStats = calculateTopicStats(state);
  const todaySubmissions = state.submissions
    .filter((item) => item.accepted && dateKey(new Date(item.submittedAt)) === dateKey())
    .slice(-3)
    .reverse();
  const greeting = new Date().getHours() < 12 ? "早上好" : new Date().getHours() < 18 ? "下午好" : "晚上好";

  return (
    <div className="page dashboard-page">
      <section className="welcome-strip">
        <div>
          <p className="eyebrow">{greeting}</p>
          <h1>继续保持，{state.name}</h1>
          <p>{todayCount ? `今天已完成 ${todayCount} 题，记录会自动更新。` : "今天还没有完成题目，从第一道开始。"}</p>
        </div>
        <div className="welcome-actions">
          <button className="button secondary" onClick={openImport}>
            <Import size={17} /> 打开题目链接
          </button>
          <button className="button primary" onClick={() => openProblem(recommendation.id)}>
            <Play size={17} fill="currentColor" /> 开始刷题
          </button>
        </div>
      </section>

      <section className="metric-grid">
        <MetricCard
          icon={<CheckCircle2 size={23} />}
          tone="green"
          label="已解决题目"
          value={String(solvedCount)}
          meta={`总收录 ${trackedCount} 题`}
          trend={`${solvedThisWeek} 题近 7 天`}
        />
        <MetricCard
          icon={<Flame size={23} />}
          tone="orange"
          label="连续刷题"
          value={`${streak} 天`}
          meta={`最长连续 ${longestStreak} 天`}
          trend={streak ? "正在连续" : "等待开始"}
        />
        <MetricCard
          icon={<Clock3 size={23} />}
          tone="blue"
          label="累计投入"
          value={formatDuration(state.totalSeconds)}
          meta={`近 7 天 ${formatDuration(secondsThisWeek)}`}
          trend="实际停留"
        />
        <MetricCard
          icon={<Target size={23} />}
          tone="purple"
          label="今日目标"
          value={`${todayCount}/${state.goal}`}
          meta="完成每日训练计划"
          progress={progress}
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel activity-panel">
          <PanelHeader title="刷题贡献" subtitle="最近 12 周 · 仅统计本地通过" action={<button className="text-button" onClick={goAnalytics}>查看详情 <ChevronRight size={15} /></button>} />
          <Heatmap activity={state.activity} />
        </div>

        <div className="panel daily-panel">
          <PanelHeader title="今日训练" subtitle={`${todayCount}/${state.goal} 已完成`} />
          <div className="goal-ring-row">
            <div className="goal-ring" style={{ "--progress": `${progress * 3.6}deg` } as React.CSSProperties}>
              <div>
                <strong>{progress}%</strong>
                <span>今日进度</span>
              </div>
            </div>
            <div className="daily-list">
              {todaySubmissions.length ? todaySubmissions.map((record) => {
                const problem = findPracticeItem(record.problemId);
                return problem ? (
                  <div key={`${record.problemId}-${record.submittedAt}`}>
                    <span className="status-dot done"><Check size={12} /></span>
                    <p><strong>{problem.number}. {problem.title}</strong><small>{new Date(record.submittedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })} 本地通过</small></p>
                  </div>
                ) : null;
              }) : <div className="dashboard-empty compact"><Clock3 size={20} /><span>暂无今日通过记录</span></div>}
            </div>
          </div>
          <button className="button primary wide" onClick={() => openProblem(recommendation.id)}>
            继续今日训练 <ArrowRight size={17} />
          </button>
        </div>

        <div className="panel platform-panel">
          <PanelHeader title="题库连接" subtitle="从官方题库开始" />
          <button className="platform-row leetcode" onClick={() => openExternal(platformUrls.LeetCode)}>
            <span className="platform-logo"><Code2 size={23} /></span>
            <span><strong>LeetCode 力扣</strong><small>函数模式 · 官方题面入口</small></span>
            <span className="platform-count">{problems.filter((item) => item.platform === "LeetCode").length} 题已收录</span>
            <ExternalLink size={17} />
          </button>
          <button className="platform-row nowcoder" onClick={() => openExternal(platformUrls.牛客)}>
            <span className="platform-logo"><Braces size={23} /></span>
            <span><strong>NowCoder 牛客</strong><small>完整程序 · 官方题面入口</small></span>
            <span className="platform-count">{problems.filter((item) => item.platform === "牛客").length} 题已收录</span>
            <ExternalLink size={17} />
          </button>
          <button className="button ghost wide" onClick={goProblems}>
            浏览聚合题单 <ChevronRight size={17} />
          </button>
        </div>

        <div className="panel recent-panel">
          <PanelHeader title="最近练习" subtitle="按实际打开时间排序" action={<button className="text-button" onClick={goProblems}>全部题目 <ChevronRight size={15} /></button>} />
          <div className="recent-list">
            {recentProblems.map((problem) => (
              <button key={problem.id} onClick={() => openProblem(problem.id)}>
                <StatusMark status={practiceItemStatus(problem, state)} />
                <span className="problem-main">
                  <strong>{problem.number}. {problem.title}</strong>
                  <small>{practiceItemPlatform(problem)} · {formatRelativeTime(state.lastOpenedAt[problem.id])}</small>
                </span>
                {isStudyProblem(problem) ? <CatalogDifficultyBadge difficulty={problem.difficulty} /> : <DifficultyBadge difficulty={problem.difficulty} />}
                <ChevronRight size={17} />
              </button>
            ))}
            {!recentProblems.length && <div className="dashboard-empty"><BookOpen size={24} /><strong>还没有练习记录</strong><span>打开题目后会自动出现在这里</span></div>}
          </div>
        </div>

        <div className="panel mastery-panel">
          <PanelHeader title="知识点掌握" subtitle="按当前收录题目与真实通过计算" action={<button className="text-button" onClick={goAnalytics}>完整统计 <ChevronRight size={15} /></button>} />
          <div className="mastery-list">
            {topicStats.slice(0, 4).map((category) => {
              return (
                <div className="mastery-item" key={category.name}>
                  <div>
                    <span>{category.name}</span>
                    <strong>{category.solved}/{category.total}</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${category.percent}%`, background: category.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  tone,
  label,
  value,
  meta,
  trend,
  progress
}: {
  icon: React.ReactNode;
  tone: string;
  label: string;
  value: string;
  meta: string;
  trend?: string;
  progress?: number;
}) {
  return (
    <div className="metric-card">
      <span className={`metric-icon ${tone}`}>{icon}</span>
      <div className="metric-copy">
        <span>{label}</span>
        <div><strong>{value}</strong>{trend && <small>{trend}</small>}</div>
        {progress === undefined ? <p>{meta}</p> : (
          <div className="compact-progress">
            <span><i style={{ width: `${progress}%` }} /></span>
            <small>{meta}</small>
          </div>
        )}
      </div>
    </div>
  );
}

function PanelHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="panel-header">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </div>
  );
}

function Heatmap({ activity }: { activity: Record<string, number> }) {
  const days = Array.from({ length: 84 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (83 - index));
    return { date, value: activity[dateKey(date)] ?? 0 };
  });
  return (
    <div className="heatmap-wrap">
      <div className="heatmap-labels"><span>一</span><span>三</span><span>五</span><span>日</span></div>
      <div className="heatmap">
        {days.map(({ date, value }) => (
          <span
            key={date.toISOString()}
            title={`${date.toLocaleDateString("zh-CN")} · ${value} 道`}
            data-level={Math.min(4, value)}
          />
        ))}
      </div>
      <div className="heatmap-legend">
        <span>少</span>{[0, 1, 2, 3, 4].map((value) => <i key={value} data-level={value} />)}<span>多</span>
      </div>
    </div>
  );
}

function ProblemLibrary({
  state,
  openProblem,
  setState,
  openImport
}: {
  state: UserState;
  openProblem: (id: string) => void;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
  openImport: () => void;
}) {
  const [libraryMode, setLibraryMode] = useState<"local" | "catalog">("catalog");
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState<Platform | "全部">("全部");
  const [difficulty, setDifficulty] = useState<Difficulty | "全部">("全部");
  const [status, setStatus] = useState<"全部" | "未开始" | "进行中" | "已完成">("全部");

  const filtered = useMemo(() => problems.filter((problem) => {
    const keyword = search.trim().toLowerCase();
    const currentStatus = state.statuses[problem.id] ?? "todo";
    const statusMatches =
      status === "全部" ||
      (status === "未开始" && currentStatus === "todo") ||
      (status === "进行中" && currentStatus === "attempted") ||
      (status === "已完成" && currentStatus === "solved");
    return (
      (!keyword || `${problem.number}${problem.title}${problem.tags.join("")}`.toLowerCase().includes(keyword)) &&
      (platform === "全部" || problem.platform === platform) &&
      (difficulty === "全部" || problem.difficulty === difficulty) &&
      statusMatches
    );
  }), [search, platform, difficulty, status, state.statuses]);

  const toggleFavorite = (id: string) => setState((current) => ({
    ...current,
    favorites: current.favorites.includes(id)
      ? current.favorites.filter((item) => item !== id)
      : [...current.favorites, id]
  }));

  return (
    <div className="page library-page">
      <div className="page-title-row">
        <div><p className="eyebrow">PROBLEM LIBRARY</p><h1>{libraryMode === "catalog" ? "科学刷题目录" : "本地评测题库"}</h1><p>{libraryMode === "catalog" ? `已导入灵茶山艾府题单，共 ${studyProblems.length} 道去重题目。` : "支持本地编译、测试、草稿和笔记。"}</p></div>
        <div>
          {libraryMode === "catalog" ? (
            <button className="button secondary" onClick={() => openExternal(studyCatalogSource)}><ExternalLink size={17} /> 查看原题单</button>
          ) : (
            <>
              <button className="button secondary" onClick={() => openExternal(platformUrls.LeetCode)}><Globe2 size={17} /> 力扣题库</button>
              <button className="button secondary" onClick={() => openExternal(platformUrls.牛客)}><Globe2 size={17} /> 牛客题库</button>
              <button className="button primary" onClick={openImport}><Plus size={17} /> 导入链接</button>
            </>
          )}
        </div>
      </div>

      <div className="library-mode-tabs" role="tablist">
        <button className={cls(libraryMode === "catalog" && "active")} onClick={() => setLibraryMode("catalog")}><Network size={16} /> 专题题单 <span>{studyProblems.length}</span></button>
        <button className={cls(libraryMode === "local" && "active")} onClick={() => setLibraryMode("local")}><SquareTerminal size={16} /> 本地评测 <span>{problems.length}</span></button>
      </div>

      {libraryMode === "catalog" ? (
        <CatalogLibrary state={state} setState={setState} openProblem={openProblem} />
      ) : <>
      <section className="filter-bar">
        <label className="search-field">
          <Search size={18} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索题号、标题或知识点" />
          {search && <button onClick={() => setSearch("")}><X size={15} /></button>}
        </label>
        <FilterSelect icon={<Globe2 size={16} />} value={platform} onChange={(value) => setPlatform(value as Platform | "全部")} options={["全部", "LeetCode", "牛客", "本地"]} />
        <FilterSelect icon={<Gauge size={16} />} value={difficulty} onChange={(value) => setDifficulty(value as Difficulty | "全部")} options={["全部", "简单", "中等", "困难"]} />
        <FilterSelect icon={<ListFilter size={16} />} value={status} onChange={(value) => setStatus(value as typeof status)} options={["全部", "未开始", "进行中", "已完成"]} />
        <span className="result-count">{filtered.length} 道题目</span>
      </section>

      <section className="problem-table panel">
        <div className="problem-table-head">
          <span>状态</span><span>题目</span><span>平台</span><span>难度</span><span>通过率</span><span>知识点</span><span />
        </div>
        <div className="problem-table-body">
          {filtered.map((problem) => (
            <div className="problem-row" key={problem.id}>
              <StatusMark status={state.statuses[problem.id] ?? "todo"} />
              <button className="problem-title-cell" onClick={() => openProblem(problem.id)}>
                <strong>{problem.number}. {problem.title}</strong>
                <small>{problem.description.slice(0, 38)}...</small>
              </button>
              <span className={cls("platform-badge", problem.platform === "牛客" ? "nowcoder" : "leetcode")}>{problem.platform}</span>
              <DifficultyBadge difficulty={problem.difficulty} />
              <span className="acceptance">{problem.acceptance}%</span>
              <span className="tag-cell">{problem.tags.slice(0, 2).map((tag) => <i key={tag}>{tag}</i>)}</span>
              <span className="row-actions">
                <button className="icon-button small" title={state.favorites.includes(problem.id) ? "取消收藏" : "收藏"} onClick={() => toggleFavorite(problem.id)}>
                  <Star size={17} fill={state.favorites.includes(problem.id) ? "currentColor" : "none"} />
                </button>
                <button className="icon-button small" title="在官方平台打开" onClick={() => openExternal(problem.url)}><ExternalLink size={17} /></button>
                <button className="button compact" onClick={() => openProblem(problem.id)}>开始</button>
              </span>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="empty-state"><Search size={34} /><strong>没有匹配的题目</strong><p>换一个关键词或筛选条件试试。</p></div>
          )}
        </div>
      </section>
      </>}
    </div>
  );
}

function CatalogLibrary({
  state,
  setState,
  openProblem
}: {
  state: UserState;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
  openProblem: (id: string) => void;
}) {
  const [categoryId, setCategoryId] = useState(studyCategories[0].id);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<CatalogDifficulty | "全部">("全部");
  const [status, setStatus] = useState<"全部" | "未开始" | "进行中" | "已完成">("全部");
  const [section, setSection] = useState("全部章节");
  const [visibleCount, setVisibleCount] = useState(80);
  const selectedCategory = studyCategories.find((item) => item.id === categoryId) ?? studyCategories[0];
  const categoryProblems = useMemo(() => studyProblems
    .filter((problem) => problem.tracks.some((track) => track.categoryId === categoryId))
    .sort((left, right) => catalogTrack(left, categoryId).order - catalogTrack(right, categoryId).order), [categoryId]);
  const sections = useMemo(() => Array.from(new Set(categoryProblems.map((problem) => catalogTrack(problem, categoryId).section))), [categoryProblems, categoryId]);
  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return categoryProblems.filter((problem) => {
      const track = catalogTrack(problem, categoryId);
      const current = catalogProblemStatus(problem, state);
      const statusMatches = status === "全部" || (status === "未开始" && current === "todo") || (status === "进行中" && current === "attempted") || (status === "已完成" && current === "solved");
      return (!keyword || `${problem.number}${problem.title}${track.section}${track.subsection}`.toLowerCase().includes(keyword)) &&
        (difficulty === "全部" || problem.difficulty === difficulty) &&
        (section === "全部章节" || track.section === section) && statusMatches;
    });
  }, [categoryProblems, categoryId, difficulty, search, section, state, status]);

  useEffect(() => setVisibleCount(80), [categoryId, difficulty, search, section, status]);
  useEffect(() => setSection("全部章节"), [categoryId]);

  const solved = categoryProblems.filter((problem) => catalogProblemStatus(problem, state) === "solved").length;
  const updateStatus = (problem: StudyProblem, nextStatus: "todo" | "attempted" | "solved") => setState((current) => ({
    ...current,
    statuses: { ...current.statuses, [problem.id]: nextStatus },
    lastOpenedAt: nextStatus === "attempted" ? { ...current.lastOpenedAt, [problem.id]: new Date().toISOString() } : current.lastOpenedAt
  }));
  const startProblem = (problem: StudyProblem) => {
    if (catalogProblemStatus(problem, state) === "todo") updateStatus(problem, "attempted");
    openProblem(problem.id);
  };

  return (
    <section className="catalog-layout">
      <aside className="catalog-sidebar" aria-label="题单分类">
        {studyCategories.map((category, index) => {
          const related = studyProblems.filter((problem) => problem.tracks.some((track) => track.categoryId === category.id));
          const completed = related.filter((problem) => catalogProblemStatus(problem, state) === "solved").length;
          return (
            <button key={category.id} className={cls(category.id === categoryId && "active")} onClick={() => setCategoryId(category.id)}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><strong>{category.title}</strong><small>{completed}/{category.count} 已完成</small></div>
              <ChevronRight size={15} />
            </button>
          );
        })}
      </aside>
      <div className="catalog-content">
        <div className="catalog-heading">
          <div><span className="catalog-index">{String(studyCategories.findIndex((item) => item.id === categoryId) + 1).padStart(2, "0")}</span><div><h2>{selectedCategory.title}</h2><p>{selectedCategory.subtitle}</p></div></div>
          <div><strong>{solved}/{selectedCategory.count}</strong><span>完成</span><button className="icon-button small" title="查看专题原文" onClick={() => openExternal(selectedCategory.sourceUrl)}><ExternalLink size={16} /></button></div>
        </div>
        <div className="catalog-progress"><i style={{ width: `${selectedCategory.count ? (solved / selectedCategory.count) * 100 : 0}%` }} /></div>
        <div className="catalog-filters">
          <label className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索当前专题" />{search && <button onClick={() => setSearch("")}><X size={14} /></button>}</label>
          <FilterSelect icon={<BookOpen size={15} />} value={section} onChange={setSection} options={["全部章节", ...sections]} />
          <FilterSelect icon={<Gauge size={15} />} value={difficulty} onChange={(value) => setDifficulty(value as CatalogDifficulty | "全部")} options={["全部", "简单", "中等", "困难", "未知"]} />
          <FilterSelect icon={<ListFilter size={15} />} value={status} onChange={(value) => setStatus(value as typeof status)} options={["全部", "未开始", "进行中", "已完成"]} />
          <span className="result-count">{filtered.length} 题</span>
        </div>
        <div className="catalog-table-head"><span>状态</span><span>题目与章节</span><span>难度分</span><span>难度</span><span /></div>
        <div className="catalog-problem-list">
          {filtered.slice(0, visibleCount).map((problem) => {
            const track = catalogTrack(problem, categoryId);
            const current = catalogProblemStatus(problem, state);
            return (
              <div className="catalog-problem-row" key={`${categoryId}-${problem.slug}`}>
                <StatusMark status={current} />
                <button className="catalog-problem-title" onClick={() => startProblem(problem)}><strong>{problem.number}. {problem.title}</strong><small>{track.section} · {track.subsection}</small></button>
                <span className="catalog-rating">{problem.rating ?? "-"}</span>
                <CatalogDifficultyBadge difficulty={problem.difficulty} />
                <span className="row-actions">
                  <button className={cls("icon-button", "small", current === "solved" && "completed-action")} title={current === "solved" ? "取消完成" : "标记完成"} onClick={() => updateStatus(problem, current === "solved" ? "todo" : "solved")}><Check size={16} /></button>
                  <button className="button compact" onClick={() => startProblem(problem)}>本地做题 <ArrowRight size={14} /></button>
                </span>
              </div>
            );
          })}
          {!filtered.length && <div className="empty-state"><Search size={32} /><strong>当前筛选没有题目</strong><p>调整章节、难度或进度条件。</p></div>}
        </div>
        {visibleCount < filtered.length && <button className="button secondary catalog-load-more" onClick={() => setVisibleCount((count) => count + 80)}>继续加载（剩余 {filtered.length - visibleCount} 题）</button>}
      </div>
    </section>
  );
}

function catalogTrack(problem: StudyProblem, categoryId: string) {
  return problem.tracks.find((track) => track.categoryId === categoryId) ?? problem.tracks[0];
}

function catalogProblemStatus(problem: StudyProblem, state: UserState): "todo" | "attempted" | "solved" {
  const direct = state.statuses[problem.id];
  if (direct) return direct;
  const local = problems.find((item) => item.platform === "LeetCode" && item.number === problem.number);
  return local ? state.statuses[local.id] ?? "todo" : "todo";
}

function isStudyProblem(problem: Problem | StudyProblem): problem is StudyProblem {
  return "slug" in problem;
}

function findPracticeItem(id: string) {
  return problems.find((problem) => problem.id === id) ?? studyProblems.find((problem) => problem.id === id);
}

function practiceItemStatus(problem: Problem | StudyProblem, state: UserState) {
  return isStudyProblem(problem) ? catalogProblemStatus(problem, state) : state.statuses[problem.id] ?? "todo";
}

function practiceItemPlatform(problem: Problem | StudyProblem) {
  return isStudyProblem(problem) ? "LeetCode" : problem.platform;
}

function practiceItemDescription(problem: Problem | StudyProblem) {
  if (!isStudyProblem(problem)) return problem.description;
  const track = problem.tracks[0];
  return track ? `${track.section} · ${track.subsection}` : "科学刷题专题题目";
}

function CatalogDifficultyBadge({ difficulty }: { difficulty: CatalogDifficulty }) {
  if (difficulty === "未知") return <span className="difficulty unknown">未知</span>;
  return <DifficultyBadge difficulty={difficulty} />;
}

function FilterSelect({
  icon,
  value,
  onChange,
  options
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="filter-select">
      {icon}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}

type LeetCodeProblemDetail = {
  slug: string;
  number: string;
  title: string;
  contentHtml: string;
  difficulty: "Easy" | "Medium" | "Hard";
  stats: string;
  tags: string[];
  codeSnippets: Array<{ lang: string; langSlug: string; code: string }>;
  exampleTestcases: string;
  metaData: string;
  cachedAt: string;
  source: "network" | "cache";
};

function CatalogWorkspace({
  catalogProblem,
  state,
  setState,
  onBack,
  notify,
  dark
}: {
  catalogProblem: StudyProblem;
  state: UserState;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
  onBack: () => void;
  notify: (message: string) => void;
  dark: boolean;
}) {
  const [detail, setDetail] = useState<LeetCodeProblemDetail | null>(null);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setError("");
    if (!window.desktop) {
      setError("在线题面需要在 CodeFlow 桌面客户端中加载。");
      return () => { active = false; };
    }
    window.desktop.getLeetCodeProblem(catalogProblem.slug)
      .then((value) => { if (active) setDetail(value); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "题面加载失败，请稍后重试。"); });
    return () => { active = false; };
  }, [catalogProblem.slug, retryKey]);

  if (!detail) {
    return (
      <div className="workspace catalog-workspace-loading">
        <div className="workspace-toolbar">
          <div><button className="icon-button" title="返回题库" onClick={onBack}><ArrowLeft size={19} /></button><span className="workspace-divider" /><span className="workspace-title"><strong>{catalogProblem.number}. {catalogProblem.title}</strong><CatalogDifficultyBadge difficulty={catalogProblem.difficulty} /></span></div>
          <button className="button secondary" onClick={() => openExternal(catalogProblem.url)}><ExternalLink size={16} /> 官方题目</button>
        </div>
        <div className="catalog-workspace-state">
          {error ? <><Globe2 size={34} /><strong>暂时无法加载题面</strong><p>{error}</p><div><button className="button secondary" onClick={() => setRetryKey((value) => value + 1)}><RefreshCcw size={16} /> 重试</button><button className="button primary" onClick={() => openExternal(catalogProblem.url)}><ExternalLink size={16} /> 打开官网</button></div></> : <><RefreshCcw className="spin" size={34} /><strong>正在加载公开题面</strong><p>首次打开后会缓存到本机，之后断网也可以继续查看和编辑。</p></>}
        </div>
      </div>
    );
  }

  return <Workspace problem={catalogDetailToProblem(catalogProblem, detail)} state={state} setState={setState} onBack={onBack} notify={notify} dark={dark} />;
}

function catalogDetailToProblem(catalogProblem: StudyProblem, detail: LeetCodeProblemDetail): Problem {
  let metadata: { params?: Array<{ name?: string }> } = {};
  let acceptance = 0;
  try { metadata = JSON.parse(detail.metaData); } catch {}
  try { acceptance = Number.parseFloat(JSON.parse(detail.stats).acRate) || 0; } catch {}
  const names = (metadata.params ?? []).map((item, index) => item.name?.trim() || `arg${index + 1}`);
  const tests = parseLeetCodeExamples(detail, names.length);
  const inputLines = detail.exampleTestcases.replace(/\r/g, "").split("\n").filter((line) => line.trim());
  const examples = tests.map((test, index) => ({
    input: test.args.map((value, valueIndex) => `${names[valueIndex] ?? `arg${valueIndex + 1}`} = ${JSON.stringify(value)}`).join(", "),
    output: JSON.stringify(test.expected),
    explanation: index === 0 && detail.source === "cache" ? "题面来自本机缓存" : undefined
  }));
  return {
    id: catalogProblem.id,
    platform: "LeetCode",
    number: detail.number || catalogProblem.number,
    title: detail.title || catalogProblem.title,
    difficulty: detail.difficulty === "Hard" ? "困难" : detail.difficulty === "Medium" ? "中等" : "简单",
    acceptance,
    tags: detail.tags,
    category: catalogProblem.tracks[0]?.section ?? "专题题单",
    url: catalogProblem.url,
    description: "题面由力扣公开接口加载并缓存在本机。",
    examples: examples.length ? examples : inputLines.length ? [{ input: inputLines.join("\n"), output: "请运行后检查输出" }] : [],
    constraints: [],
    starter: `function solution(${names.join(", ")}) {\n  // 在这里编写你的解法\n}\n`,
    tests,
    contentHtml: sanitizeLeetCodeHtml(detail.contentHtml),
    sampleOnly: true,
    cacheSource: detail.source
  };
}

function parseLeetCodeExamples(detail: LeetCodeProblemDetail, parameterCount: number): Problem["tests"] {
  if (!parameterCount) return [];
  const inputs = detail.exampleTestcases.replace(/\r/g, "").split("\n").filter((line) => line.trim().length > 0);
  const outputs = extractLeetCodeOutputs(detail.contentHtml);
  const tests: Problem["tests"] = [];
  for (let offset = 0, outputIndex = 0; offset + parameterCount <= inputs.length && outputIndex < outputs.length; offset += parameterCount, outputIndex += 1) {
    tests.push({
      args: inputs.slice(offset, offset + parameterCount).map(parseLeetCodeValue),
      expected: parseLeetCodeValue(outputs[outputIndex])
    });
  }
  return tests;
}

function extractLeetCodeOutputs(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  return Array.from(document.querySelectorAll("pre")).flatMap((node) => {
    const text = node.textContent?.replace(/\u00a0/g, " ") ?? "";
    const marker = text.search(/输出[：:]/);
    if (marker < 0) return [];
    const value = text.slice(marker).replace(/^输出[：:]\s*/, "").split(/\n\s*(?:解释|说明)[：:]/)[0].trim();
    return value ? [value] : [];
  });
}

function parseLeetCodeValue(source: string): unknown {
  const value = source.trim();
  try { return JSON.parse(value); } catch {}
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (/^(true|false)$/i.test(value)) return value.toLowerCase() === "true";
  if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) return value.slice(1, -1);
  return value;
}

function sanitizeLeetCodeHtml(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  const allowedTags = new Set(["A", "B", "BLOCKQUOTE", "BR", "CODE", "DEL", "DIV", "EM", "H2", "H3", "H4", "HR", "I", "IMG", "LI", "OL", "P", "PRE", "S", "SPAN", "STRONG", "SUB", "SUP", "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "U", "UL"]);
  document.querySelectorAll("script, style, iframe, object, embed, form, input, button, svg, math, video, audio, source, link, meta").forEach((node) => node.remove());
  document.body.querySelectorAll<HTMLElement>("*").forEach((node) => {
    if (!allowedTags.has(node.tagName)) {
      node.replaceWith(...Array.from(node.childNodes));
      return;
    }
    Array.from(node.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const tableAttribute = ["colspan", "rowspan"].includes(name) && ["TD", "TH"].includes(node.tagName);
      const imageAttribute = ["src", "alt", "width", "height"].includes(name) && node instanceof HTMLImageElement;
      if (name !== "title" && !tableAttribute && !imageAttribute && !(name === "href" && node instanceof HTMLAnchorElement)) node.removeAttribute(attribute.name);
    });
    if (node instanceof HTMLAnchorElement) {
      const href = safeHttpUrl(node.getAttribute("href"), "https://leetcode.cn");
      if (href) node.href = href;
      else node.removeAttribute("href");
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    }
    if (node instanceof HTMLImageElement) {
      const src = safeHttpUrl(node.getAttribute("src"), "https://leetcode.cn");
      if (!src) node.remove();
      else {
        node.src = src;
        node.loading = "lazy";
        node.referrerPolicy = "no-referrer";
      }
    }
  });
  return document.body.innerHTML;
}

function safeHttpUrl(value: string | null, base?: string) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function Workspace({
  problem,
  state,
  setState,
  onBack,
  notify,
  dark
}: {
  problem: Problem;
  state: UserState;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
  onBack: () => void;
  notify: (message: string) => void;
  dark: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"description" | "notes">("description");
  const [language, setLanguage] = useState<LanguageId>("javascript");
  const [runtimes, setRuntimes] = useState<Record<LanguageId, RuntimeInfo>>({
    javascript: { available: true, version: "内置 Node.js" },
    python: { available: false },
    cpp: { available: false },
    java: { available: false }
  });
  const editorMode: "function" | "program" = problem.platform === "LeetCode" ? "function" : "program";
  const initialDraftKey = `${problem.id}:javascript:${editorMode}:v2`;
  const [code, setCode] = useState(state.drafts[initialDraftKey] ?? languageStarter(problem, "javascript"));
  const [result, setResult] = useState<RunResult | null>(null);
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("tests");
  const [running, setRunning] = useState(false);
  const note = state.notes[problem.id] ?? "";
  const favorite = state.favorites.includes(problem.id);
  const draftKey = `${problem.id}:${language}:${editorMode}:v2`;
  const starter = languageStarter(problem, language);
  const programCases = useMemo(() => buildProgramCases(problem), [problem]);
  const sampleCase = programCases.find((item) => !item.hidden) ?? programCases[0];
  const hasRunnableTests = editorMode === "program" ? programCases.length > 0 : problem.tests.length > 0;

  useEffect(() => {
    if (!window.desktop) return;
    window.desktop.getRuntimes().then((detected) => {
      setRuntimes((current) => ({ ...current, ...detected }));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setCode(state.drafts[draftKey] ?? starter);
    setResult(null);
  }, [problem.id, language]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState((current) => ({ ...current, drafts: { ...current.drafts, [draftKey]: code } }));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [code, draftKey, setState]);

  useEffect(() => {
    let lastRecordedAt = Date.now();
    const recordElapsed = () => {
      const now = Date.now();
      const elapsed = Math.floor((now - lastRecordedAt) / 1000);
      lastRecordedAt = now;
      if (elapsed < 1) return;
      const day = dateKey();
      setState((current) => ({
        ...current,
        totalSeconds: current.totalSeconds + elapsed,
        studyByDate: { ...current.studyByDate, [day]: (current.studyByDate[day] ?? 0) + elapsed }
      }));
    };
    const timer = window.setInterval(recordElapsed, 30000);
    return () => {
      window.clearInterval(timer);
      recordElapsed();
    };
  }, [problem.id, setState]);

  const toggleFavorite = () => setState((current) => ({
    ...current,
    favorites: favorite
      ? current.favorites.filter((id) => id !== problem.id)
      : [...current.favorites, problem.id]
  }));

  const run = async (submit: boolean) => {
    if (!hasRunnableTests) {
      notify("这道题的公开样例无法自动转换，请在力扣提交验证");
      return;
    }
    setRunning(true);
    setResult(null);
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    const tests = editorMode === "function"
      ? (submit ? problem.tests : problem.tests.filter((test) => !test.hidden))
      : (submit ? programCases : programCases.filter((test) => !test.hidden));
    const nextResult = await executeCode(language, code, editorMode, tests);
    setResult(nextResult);
    setConsoleTab(nextResult.error || nextResult.output.trim() ? "output" : "tests");
    setRunning(false);
    setState((current) => {
      const today = dateKey();
      const wasSolved = current.statuses[problem.id] === "solved";
      const samplePassed = submit && nextResult.total > 0 && nextResult.passed === nextResult.total;
      const accepted = samplePassed && !problem.sampleOnly;
      return {
        ...current,
        statuses: {
          ...current.statuses,
          [problem.id]: accepted ? "solved" : wasSolved ? "solved" : "attempted"
        },
        submissions: submit ? [...current.submissions, {
          problemId: problem.id,
          accepted: samplePassed,
          submittedAt: new Date().toISOString(),
          language,
          mode: editorMode
        }].slice(-1000) : current.submissions,
        activity: accepted && !wasSolved
          ? { ...current.activity, [today]: (current.activity[today] ?? 0) + 1 }
          : current.activity
      };
    });
    if (submit) {
      if (nextResult.total > 0 && nextResult.passed === nextResult.total) {
        notify(problem.sampleOnly ? "公开样例已通过；隐藏用例请前往力扣提交，完成状态可在题单中标记" : "本地评测通过，学习进度已更新");
      } else {
        notify("本地评测还有测试未通过，继续调整");
      }
    }
  };

  const openPlatformSubmission = async () => {
    if (problem.platform === "牛客") {
      let copied = false;
      if (window.desktop) copied = await window.desktop.copyText(code);
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
      await openExternal(problem.url);
      notify(copied ? "完整代码已复制，请在牛客官方页面粘贴并提交" : "已打开牛客官方页面，请粘贴代码提交");
      return;
    }
    await openExternal(problem.url);
    notify("已打开力扣；力扣使用函数模板，请按官方模板调整后提交");
  };

  const changeLanguage = (nextLanguage: LanguageId) => {
    setState((current) => ({ ...current, drafts: { ...current.drafts, [draftKey]: code } }));
    setLanguage(nextLanguage);
  };

  return (
    <div className="workspace">
      <div className="workspace-toolbar">
        <div>
          <button className="icon-button" title="返回题库" onClick={onBack}><ArrowLeft size={19} /></button>
          <span className="workspace-divider" />
          <span className="workspace-title"><strong>{problem.number}. {problem.title}</strong><DifficultyBadge difficulty={problem.difficulty} /></span>
        </div>
        <div>
          <button className="icon-button" title={favorite ? "取消收藏" : "收藏"} onClick={toggleFavorite}>
            {favorite ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}
          </button>
          <button className="button secondary platform-submit" onClick={openPlatformSubmission}>
            {problem.platform === "牛客" ? <Copy size={16} /> : <ExternalLink size={16} />}
            {problem.platform === "牛客" ? "复制并去牛客" : "打开力扣提交"}
          </button>
          <button className="button secondary" disabled={running || !hasRunnableTests} title={hasRunnableTests ? "运行公开测试" : "当前题面没有可解析的公开测试"} onClick={() => run(false)}><Play size={16} /> 运行</button>
          <button className="button primary" disabled={running || !hasRunnableTests} title={hasRunnableTests ? "评测公开测试" : "当前题面没有可解析的公开测试"} onClick={() => run(true)}>{running ? <RefreshCcw className="spin" size={16} /> : <Check size={16} />} {problem.sampleOnly ? "样例评测" : "本地提交"}</button>
        </div>
      </div>
      <div className="workspace-body">
        <section className="statement-pane">
          <div className="pane-tabs">
            <button className={cls(activeTab === "description" && "active")} onClick={() => setActiveTab("description")}><FileCode2 size={16} /> 题目描述</button>
            <button className={cls(activeTab === "notes" && "active")} onClick={() => setActiveTab("notes")}><Lightbulb size={16} /> 我的笔记</button>
          </div>
          {activeTab === "description" ? (
            <div className="statement-content">
              <div className="problem-meta-line">
                <span className={cls("platform-badge", problem.platform === "牛客" ? "nowcoder" : "leetcode")}>{problem.platform}</span>
                <span>通过率 {problem.acceptance}%</span>
                <span>{problem.tags.join(" · ")}</span>
                {problem.cacheSource && <span>{problem.cacheSource === "cache" ? "本机缓存题面" : "题面已缓存"}</span>}
              </div>
              <h1>{problem.number}. {problem.title}</h1>
              {problem.contentHtml ? (
                <div className="leetcode-content" dangerouslySetInnerHTML={{ __html: problem.contentHtml }} />
              ) : <p>{problem.description}</p>}
              {!problem.contentHtml && (editorMode === "program" ? (
                <>
                  <h3>输入描述</h3>
                  <div className="io-description">{inputDescription(problem).map((line) => <p key={line}>{line}</p>)}</div>
                  <h3>输出描述</h3>
                  <p>将答案写入标准输出。多项结果使用空格分隔，布尔值输出 <code>true</code> 或 <code>false</code>。</p>
                  <h3>标准输入输出示例</h3>
                  {sampleCase && (
                    <div className="example-box standard-io-example">
                      <span>本地格式</span>
                      <div><b>输入</b><pre>{sampleCase.input.trimEnd()}</pre></div>
                      <div><b>输出</b><pre>{sampleCase.expected.trimEnd()}</pre></div>
                    </div>
                  )}
                  <div className="platform-format-note"><Lightbulb size={16} /><span>牛客模式从空白文件开始，编写完整程序并自行读取标准输入。</span></div>
                </>
              ) : (
                <>
                  <h3>示例</h3>
                  {problem.examples.map((example, index) => (
                    <div className="example-box" key={`${example.input}-${index}`}>
                      <span>示例 {index + 1}</span>
                      <code><b>输入：</b>{example.input}</code>
                      <code><b>输出：</b>{example.output}</code>
                      {example.explanation && <code><b>解释：</b>{example.explanation}</code>}
                    </div>
                  ))}
                </>
              ))}
              {!problem.contentHtml && <><h3>提示</h3><ul>{problem.constraints.map((item) => <li key={item}>{item}</li>)}</ul></>}
              {problem.sampleOnly && <div className="platform-format-note"><Lightbulb size={16} /><span>本地只评测公开示例；力扣隐藏用例无法下载，最终结果以官网提交为准。</span></div>}
            </div>
          ) : (
            <div className="notes-content">
              <h2>解题笔记</h2>
              <p>记录关键思路、复杂度和容易出错的边界条件。</p>
              <textarea
                value={note}
                onChange={(event) => setState((current) => ({
                  ...current,
                  notes: { ...current.notes, [problem.id]: event.target.value }
                }))}
                placeholder={"思路：\n\n时间复杂度：\n空间复杂度：\n\n易错点："}
              />
            </div>
          )}
        </section>
        <section className="editor-pane">
          <div className="editor-header">
            <div><SquareTerminal size={17} /><strong>代码</strong><span className="io-mode-badge">{editorMode === "program" ? "完整程序" : "solution 函数"}</span></div>
            <div>
              <label className="language-select">
                <span className={cls("runtime-dot", runtimes[language].available && "online")} />
                <select value={language} onChange={(event) => changeLanguage(event.target.value as LanguageId)}>
                  {languages.map((item) => (
                    <option key={item.id} value={item.id} disabled={!runtimes[item.id].available}>
                      {item.label}{runtimes[item.id].available ? "" : "（未检测到）"}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
              <button className="icon-button small" title="恢复初始代码" onClick={() => setCode(starter)}><RotateCcw size={16} /></button>
            </div>
          </div>
          <div className={cls("code-editor", dark && "dark")}>
            <React.Suspense fallback={<div className="editor-loading">正在加载编辑器...</div>}>
              <CodeEditor
              problemId={problem.id}
              language={language}
              dark={dark}
              value={code}
              onChange={setCode}
              />
            </React.Suspense>
          </div>
          <div className="console-pane">
            <div className="console-header">
              <div className="console-tabs">
                <button className={cls(consoleTab === "tests" && "active")} onClick={() => setConsoleTab("tests")}><Activity size={15} /> 测试结果</button>
                <button className={cls(consoleTab === "output" && "active")} onClick={() => setConsoleTab("output")}><SquareTerminal size={15} /> 程序输出{result?.output.trim() && <i />}</button>
              </div>
              {result && <span className={result.passed === result.total ? "accepted" : "failed"}>{result.passed}/{result.total} 通过</span>}
            </div>
            <div className="console-body">
              {!result && <div className="console-placeholder"><Play size={26} /><span>{hasRunnableTests ? "运行代码后在这里查看结果和输出" : "当前公开题面没有可自动解析的示例，请前往力扣提交验证"}</span></div>}
              {result && consoleTab === "tests" && (
                <>
                  {result.error && <pre className="error-output">{result.error}</pre>}
                  {result.cases.map((item, index) => (
                    <div className={cls("test-result", item.passed ? "pass" : "fail")} key={index}>
                      <span>{item.passed ? <CheckCircle2 size={17} /> : <X size={17} />} 测试 {index + 1}</span>
                      <code>期望：{displayValue(item.expected)}</code>
                      <code>输出：{displayValue(item.actual)}</code>
                    </div>
                  ))}
                </>
              )}
              {result && consoleTab === "output" && (
                <div className="program-output-wrap">
                  {result.error && <pre className="error-output">{result.error}</pre>}
                  <pre className={cls("program-output", !result.output.trim() && "muted")}>{result.output.trim() || "程序运行完成，没有产生标准输出。"}</pre>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

type RunResult = {
  passed: number;
  total: number;
  output: string;
  error?: string;
  cases: Array<{ passed: boolean; expected: unknown; actual: unknown }>;
};

type ProgramCase = { input: string; expected: string; hidden?: boolean };

async function executeCode(
  language: LanguageId,
  code: string,
  mode: "program" | "function",
  tests: ProgramCase[] | Problem["tests"]
): Promise<RunResult> {
  if (!window.desktop) {
    return { passed: 0, total: tests.length, cases: [], output: "", error: "完整程序需要在 CodeFlow 桌面客户端中编译运行。" };
  }
  try {
    const response = mode === "program"
      ? await window.desktop.executeCode({ language, code, mode, cases: tests as ProgramCase[] })
      : await window.desktop.executeCode({ language, code, mode, tests: tests as Problem["tests"] });
    const cases = (response.cases ?? []).map((item) => ({
      passed: item.passed,
      expected: item.expected,
      actual: item.output
    }));
    return {
      passed: cases.filter((item) => item.passed).length,
      total: tests.length,
      cases,
      output: response.output,
      error: response.error || (!response.ok ? "编译运行失败。" : undefined)
    };
  } catch (error) {
    return {
      passed: 0,
      total: tests.length,
      cases: [],
      output: "",
      error: error instanceof Error ? error.message : "无法连接本地编译服务。"
    };
  }
}

type ValueShape = { kind: "number" | "string" | "boolean" | "array"; item?: ValueShape };

function inferValueShape(values: unknown[]): ValueShape {
  const value = values.find((item) => item !== null && item !== undefined);
  if (Array.isArray(value)) {
    const elements = values.flatMap((item) => Array.isArray(item) ? item : []);
    return { kind: "array", item: inferValueShape(elements.length ? elements : [0]) };
  }
  if (typeof value === "string") return { kind: "string" };
  if (typeof value === "boolean") return { kind: "boolean" };
  return { kind: "number" };
}

function solutionParameters(problem: Problem) {
  const match = problem.starter.match(/function solution\(([^)]*)\)/);
  return (match?.[1] ?? "value").split(",").map((name) => name.trim()).filter(Boolean);
}

function problemSchema(problem: Problem) {
  const names = solutionParameters(problem);
  return {
    names,
    argumentShapes: names.map((_, index) => inferValueShape(problem.tests.map((test) => test.args[index]))),
    returnShape: inferValueShape(problem.tests.map((test) => test.expected))
  };
}

function serializeInputValue(value: unknown, shape: ValueShape): string[] {
  if (shape.kind !== "array") return [String(value ?? "")];
  const values = Array.isArray(value) ? value : [];
  if (shape.item?.kind === "array") {
    return [String(values.length), ...values.map((row) => (Array.isArray(row) ? row : []).map(String).join(" "))];
  }
  return [values.map(String).join(" ")];
}

function serializeOutputValue(value: unknown): string {
  if (Array.isArray(value)) {
    if (value.some(Array.isArray)) return value.map((row) => (Array.isArray(row) ? row : [row]).map(String).join(" ")).join("\n");
    return value.map(String).join(" ");
  }
  return String(value ?? "");
}

function buildProgramCases(problem: Problem): ProgramCase[] {
  const { argumentShapes } = problemSchema(problem);
  return problem.tests.map((test) => ({
    input: `${test.args.flatMap((value, index) => serializeInputValue(value, argumentShapes[index])).join("\n")}\n`,
    expected: serializeOutputValue(test.expected),
    hidden: test.hidden
  }));
}

function inputDescription(problem: Problem) {
  const { names, argumentShapes } = problemSchema(problem);
  let line = 1;
  return names.map((name, index) => {
    const shape = argumentShapes[index];
    if (shape.kind !== "array") return `第 ${line++} 行：${name}（${shape.kind === "number" ? "整数" : shape.kind === "boolean" ? "布尔值" : "字符串"}）。`;
    if (shape.item?.kind === "array") {
      const start = line;
      line += 2;
      return `从第 ${start} 行开始：先输入 ${name} 的行数，随后每行输入一组空格分隔的数据。`;
    }
    return `第 ${line++} 行：${name}，所有元素以空格分隔；空行表示空数组。`;
  });
}

function cppShape(shape: ValueShape): string {
  if (shape.kind === "array") return `vector<${cppShape(shape.item!)}>`;
  if (shape.kind === "string") return "string";
  if (shape.kind === "boolean") return "bool";
  return "long long";
}

function javaShape(shape: ValueShape): string {
  if (shape.kind === "array") return `${javaShape(shape.item!)}[]`;
  if (shape.kind === "string") return "String";
  if (shape.kind === "boolean") return "boolean";
  return "long";
}

function defaultValue(shape: ValueShape, language: "cpp" | "java") {
  if (shape.kind === "array") {
    if (language === "cpp") return "{}";
    const type = javaShape(shape);
    const depth = (type.match(/\[\]/g) ?? []).length;
    const base = type.replace(/\[\]/g, "");
    return `new ${base}[0]${"[]".repeat(Math.max(0, depth - 1))}`;
  }
  if (shape.kind === "string") return "\"\"";
  if (shape.kind === "boolean") return "false";
  return "0";
}

function languageStarter(problem: Problem, language: LanguageId) {
  const { names, argumentShapes, returnShape } = problemSchema(problem);
  if (problem.platform !== "LeetCode") return "";
  if (language === "javascript") return problem.starter;
  if (language === "python") return `def solution(${names.join(", ")}):\n    # 在这里编写你的解法\n    pass\n`;
  if (language === "cpp") {
    const params = names.map((name, index) => `${cppShape(argumentShapes[index])} ${name}`).join(", ");
    return `#include <bits/stdc++.h>\nusing namespace std;\n\n${cppShape(returnShape)} solution(${params}) {\n  // 在这里编写你的解法\n  return ${defaultValue(returnShape, "cpp")};\n}\n`;
  }
  const params = names.map((name, index) => `${javaShape(argumentShapes[index])} ${name}`).join(", ");
  return `import java.util.*;\n\nclass Solution {\n  static ${javaShape(returnShape)} solution(${params}) {\n    // 在这里编写你的解法\n    return ${defaultValue(returnShape, "java")};\n  }\n}\n`;
}

function javascriptArrayParser(shape: ValueShape, source: string) {
  const values = `${source}.trim().split(/\\s+/).filter(Boolean)`;
  if (shape.kind === "number") return `${values}.map(Number)`;
  if (shape.kind === "boolean") return `${values}.map((value) => value.toLowerCase() === "true")`;
  return values;
}

function javascriptProgramStarter(names: string[], shapes: ValueShape[], returnShape: ValueShape) {
  const reads = names.flatMap((name, index) => {
    const shape = shapes[index];
    const next = `(lines[cursor++] ?? "")`;
    if (shape.kind === "number") return [`const ${name} = Number(${next});`];
    if (shape.kind === "boolean") return [`const ${name} = ${next}.trim().toLowerCase() === "true";`];
    if (shape.kind === "string") return [`const ${name} = ${next};`];
    if (shape.item?.kind === "array") {
      return [`const ${name}Rows = Number(${next});`, `const ${name} = Array.from({ length: ${name}Rows }, () => ${javascriptArrayParser(shape.item.item!, next)});`];
    }
    return [`const ${name} = ${javascriptArrayParser(shape.item!, next)};`];
  });
  const fallback = returnShape.kind === "array" ? "[]" : returnShape.kind === "string" ? '""' : returnShape.kind === "boolean" ? "false" : "0";
  const output = returnShape.kind === "array"
    ? returnShape.item?.kind === "array" ? 'console.log(result.map((row) => row.join(" ")).join("\\n"));' : 'console.log(result.join(" "));'
    : returnShape.kind === "boolean" ? 'console.log(result ? "true" : "false");' : "console.log(result);";
  return `const fs = require("fs");\nconst lines = fs.readFileSync(0, "utf8").replace(/\\r/g, "").split("\\n");\nlet cursor = 0;\n\n${reads.join("\n")}\n\n// 在这里编写完整算法\nconst result = ${fallback};\n\n${output}\n`;
}

function pythonArrayParser(shape: ValueShape, source: string) {
  if (shape.kind === "number") return `list(map(int, ${source}.split()))`;
  if (shape.kind === "boolean") return `[value.lower() == "true" for value in ${source}.split()]`;
  return `${source}.split()`;
}

function pythonProgramStarter(names: string[], shapes: ValueShape[], returnShape: ValueShape) {
  const reads = names.flatMap((name, index) => {
    const shape = shapes[index];
    const next = `(lines[cursor] if cursor < len(lines) else "")`;
    if (shape.kind === "array" && shape.item?.kind === "array") {
      return [`${name}_rows = int(${next} or 0)`, "cursor += 1", `${name} = []`, `for _ in range(${name}_rows):`, `    ${name}.append(${pythonArrayParser(shape.item.item!, next)})`, "    cursor += 1"];
    }
    const expression = shape.kind === "number" ? `int(${next} or 0)` : shape.kind === "boolean" ? `${next}.strip().lower() == "true"` : shape.kind === "string" ? next : pythonArrayParser(shape.item!, next);
    return [`${name} = ${expression}`, "cursor += 1"];
  });
  const fallback = returnShape.kind === "array" ? "[]" : returnShape.kind === "string" ? '""' : returnShape.kind === "boolean" ? "False" : "0";
  const output = returnShape.kind === "array"
    ? returnShape.item?.kind === "array" ? "for row in result:\n    print(*row)" : "print(*result)"
    : returnShape.kind === "boolean" ? 'print("true" if result else "false")' : "print(result)";
  return `import sys\n\nlines = sys.stdin.read().splitlines()\ncursor = 0\n\n${reads.join("\n")}\n\n# 在这里编写完整算法\nresult = ${fallback}\n\n${output}\n`;
}

function cppReadExpression(shape: ValueShape, source: string) {
  if (shape.kind === "number") return `stoll(${source})`;
  if (shape.kind === "boolean") return `${source} == "true"`;
  if (shape.kind === "string") return source;
  if (shape.item?.kind === "number") return `parseLongs(${source})`;
  if (shape.item?.kind === "boolean") return `parseBools(${source})`;
  return `parseWords(${source})`;
}

function cppPrintLines(shape: ValueShape, value = "result", indent = "  "): string[] {
  if (shape.kind !== "array") {
    if (shape.kind === "boolean") return [`${indent}cout << (${value} ? "true" : "false") << '\\n';`];
    return [`${indent}cout << ${value} << '\\n';`];
  }
  if (shape.item?.kind === "array") {
    return [`${indent}for (const auto& row : ${value}) {`, ...cppPrintLines(shape.item, "row", `${indent}  `), `${indent}}`];
  }
  const item = shape.item?.kind === "boolean" ? `(${value}[i] ? "true" : "false")` : `${value}[i]`;
  return [`${indent}for (size_t i = 0; i < ${value}.size(); ++i) {`, `${indent}  if (i) cout << ' ';`, `${indent}  cout << ${item};`, `${indent}}`, `${indent}cout << '\\n';`];
}

function cppProgramStarter(names: string[], shapes: ValueShape[], returnShape: ValueShape) {
  const reads = names.flatMap((name, index) => {
    const shape = shapes[index];
    if (shape.kind === "array" && shape.item?.kind === "array") {
      return [`int ${name}Rows = stoi(nextLine());`, `${cppShape(shape)} ${name};`, `for (int i = 0; i < ${name}Rows; ++i) ${name}.push_back(${cppReadExpression(shape.item, "nextLine()")});`];
    }
    return [`${cppShape(shape)} ${name} = ${cppReadExpression(shape, "nextLine()")};`];
  });
  return `#include <bits/stdc++.h>\nusing namespace std;\n\nstring nextLine() { string line; getline(cin, line); return line; }\nvector<long long> parseLongs(const string& line) { istringstream in(line); vector<long long> values; long long value; while (in >> value) values.push_back(value); return values; }\nvector<string> parseWords(const string& line) { istringstream in(line); vector<string> values; string value; while (in >> value) values.push_back(value); return values; }\nvector<bool> parseBools(const string& line) { istringstream in(line); vector<bool> values; string value; while (in >> value) values.push_back(value == "true"); return values; }\n\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n\n  ${reads.join("\n  ")}\n\n  // 在这里编写完整算法\n  ${cppShape(returnShape)} result = ${defaultValue(returnShape, "cpp")};\n\n${cppPrintLines(returnShape).join("\n")}  return 0;\n}\n`;
}

function javaParserName(shape: ValueShape) {
  if (shape.kind === "number") return "parseLongArray";
  if (shape.kind === "boolean") return "parseBooleanArray";
  return "parseStringArray";
}

function javaReadExpression(shape: ValueShape) {
  if (shape.kind === "number") return "Long.parseLong(nextLine(reader).trim())";
  if (shape.kind === "boolean") return 'nextLine(reader).trim().equalsIgnoreCase("true")';
  if (shape.kind === "string") return "nextLine(reader)";
  return `${javaParserName(shape.item!)}(nextLine(reader))`;
}

function javaPrintLines(shape: ValueShape, value = "result", indent = "    "): string[] {
  if (shape.kind !== "array") {
    if (shape.kind === "boolean") return [`${indent}System.out.println(${value} ? "true" : "false");`];
    return [`${indent}System.out.println(${value});`];
  }
  if (shape.item?.kind === "array") {
    return [`${indent}for (${javaShape(shape.item)} row : ${value}) {`, ...javaPrintLines(shape.item, "row", `${indent}  `), `${indent}}`];
  }
  return [`${indent}StringJoiner output = new StringJoiner(" ");`, `${indent}for (${javaShape(shape.item!)} value : ${value}) output.add(String.valueOf(value));`, `${indent}System.out.println(output);`];
}

function javaProgramStarter(names: string[], shapes: ValueShape[], returnShape: ValueShape) {
  const reads = names.flatMap((name, index) => {
    const shape = shapes[index];
    if (shape.kind === "array" && shape.item?.kind === "array") {
      const rowType = javaShape(shape.item);
      const base = rowType.replace(/\[\]$/, "");
      return [`int ${name}Rows = Integer.parseInt(nextLine(reader).trim());`, `${javaShape(shape)} ${name} = new ${base}[${name}Rows][];`, `for (int i = 0; i < ${name}Rows; i++) ${name}[i] = ${javaParserName(shape.item.item!)}(nextLine(reader));`];
    }
    return [`${javaShape(shape)} ${name} = ${javaReadExpression(shape)};`];
  });
  return `import java.io.*;\nimport java.util.*;\n\npublic class Main {\n  static String nextLine(BufferedReader reader) throws IOException {\n    String line = reader.readLine();\n    return line == null ? "" : line;\n  }\n\n  static long[] parseLongArray(String line) {\n    if (line.isBlank()) return new long[0];\n    return Arrays.stream(line.trim().split("\\\\s+")).mapToLong(Long::parseLong).toArray();\n  }\n\n  static String[] parseStringArray(String line) {\n    return line.isBlank() ? new String[0] : line.trim().split("\\\\s+");\n  }\n\n  static boolean[] parseBooleanArray(String line) {\n    String[] words = parseStringArray(line);\n    boolean[] values = new boolean[words.length];\n    for (int i = 0; i < words.length; i++) values[i] = Boolean.parseBoolean(words[i]);\n    return values;\n  }\n\n  public static void main(String[] args) throws Exception {\n    BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));\n\n    ${reads.join("\n    ")}\n\n    // 在这里编写完整算法\n    ${javaShape(returnShape)} result = ${defaultValue(returnShape, "java")};\n\n${javaPrintLines(returnShape).join("\n")}\n  }\n}\n`;
}

function AssistantPage({
  state,
  setState,
  openProblem,
  notify
}: {
  state: UserState;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
  openProblem: (id: string) => void;
  notify: (message: string) => void;
}) {
  const [focusCategoryId, setFocusCategoryId] = useState("auto");
  const [planSize, setPlanSize] = useState(5);
  const diagnostics = useMemo(() => calculateCatalogDiagnostics(state), [state]);
  const automaticFocus = diagnostics.find((item) => item.attempted > 0 || item.failed > 0)
    ?? diagnostics.find((item) => item.solved < item.total)
    ?? diagnostics[0];
  const focus = diagnostics.find((item) => item.category.id === focusCategoryId) ?? automaticFocus;
  const totalSolved = studyProblems.filter((problem) => catalogProblemStatus(problem, state) === "solved").length;
  const totalAttempted = studyProblems.filter((problem) => catalogProblemStatus(problem, state) === "attempted").length;
  const ratingCeiling = totalSolved < 20 ? 1500 : totalSolved < 80 ? 1800 : Number.POSITIVE_INFINITY;
  const failedNumbers = new Set(state.submissions.filter((item) => !item.accepted).map((item) => problems.find((problem) => problem.id === item.problemId)?.number).filter(Boolean));
  const recommendations = studyProblems
    .filter((problem) => problem.tracks.some((track) => track.categoryId === focus.category.id) && catalogProblemStatus(problem, state) !== "solved")
    .sort((left, right) => {
      const leftStatus = catalogProblemStatus(left, state) === "attempted" ? 0 : 1;
      const rightStatus = catalogProblemStatus(right, state) === "attempted" ? 0 : 1;
      if (leftStatus !== rightStatus) return leftStatus - rightStatus;
      const leftFailed = failedNumbers.has(left.number) ? 0 : 1;
      const rightFailed = failedNumbers.has(right.number) ? 0 : 1;
      if (leftFailed !== rightFailed) return leftFailed - rightFailed;
      const leftLevel = left.rating && left.rating <= ratingCeiling ? left.rating : (left.rating ?? 100000) + 100000;
      const rightLevel = right.rating && right.rating <= ratingCeiling ? right.rating : (right.rating ?? 100000) + 100000;
      if (leftLevel !== rightLevel) return leftLevel - rightLevel;
      return catalogTrack(left, focus.category.id).order - catalogTrack(right, focus.category.id).order;
    })
    .slice(0, planSize);

  const startProblem = (problem: StudyProblem) => {
    setState((current) => ({
      ...current,
      statuses: { ...current.statuses, [problem.id]: current.statuses[problem.id] === "solved" ? "solved" : "attempted" },
      lastOpenedAt: { ...current.lastOpenedAt, [problem.id]: new Date().toISOString() }
    }));
    openProblem(problem.id);
    notify("已记录为进行中，并在客户端内打开题目");
  };

  return (
    <div className="page assistant-page">
      <div className="page-title-row">
        <div><p className="eyebrow">ADAPTIVE PRACTICE</p><h1>AI 学习助手</h1><p>根据本地完成、进行中和失败提交记录生成下一组练习。</p></div>
        <button className="button secondary" onClick={() => openExternal(studyCatalogSource)}><ExternalLink size={17} /> 题单来源</button>
      </div>

      <section className="assistant-overview">
        <div className="assistant-summary">
          <span className="assistant-symbol"><Sparkles size={24} /></span>
          <div><p className="eyebrow">当前诊断</p><h2>{totalSolved ? `建议集中补齐：${focus.category.title}` : `建议从 ${focus.category.title} 开始`}</h2><p>{focus.failed ? `该方向关联到 ${focus.failed} 次未通过提交，优先回看基础章节。` : focus.attempted ? `还有 ${focus.attempted} 道进行中题目，先完成再扩展新题。` : `当前完成 ${focus.solved}/${focus.total}，推荐从低难度分和靠前章节逐步推进。`}</p></div>
        </div>
        <div className="assistant-kpis">
          <div><strong>{totalSolved}</strong><span>目录已完成</span></div>
          <div><strong>{totalAttempted}</strong><span>正在练习</span></div>
          <div><strong>{diagnostics.filter((item) => item.solved > 0).length}/12</strong><span>专题覆盖</span></div>
          <div><strong>{state.submissions.filter((item) => !item.accepted).length}</strong><span>未通过提交</span></div>
        </div>
      </section>

      <section className="assistant-layout">
        <div className="assistant-topics">
          <div className="assistant-section-title"><div><h2>薄弱项分析</h2><p>点击专题可调整推荐方向</p></div><button className={cls("assistant-auto", focusCategoryId === "auto" && "active")} onClick={() => setFocusCategoryId("auto")}><Target size={15} /> 自动</button></div>
          <div className="assistant-topic-list">
            {diagnostics.map((item) => (
              <button key={item.category.id} className={cls(item.category.id === focus.category.id && "active")} onClick={() => setFocusCategoryId(item.category.id)}>
                <div><strong>{item.category.title}</strong><span>{item.solved}/{item.total}</span></div>
                <div className="progress-track"><i style={{ width: `${item.percent}%` }} /></div>
                <small>{item.failed ? `${item.failed} 次失败关联` : item.attempted ? `${item.attempted} 道进行中` : item.solved ? `${item.percent}% 已完成` : "尚未开始"}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="assistant-recommendations">
          <div className="assistant-section-title">
            <div><h2>推荐题单</h2><p>{focus.category.title} · 适配当前进度</p></div>
            <div className="plan-size-control" aria-label="题单数量">{[5, 10, 15].map((size) => <button key={size} className={cls(planSize === size && "active")} onClick={() => setPlanSize(size)}>{size} 题</button>)}</div>
          </div>
          <div className="recommendation-list">
            {recommendations.map((problem, index) => {
              const track = catalogTrack(problem, focus.category.id);
              const current = catalogProblemStatus(problem, state);
              const reason = current === "attempted" ? "继续未完成题" : failedNumbers.has(problem.number) ? "复盘未通过题" : problem.rating && problem.rating <= ratingCeiling ? "难度适合当前阶段" : "按题单顺序补缺";
              return (
                <div className="recommendation-row" key={problem.id}>
                  <span className="recommendation-order">{String(index + 1).padStart(2, "0")}</span>
                  <div><strong>{problem.number}. {problem.title}</strong><small>{track.section} · {track.subsection}</small></div>
                  <span className="recommendation-reason">{reason}</span>
                  <span className="catalog-rating">{problem.rating ?? "-"}</span>
                  <CatalogDifficultyBadge difficulty={problem.difficulty} />
                  <button className="button compact" onClick={() => startProblem(problem)}>开始 <ArrowRight size={14} /></button>
                </div>
              );
            })}
            {!recommendations.length && <div className="empty-state"><Trophy size={36} /><strong>这个专题已经完成</strong><p>切换其他专题继续查漏补缺。</p></div>}
          </div>
        </div>
      </section>
    </div>
  );
}

function calculateCatalogDiagnostics(state: UserState) {
  const failedNumbers = state.submissions.filter((item) => !item.accepted).map((item) => problems.find((problem) => problem.id === item.problemId)?.number).filter(Boolean);
  return studyCategories.map((category) => {
    const related = studyProblems.filter((problem) => problem.tracks.some((track) => track.categoryId === category.id));
    const solved = related.filter((problem) => catalogProblemStatus(problem, state) === "solved").length;
    const attempted = related.filter((problem) => catalogProblemStatus(problem, state) === "attempted").length;
    const failed = failedNumbers.filter((number) => related.some((problem) => problem.number === number)).length;
    return { category, total: related.length, solved, attempted, failed, percent: related.length ? Math.round((solved / related.length) * 100) : 0 };
  }).sort((left, right) => {
    const leftActive = left.failed * 1000 + left.attempted * 10;
    const rightActive = right.failed * 1000 + right.attempted * 10;
    if (leftActive !== rightActive) return rightActive - leftActive;
    if (left.percent !== right.percent) return left.percent - right.percent;
    return studyCategories.findIndex((item) => item.id === left.category.id) - studyCategories.findIndex((item) => item.id === right.category.id);
  });
}

function Analytics({ state, openProblem }: { state: UserState; openProblem: (id: string) => void }) {
  const solved = problems.filter((problem) => state.statuses[problem.id] === "solved");
  const attempted = problems.filter((problem) => state.statuses[problem.id] === "attempted").length;
  const acceptedSubmissions = state.submissions.filter((item) => item.accepted).length;
  const submissionRate = state.submissions.length ? Math.round((acceptedSubmissions / state.submissions.length) * 100) : 0;
  const averageSeconds = solved.length ? Math.round(state.totalSeconds / solved.length) : 0;
  const topicStats = calculateTopicStats(state);
  const coveredTopics = topicStats.filter((item) => item.solved > 0).length;
  const weakestTopic = [...topicStats].filter((item) => item.total > 0).sort((a, b) => a.percent - b.percent)[0];
  const suggestedProblem = problems.find((problem) =>
    state.statuses[problem.id] !== "solved" && weakestTopic?.tags.some((tag) => problem.tags.includes(tag))
  ) ?? problems.find((problem) => state.statuses[problem.id] !== "solved") ?? problems[0];
  const byDifficulty = (["简单", "中等", "困难"] as Difficulty[]).map((difficulty) => ({
    difficulty,
    solved: solved.filter((problem) => problem.difficulty === difficulty).length,
    total: problems.filter((problem) => problem.difficulty === difficulty).length
  }));
  const maxDaily = Math.max(1, ...Object.values(state.activity));
  const recentDays = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - index));
    return { label: `${date.getMonth() + 1}/${date.getDate()}`, value: state.activity[dateKey(date)] ?? 0 };
  });

  return (
    <div className="page analytics-page">
      <div className="page-title-row">
        <div><p className="eyebrow">LEARNING ANALYTICS</p><h1>数据统计</h1><p>看见积累，也看见下一步该练什么。</p></div>
        <span className="collection-count"><CalendarDays size={17} /> 最近 14 天</span>
      </div>
      <section className="metric-grid analytics-metrics">
        <MetricCard icon={<CheckCircle2 size={23} />} tone="green" label="累计通过" value={`${solved.length} 题`} meta={`${problems.length} 题本地收录`} trend={`${attempted} 题进行中`} />
        <MetricCard icon={<TimerReset size={23} />} tone="blue" label="每题平均投入" value={formatDuration(averageSeconds)} meta={`累计 ${formatDuration(state.totalSeconds)}`} trend="实际计时" />
        <MetricCard icon={<Trophy size={23} />} tone="orange" label="本地提交通过率" value={`${submissionRate}%`} meta={`${state.submissions.length} 次本地提交`} trend={`${acceptedSubmissions} 次通过`} />
        <MetricCard icon={<Network size={23} />} tone="purple" label="覆盖知识点" value={`${coveredTopics}/${topicStats.filter((item) => item.total > 0).length}`} meta="按已通过题目标签统计" trend="真实覆盖" />
      </section>
      <section className="analytics-grid">
        <div className="panel trend-panel">
          <PanelHeader title="近两周刷题趋势" subtitle="每日通过题数" />
          <div className="bar-chart">
            {recentDays.map((day) => (
              <div key={day.label}><span style={{ height: day.value ? `${Math.max(6, (day.value / maxDaily) * 100)}%` : "0" }} data-value={day.value} /><small>{day.label}</small></div>
            ))}
          </div>
        </div>
        <div className="panel difficulty-panel">
          <PanelHeader title="难度分布" subtitle="已完成 / 已收录" />
          <div className="donut-wrap">
            <div className="donut" style={{ "--progress": `${Math.round((solved.length / Math.max(1, problems.length)) * 360)}deg` } as React.CSSProperties}><div><strong>{solved.length}</strong><span>已完成</span></div></div>
            <div className="difficulty-list">
              {byDifficulty.map((item) => (
                <div key={item.difficulty}>
                  <DifficultyBadge difficulty={item.difficulty} />
                  <span>{item.solved} / {item.total}</span>
                  <div className="progress-track"><i style={{ width: `${(item.solved / item.total) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="panel skill-panel">
          <PanelHeader title="能力雷达" subtitle="基于完成题型估算" />
          <div className="skill-bars">
            {topicStats.map((category) => {
              return (
                <div key={category.name}>
                  <span>{category.name}</span><div className="progress-track"><i style={{ width: `${category.percent}%`, background: category.color }} /></div><strong>{category.solved}/{category.total}</strong>
                </div>
              );
            })}
          </div>
        </div>
        <div className="panel insight-panel">
          <span className="insight-icon"><Sparkles size={22} /></span>
          <div><p className="eyebrow">基于当前记录</p><h2>{solved.length ? `继续练习${weakestTopic?.name ?? "未覆盖知识点"}` : "从第一道题建立真实学习记录"}</h2><p>{solved.length ? `${weakestTopic?.name ?? "该方向"}当前完成 ${weakestTopic?.solved ?? 0}/${weakestTopic?.total ?? 0} 题，建议从尚未通过的收录题目继续。` : "完成本地提交后，趋势、通过率与知识点建议会自动更新。"}</p></div>
          <button className="button primary" onClick={() => openProblem(suggestedProblem.id)}>开始练习 <ArrowRight size={17} /></button>
        </div>
      </section>
    </div>
  );
}

function Favorites({
  state,
  openProblem,
  setState
}: {
  state: UserState;
  openProblem: (id: string) => void;
  setState: React.Dispatch<React.SetStateAction<UserState>>;
}) {
  const items = state.favorites.map(findPracticeItem).filter(Boolean) as Array<Problem | StudyProblem>;
  return (
    <div className="page favorites-page">
      <div className="page-title-row">
        <div><p className="eyebrow">MY COLLECTION</p><h1>我的收藏</h1><p>把值得二刷、容易忘记的题目留在这里。</p></div>
        <span className="collection-count"><Bookmark size={18} /> {items.length} 道收藏</span>
      </div>
      {items.length ? (
        <div className="favorite-grid">
          {items.map((problem) => (
            <article className="favorite-card panel" key={problem.id}>
              <div className="favorite-card-top">
                <span className={cls("platform-badge", practiceItemPlatform(problem) === "牛客" ? "nowcoder" : "leetcode")}>{practiceItemPlatform(problem)}</span>
                <button className="icon-button small" title="取消收藏" onClick={() => setState((current) => ({ ...current, favorites: current.favorites.filter((id) => id !== problem.id) }))}><BookmarkCheck size={18} /></button>
              </div>
              <h2>{problem.number}. {problem.title}</h2>
              <p>{practiceItemDescription(problem).slice(0, 78)}{practiceItemDescription(problem).length > 78 ? "..." : ""}</p>
              <div className="favorite-tags">
                {(isStudyProblem(problem) ? problem.tracks.slice(0, 3).map((track) => track.section) : problem.tags).filter((tag, index, values) => values.indexOf(tag) === index).map((tag) => <span key={tag}>{tag}</span>)}
              </div>
              <div className="favorite-footer">
                {isStudyProblem(problem) ? <CatalogDifficultyBadge difficulty={problem.difficulty} /> : <DifficultyBadge difficulty={problem.difficulty} />}
                <button className="button compact" onClick={() => openProblem(problem.id)}>继续练习 <ArrowRight size={15} /></button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state panel"><FolderHeart size={42} /><strong>收藏夹还是空的</strong><p>在题库中点击星标即可加入收藏。</p></div>
      )}
    </div>
  );
}

function ProfileModal({
  state,
  onClose,
  onSave
}: {
  state: UserState;
  onClose: () => void;
  onSave: (patch: Partial<UserState>) => void;
}) {
  const [name, setName] = useState(state.name);
  const [goal, setGoal] = useState(state.goal);
  return (
    <ModalShell title="个人设置" subtitle="调整昵称与每日训练目标" onClose={onClose}>
      <div className="profile-summary"><span className="large-avatar">{name.slice(0, 1) || "C"}</span><div><strong>{name || "刷题同学"}</strong><span>本地学习档案</span></div></div>
      <label className="form-field"><span>昵称</span><input value={name} maxLength={12} onChange={(event) => setName(event.target.value)} /></label>
      <label className="form-field"><span>每日目标</span><div className="goal-stepper"><button onClick={() => setGoal(Math.max(1, goal - 1))}>−</button><strong>{goal} 道</strong><button onClick={() => setGoal(Math.min(20, goal + 1))}>+</button></div></label>
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>取消</button><button className="button primary" onClick={() => { onSave({ name: name.trim() || "刷题同学", goal }); onClose(); }}>保存设置</button></div>
    </ModalShell>
  );
}

function ImportModal({
  onClose,
  notify,
  goProblems
}: {
  onClose: () => void;
  notify: (message: string) => void;
  goProblems: () => void;
}) {
  const [url, setUrl] = useState("");
  const normalizedUrl = normalizeSupportedProblemUrl(url);
  const platform = normalizedUrl?.includes("leetcode.cn") ? "LeetCode 力扣" : normalizedUrl?.includes("nowcoder.com") ? "NowCoder 牛客" : "待识别";
  const valid = Boolean(normalizedUrl);
  return (
    <ModalShell title="导入题目链接" subtitle="支持力扣与牛客官方题目地址" onClose={onClose}>
      <label className="form-field"><span>题目链接</span><div className="url-input"><Globe2 size={17} /><input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://leetcode.cn/problems/..." /></div></label>
      <div className="import-detect"><span className={valid ? "valid" : ""}>{valid ? <CheckCircle2 size={18} /> : <Search size={18} />}</span><div><strong>{platform}</strong><p>{valid ? "链接格式正确，可以直接在官方平台打开。" : "粘贴链接后自动识别平台。"}</p></div></div>
      <div className="import-note"><Lightbulb size={18} /><p>平台账号和提交记录仍由官方站点管理；CodeFlow 保存你的本地草稿、笔记、收藏与训练统计。</p></div>
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>取消</button><button className="button primary" disabled={!normalizedUrl} onClick={() => { if (normalizedUrl) openExternal(normalizedUrl); notify("已打开官方题目"); onClose(); goProblems(); }}>打开官方题目</button></div>
    </ModalShell>
  );
}

function normalizeSupportedProblemUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const supported = host === "leetcode.cn" || host.endsWith(".leetcode.cn") || host === "nowcoder.com" || host.endsWith(".nowcoder.com");
    return supported ? url.href : null;
  } catch {
    return null;
  }
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-header"><div><h2 id="modal-title">{title}</h2><p>{subtitle}</p></div><button className="icon-button" title="关闭" aria-label="关闭" onClick={onClose}><X size={19} /></button></div>
        {children}
      </div>
    </div>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`difficulty ${difficulty === "简单" ? "easy" : difficulty === "中等" ? "medium" : "hard"}`}>{difficulty}</span>;
}

function StatusMark({ status }: { status: "todo" | "attempted" | "solved" }) {
  if (status === "solved") return <span className="status-mark solved" title="已完成"><Check size={14} /></span>;
  if (status === "attempted") return <span className="status-mark attempted" title="进行中"><MoreHorizontal size={14} /></span>;
  return <span className="status-mark todo" title="未开始" />;
}

function calculateStreak(activity: Record<string, number>) {
  let streak = 0;
  const date = new Date();
  if (!(activity[dateKey(date)] > 0)) date.setDate(date.getDate() - 1);
  while (activity[dateKey(date)] > 0) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

function calculateLongestStreak(activity: Record<string, number>) {
  const activeDays = Object.entries(activity)
    .filter(([, count]) => count > 0)
    .map(([day]) => day)
    .sort();
  let longest = 0;
  let current = 0;
  let previous: Date | null = null;
  for (const day of activeDays) {
    const date = new Date(`${day}T00:00:00`);
    const consecutive = previous && Math.round((date.getTime() - previous.getTime()) / 86400000) === 1;
    current = consecutive ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = date;
  }
  return longest;
}

function sumRecentDays(values: Record<string, number>, days: number) {
  let total = 0;
  for (let index = 0; index < days; index += 1) {
    const date = new Date();
    date.setDate(date.getDate() - index);
    total += values[dateKey(date)] ?? 0;
  }
  return total;
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} 秒`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

function formatRelativeTime(value?: string) {
  if (!value) return "刚刚打开";
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  if (elapsed < 60000) return "刚刚打开";
  if (elapsed < 3600000) return `${Math.floor(elapsed / 60000)} 分钟前`;
  if (elapsed < 86400000) return `${Math.floor(elapsed / 3600000)} 小时前`;
  return `${Math.floor(elapsed / 86400000)} 天前`;
}

function calculateTopicStats(state: UserState) {
  return categories.map((category) => {
    const related = problems.filter((problem) => problem.tags.some((tag) => category.tags.includes(tag)));
    const solved = related.filter((problem) => state.statuses[problem.id] === "solved").length;
    return {
      ...category,
      total: related.length,
      solved,
      percent: related.length ? Math.round((solved / related.length) * 100) : 0
    };
  });
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
