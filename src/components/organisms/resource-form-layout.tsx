"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useFormContext } from "react-hook-form";

import { useConfirmation } from "@/components/molecules/confirmation";

export function ResourceFormLayout({
  children,
  aside,
  asideSize = "default",
  footer,
}: {
  children: ReactNode;
  aside?: ReactNode;
  asideSize?: "default" | "wide";
  footer?: ReactNode;
}) {
  const form = useFormContext();
  const dirty = form?.formState?.isDirty === true && !form?.formState?.isSubmitSuccessful;
  const router = useRouter();
  const { confirm, confirmationDialog } = useConfirmation();
  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    async function navigate(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target ||
        anchor.hasAttribute("download")
      )
        return;
      const destination = new URL(anchor.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        (destination.pathname === window.location.pathname &&
          destination.search === window.location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (await confirm("You have unsaved changes. Leave this page and discard them?"))
        router.push(destination.pathname + destination.search + destination.hash);
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, router, confirm]);
  return (
    <>
      {confirmationDialog}
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div
          className={
            aside
              ? asideSize === "wide"
                ? "grid min-w-0 gap-6 xl:col-span-6"
                : "grid min-w-0 gap-6 xl:col-span-8"
              : "grid min-w-0 gap-6 xl:col-span-12"
          }
        >
          {children}
        </div>
        {aside && (
          <aside className={asideSize === "wide" ? "min-w-0 xl:col-span-6" : "min-w-0 xl:col-span-4"}>
            {aside}
          </aside>
        )}
      </div>
      {footer && (
        <div className="bg-background/95 border-border/80 sticky bottom-0 z-20 flex flex-wrap items-center justify-end gap-3 border-t py-4 backdrop-blur-md">
          {footer}
        </div>
      )}
    </>
  );
}
