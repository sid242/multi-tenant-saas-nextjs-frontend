"use client";

import Editor, { loader, type EditorProps } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import { useTheme } from "next-themes";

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
