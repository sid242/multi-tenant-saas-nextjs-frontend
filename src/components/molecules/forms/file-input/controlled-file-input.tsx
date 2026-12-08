import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ControlledFileInput({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  accept = "image/png,image/jpeg",
}: {
  id: string;
  label: string;
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  disabled?: boolean;
  accept?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        key={value?.name ?? "empty"}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={(event) => onChange(event?.target?.files?.[0] ?? null)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
