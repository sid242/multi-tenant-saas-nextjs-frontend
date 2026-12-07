import { type ReactNode } from "react";
import { ShieldAlertIcon } from "lucide-react";

export function AccessRestrictedState({
  description,
  action,
}: {
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="bg-card border-border/80 flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border p-6 text-center shadow-xs sm:p-8">
      <div className="border-warning/25 bg-warning/10 text-warning flex size-12 items-center justify-center rounded-xl border">
        <ShieldAlertIcon aria-hidden="true" className="size-6" />
      </div>
      <h2 className="text-xl font-bold tracking-tight text-balance">Access Restricted</h2>
      <p className="text-muted-foreground max-w-md text-sm text-pretty">{description}</p>
      {action && <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div>}
    </section>
  );
}
