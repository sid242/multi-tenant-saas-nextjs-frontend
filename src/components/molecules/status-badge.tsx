import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const dotColors = {
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  destructive: "bg-destructive",
  neutral: "bg-muted-foreground",
} as const;

export function StatusBadge({
  tone,
  label,
  className,
}: {
  tone: keyof typeof dotColors;
  label: string;
  className?: string;
}) {
  return (
    <Badge variant={tone} className={className}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", dotColors[tone])} />
      {label}
    </Badge>
  );
}
