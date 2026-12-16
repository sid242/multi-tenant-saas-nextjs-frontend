"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export function CopyableValue({ value, label = "Copy value" }: { value: string; label?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="bg-muted/40 border-border/80 space-y-2 rounded-xl border p-3">
      <div className="flex items-start gap-3">
        <code className="min-w-0 flex-1 text-xs break-all select-all">{value}</code>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={label}
          onClick={() => void copy()}
        >
          {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
      </div>
      <Typography variant="help" role="status">
        {status === "copied"
          ? "Copied to clipboard"
          : status === "error"
            ? "Copy failed. Select and copy the value manually."
            : label}
      </Typography>
    </div>
  );
}
