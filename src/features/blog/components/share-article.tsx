"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function ShareArticle({ url }: { url: string }) {
  const [status, setStatus] = useState("");
  return (
    <div className="my-6 flex items-center gap-3">
      <Button
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setStatus("Link copied");
          } catch {
            setStatus("Copy this page URL from the address bar");
          }
        }}
      >
        Copy article link
      </Button>
      <span role="status" className="text-muted-foreground text-sm">
        {status}
      </span>
    </div>
  );
}
