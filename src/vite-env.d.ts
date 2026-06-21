/// <reference types="vite/client" />

interface Window {
  desktop?: {
    openExternal: (url: string) => Promise<boolean>;
    copyText: (text: string) => Promise<boolean>;
    getRuntimes: () => Promise<Record<"python" | "cpp" | "java", { available: boolean; version?: string }>>;
    getLeetCodeProblem: (slug: string) => Promise<{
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
    }>;
    executeCode: (request: {
      language: "javascript" | "python" | "cpp" | "java";
      mode: "program" | "function";
      code: string;
      cases?: Array<{ input: string; expected: string; hidden?: boolean }>;
      tests?: Array<{ args: unknown[]; expected: unknown; hidden?: boolean }>;
    }) => Promise<{
      ok: boolean;
      output: string;
      cases?: Array<{ passed: boolean; output: string; expected: string }>;
      error?: string;
      timedOut?: boolean;
    }>;
    platform: string;
  };
}
