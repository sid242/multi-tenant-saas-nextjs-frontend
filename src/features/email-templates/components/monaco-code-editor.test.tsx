import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { MonacoCodeEditor } from "./monaco-code-editor";

const theme = vi.hoisted(() => ({ resolvedTheme: "light" }));
vi.mock("next-themes", () => ({ useTheme: () => theme }));
vi.mock("monaco-editor", () => ({}));
vi.mock("@monaco-editor/react", () => ({
  loader: { config: vi.fn() },
  default: (props: { theme: string; defaultLanguage: string }) => (
    <div data-theme={props.theme} data-language={props.defaultLanguage} />
  ),
}));

it("uses the light HTML editor theme for both messaging studios", () => {
  theme.resolvedTheme = "light";
  const html = renderToStaticMarkup(<MonacoCodeEditor />);
  expect(html).toContain('data-theme="light"');
  expect(html).toContain('data-language="html"');
});

it("follows dark mode even when a caller supplies a stale light theme", () => {
  theme.resolvedTheme = "dark";
  expect(renderToStaticMarkup(<MonacoCodeEditor theme="light" />)).toContain(
    'data-theme="vs-dark"',
  );
});
