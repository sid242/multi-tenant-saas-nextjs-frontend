"use client";

import { useId, useState, type Ref } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { OTP_LENGTH } from "./otp-input.constants";
import { normalizeOtp } from "./otp-input.utils";

export function ControlledOtpInput({
  value,
  onChange,
  onBlur,
  disabled,
  error,
  label = "Authentication code",
  name,
  ref,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  error?: string;
  label?: string;
  name?: string;
  ref?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [caret, setCaret] = useState(0);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative max-w-sm">
        <div aria-hidden="true" className={cn("grid grid-cols-6 gap-2", disabled && "opacity-50")}>
          {Array.from({ length: OTP_LENGTH }, (_, index) => (
            <span
              key={index}
              className={cn(
                "bg-background border-input flex h-12 min-w-0 items-center justify-center rounded-xl border font-mono text-lg shadow-xs",
                caret === index && "ring-ring/40 ring-2",
                error && "border-destructive",
              )}
            >
              {value[index] ?? ""}
            </span>
          ))}
        </div>
        <Input
          id={id}
          ref={ref}
          name={name}
          value={value}
          onChange={(event) => onChange(normalizeOtp(event?.target?.value ?? ""))}
          onSelect={(event) =>
            setCaret(Math.min(OTP_LENGTH - 1, event.currentTarget.selectionStart ?? value.length))
          }
          onBlur={onBlur}
          disabled={disabled}
          autoFocus={autoFocus}
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={OTP_LENGTH}
          required
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="absolute inset-0 h-full w-full cursor-text text-transparent caret-transparent opacity-0 select-none disabled:cursor-not-allowed disabled:opacity-0"
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
