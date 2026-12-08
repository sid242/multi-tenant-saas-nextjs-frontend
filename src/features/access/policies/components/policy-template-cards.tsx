"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api/errors";

import { useCreatePolicyTemplate, usePolicyRegistry } from "../queries";
import { policyTemplateInputSchema } from "../schemas";

const templates = [
  {
    key: "OWN",
    label: "Owned records",
    description: "Limit access to records created by the caller.",
  },
  {
    key: "TEAM",
    label: "Team scope",
    description: "Share access within the caller’s reporting team.",
  },
  {
    key: "DEPARTMENT",
    label: "Department scope",
    description: "Match the caller’s department assignments.",
  },
  {
    key: "GEO",
    label: "Geographic scope",
    description: "Apply the caller’s configured geographic scope.",
  },
] as const;

export function PolicyTemplateCards() {
  const [selected, setSelected] = useState<(typeof templates)[number] | null>(null);
  const registry = usePolicyRegistry();
  const mutation = useCreatePolicyTemplate();
  const form = useForm<z.infer<typeof policyTemplateInputSchema>>({
    resolver: zodResolver(policyTemplateInputSchema),
    defaultValues: { templateKey: "OWN", resource: "leads", action: "read", name: "" },
  });
  async function submit(values: z.infer<typeof policyTemplateInputSchema>) {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync(values);
      setSelected(null);
      toast.success("Policy created. Attach it to a role to activate its scope.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }
  return (
    <section aria-label="Policy templates" className="space-y-3">
      <h2 className="text-lg font-semibold">Start from a policy template</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {templates.map((template) => (
          <Button
            key={template.key}
            type="button"
            variant="outline"
            className="h-auto flex-col items-start gap-2 p-4 text-left whitespace-normal"
            onClick={() => {
              form.reset({
                templateKey: template.key,
                resource: "leads",
                action: "read",
                name: "",
              });
              setSelected(template);
            }}
          >
            <span className="font-semibold">{template.label}</span>
            <span className="text-muted-foreground text-xs font-normal">
              {template.description}
            </span>
          </Button>
        ))}
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.label}</DialogTitle>
            <DialogDescription>
              Creates a reusable allow policy. Review it and attach it to a role before expecting it
              to affect access.
            </DialogDescription>
          </DialogHeader>
          <FormWrapper methods={form} onSubmit={submit}>
            <ControlledInput
              name="name"
              label="Policy name"
              required
              disabled={mutation.isPending}
            />
            <ControlledSelect
              name="resource"
              label="Resource"
              options={(registry.data?.resources ?? []).map((resource) => ({
                value: resource.resource,
                label: resource.displayName,
              }))}
              returnPrimitiveValue
              disabled={mutation.isPending}
            />
            <ControlledInput
              name="action"
              label="Action"
              description="Use a supported action such as read or update. The server validates template compatibility."
              disabled={mutation.isPending}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => setSelected(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Creating…" : "Create policy"}
              </Button>
            </div>
          </FormWrapper>
        </DialogContent>
      </Dialog>
    </section>
  );
}
