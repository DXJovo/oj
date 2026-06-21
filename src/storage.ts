import type { ProblemStatus } from "./data";

export type UserState = {
  name: string;
  goal: number;
  theme: "light" | "dark";
  statuses: Record<string, ProblemStatus>;
  favorites: string[];
  notes: Record<string, string>;
  drafts: Record<string, string>;
  activity: Record<string, number>;
  submissions: Array<{
    problemId: string;
    accepted: boolean;
    submittedAt: string;
    language: "javascript" | "python" | "cpp" | "java";
    mode: "program" | "function";
  }>;
  totalSeconds: number;
  studyByDate: Record<string, number>;
  lastOpenedAt: Record<string, string>;
  recent: string[];
};

const STORAGE_KEY = "codeflow-state-v2";
const LEGACY_STORAGE_KEY = "codeflow-state-v1";

const initialState: UserState = {
  name: "刷题同学",
  goal: 5,
  theme: "light",
  statuses: {},
  favorites: [],
  notes: {},
  drafts: {},
  activity: {},
  submissions: [],
  totalSeconds: 0,
  studyByDate: {},
  lastOpenedAt: {},
  recent: []
};

export function loadState(): UserState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeState(JSON.parse(saved));
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const migrated = migrateLegacyState(JSON.parse(legacy));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return normalizeState({});
  } catch {
    return normalizeState({});
  }
}

function normalizeState(value: unknown): UserState {
  const source = isRecord(value) ? value : {};
  const statuses = Object.fromEntries(
    Object.entries(recordValue(source.statuses)).filter((entry): entry is [string, ProblemStatus] =>
      ["todo", "attempted", "solved"].includes(String(entry[1]))
    )
  );
  const submissions = Array.isArray(source.submissions)
    ? source.submissions.flatMap((item) => {
      if (!isRecord(item) || typeof item.problemId !== "string" || typeof item.accepted !== "boolean" || typeof item.submittedAt !== "string") return [];
      if (!["javascript", "python", "cpp", "java"].includes(String(item.language)) || !["program", "function"].includes(String(item.mode))) return [];
      if (Number.isNaN(Date.parse(item.submittedAt))) return [];
      return [{
        problemId: item.problemId,
        accepted: item.accepted,
        submittedAt: item.submittedAt,
        language: item.language as UserState["submissions"][number]["language"],
        mode: item.mode as UserState["submissions"][number]["mode"]
      }];
    }).slice(-1000)
    : [];
  return {
    name: typeof source.name === "string" && source.name.trim() ? source.name.trim().slice(0, 12) : initialState.name,
    goal: clampInteger(source.goal, 1, 20, initialState.goal),
    theme: source.theme === "dark" ? "dark" : "light",
    statuses,
    favorites: uniqueStrings(source.favorites),
    notes: stringRecord(source.notes),
    drafts: stringRecord(source.drafts),
    activity: numberRecord(source.activity),
    submissions,
    totalSeconds: nonNegativeNumber(source.totalSeconds),
    studyByDate: numberRecord(source.studyByDate),
    lastOpenedAt: stringRecord(source.lastOpenedAt),
    recent: uniqueStrings(source.recent).slice(0, 6)
  };
}

function migrateLegacyState(value: Record<string, unknown>): UserState {
  const legacyDrafts = isRecord(value.drafts) ? value.drafts as Record<string, string> : {};
  const drafts = { ...legacyDrafts };
  for (const [key, code] of Object.entries(legacyDrafts)) {
    const directMatch = key.match(/^(lc-[^:]+)$/);
    const languageMatch = key.match(/^(lc-[^:]+):(javascript|python|cpp|java)$/);
    if (directMatch) drafts[`${directMatch[1]}:javascript:function:v2`] = code;
    if (languageMatch) drafts[`${languageMatch[1]}:${languageMatch[2]}:function:v2`] = code;
  }
  const notes = isRecord(value.notes) ? value.notes as Record<string, string> : {};
  const contentIds = new Set([
    ...Object.keys(drafts).map((key) => key.split(":")[0]),
    ...Object.entries(notes).filter(([, note]) => Boolean(note)).map(([id]) => id)
  ]);
  const demoStatuses = new Set(["lc-1", "lc-20", "lc-53", "nc-bm1"]);
  const statuses = Object.fromEntries(
    Object.entries(isRecord(value.statuses) ? value.statuses : {}).filter(([id]) => !demoStatuses.has(id) || contentIds.has(id))
  ) as Record<string, ProblemStatus>;
  const favorites = Array.isArray(value.favorites)
    ? value.favorites.filter((id): id is string => typeof id === "string" && (!new Set(["lc-53", "lc-200"]).has(id) || contentIds.has(id)))
    : [];
  const demoActivity = new Set(["2026-06-13", "2026-06-14", "2026-06-15", "2026-06-17", "2026-06-18", "2026-06-19", "2026-06-20"]);
  const activity = Object.fromEntries(
    Object.entries(isRecord(value.activity) ? value.activity : {}).filter(([day]) => !demoActivity.has(day))
  ) as Record<string, number>;
  const recent = Array.isArray(value.recent)
    ? value.recent.filter((id): id is string => typeof id === "string" && (contentIds.has(id) || id in statuses))
    : [];
  return normalizeState({
    name: typeof value.name === "string" ? value.name : initialState.name,
    goal: typeof value.goal === "number" ? value.goal : initialState.goal,
    theme: value.theme === "dark" ? "dark" : "light",
    statuses,
    favorites,
    notes,
    drafts,
    activity,
    recent
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function recordValue(value: unknown) {
  return isRecord(value) ? value : {};
}

function uniqueStrings(value: unknown) {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length > 0))] : [];
}

function stringRecord(value: unknown) {
  return Object.fromEntries(Object.entries(recordValue(value)).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

function numberRecord(value: unknown) {
  return Object.fromEntries(Object.entries(recordValue(value)).flatMap(([key, item]) => {
    const number = nonNegativeNumber(item);
    return number > 0 ? [[key, number]] : [];
  }));
}

function nonNegativeNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

function clampInteger(value: unknown, minimum: number, maximum: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, Math.round(value)))
    : fallback;
}

export function saveState(state: UserState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
