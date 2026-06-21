import Editor, { loader, type Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditor, Position } from "monaco-editor";
import * as localMonaco from "monaco-editor/esm/vs/editor/editor.api.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import TypeScriptWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import "monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js";
import "monaco-editor/esm/vs/basic-languages/java/java.contribution.js";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";

type LanguageId = "javascript" | "python" | "cpp" | "java";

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

loader.config({ monaco: localMonaco });

(globalThis as typeof globalThis & {
  MonacoEnvironment: { getWorker: (_moduleId: string, label: string) => Worker };
}).MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === "typescript" || label === "javascript") return new TypeScriptWorker();
    return new EditorWorker();
  }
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

export default function CodeEditor({
  problemId,
  language,
  dark,
  value,
  onChange
}: {
  problemId: string;
  language: LanguageId;
  dark: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Editor
      beforeMount={configureMonaco}
      height="100%"
      language={monacoLanguage[language]}
      path={`${problemId}.${languageExtension[language]}`}
      theme={dark ? "codeflow-dark" : "codeflow-light"}
      value={value}
      onChange={(nextValue) => onChange(nextValue ?? "")}
      loading={<div className="editor-loading">正在加载编辑器...</div>}
      options={{
        automaticLayout: true,
        minimap: { enabled: false },
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: 13,
        lineHeight: 22,
        lineNumbersMinChars: 3,
        padding: { top: 14, bottom: 14 },
        tabSize: 2,
        insertSpaces: true,
        autoIndent: "full",
        formatOnPaste: true,
        formatOnType: true,
        quickSuggestions: { other: true, comments: false, strings: false },
        suggestOnTriggerCharacters: true,
        tabCompletion: "on",
        acceptSuggestionOnEnter: "on",
        wordBasedSuggestions: "currentDocument",
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: "smooth",
        renderWhitespace: "selection"
      }}
    />
  );
}
