"use client";

import Editor, { loader, type EditorProps } from "@monaco-editor/react";
import * as monaco from "monaco-editor";

loader.config({ monaco });

export function MonacoCodeEditor(props: EditorProps) {
  return <Editor {...props} />;
}
