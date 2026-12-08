import { type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

interface SubmitButtonProps extends Omit<
  Extract<ComponentProps<typeof Button>, { asChild?: false }>,
  "type" | "asChild" | "loading"
> {
  pending?: boolean;
  pendingText?: string;
}

/** Renders the submit button component. */
export function SubmitButton({
  pending,
  pendingText,
  children,
  disabled,
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={disabled} loading={pending} {...props}>
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
