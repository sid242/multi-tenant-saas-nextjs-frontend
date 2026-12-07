import { type ReactNode } from "react";

export function ResourceFormLayout({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-12">
      <div className="grid min-w-0 gap-6 xl:col-span-8">{children}</div>
      <aside className="min-w-0 xl:col-span-4">{aside}</aside>
    </div>
  );
}
