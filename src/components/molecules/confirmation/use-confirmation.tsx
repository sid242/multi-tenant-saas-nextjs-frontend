"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/molecules/confirm-dialog";

/** An accessible confirmation that settles on cancel, replacement, or unmount. */
export function useConfirmation() {
  const [description, setDescription] = useState<string | null>(null);
  const pending = useRef<((confirmed: boolean) => void) | null>(null);

  useEffect(() => () => pending.current?.(false), []);

  function settle(confirmed: boolean) {
    pending.current?.(confirmed);
    pending.current = null;
    setDescription(null);
  }

  const confirm = useCallback((message: string): Promise<boolean> => {
    pending.current?.(false);
    setDescription(message);
    return new Promise((resolve) => {
      pending.current = resolve;
    });
  }, []);

  const confirmationDialog = (
    <ConfirmDialog
      open={description !== null}
      onOpenChange={(open) => {
        if (!open) settle(false);
      }}
      title="Confirm action"
      description={description ?? ""}
      confirmLabel="Continue"
      onConfirm={() => settle(true)}
    />
  );

  return { confirm, confirmationDialog };
}
