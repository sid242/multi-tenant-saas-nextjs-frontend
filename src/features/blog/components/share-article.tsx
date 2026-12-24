"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export function ShareArticle({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const [fallbackMessage, setFallbackMessage] = useState("");

  return (
    <div className="my-6 flex flex-wrap items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 rounded-xl"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setFallbackMessage("Link copied to clipboard");
          } catch {
            setCopied(false);
            setFallbackMessage("Copy this page URL from your browser bar");
          }
        }}
      >
        {copied ? (
          <CheckIcon aria-hidden="true" className="text-success size-4" />
        ) : (
          <CopyIcon aria-hidden="true" className="size-4" />
        )}
        {copied ? "Copied link" : "Copy article link"}
      </Button>
      {fallbackMessage && (
        <Typography variant="help" as="span" role="status">
          {fallbackMessage}
        </Typography>
      )}
    </div>
  );
}
