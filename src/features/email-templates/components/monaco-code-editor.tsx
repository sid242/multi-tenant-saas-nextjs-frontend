"use client";

import Editor, { loader, type EditorProps } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import { useTheme } from "next-themes";

declare global {
  interface Window {
    MonacoEnvironment?: {
      getWorker?: (workerId: string, label: string) => Worker;
    };
  }
}

function resolveWorkerKind(label: string): string {
  if (label === "html" || label === "handlebars" || label === "razor") return "html";
  if (label === "css" || label === "scss" || label === "less") return "css";
  if (label === "json") return "json";
  if (label === "typescript" || label === "javascript") return "ts";
  return "editor";
}

if (typeof window !== "undefined" && !window.MonacoEnvironment) {
  window.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      return new Worker(`/api/assets/monaco/${resolveWorkerKind(label)}`);
    },
  };
}

loader.config({ monaco });

export function MonacoCodeEditor(props: EditorProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Editor
      defaultLanguage="html"
      {...props}
      theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        lineNumbers: "on",
        wordWrap: "on",
        formatOnPaste: true,
        automaticLayout: true,
        tabSize: 2,
        ...props.options,
      }}
    />
  );
}
