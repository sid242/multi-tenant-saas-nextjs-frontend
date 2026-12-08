"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquareHeart } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ControlledSelect, ControlledTextarea, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api/errors";

import { useSubmitFeedback } from "../queries";

const schema = z.object({
  rating: z.enum(["1", "2", "3", "4", "5"]),
  category: z.enum(["GENERAL", "BUG", "FEATURE", "UI"]),
  comment: z.string().trim().min(1, "Please enter your feedback").max(5000),
});
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const mutation = useSubmitFeedback();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { rating: "5", category: "GENERAL", comment: "" },
  });
  const submit = async (values: z.infer<typeof schema>) => {
    try {
      await mutation.mutateAsync({
        ...values,
        rating: Number(values.rating),
        metadata: { url: window.location.href },
      });
      form.reset();
      setOpen(false);
      toast.success("Thank you for your feedback!");
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!mutation.isPending) setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MessageSquareHeart className="size-4" />
          Give Feedback
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-105">
        <FormWrapper methods={form} onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Share your feedback</DialogTitle>
            <DialogDescription>
              Tell us what is working well or what we can improve in your workspace.
            </DialogDescription>
          </DialogHeader>
          {form.formState.errors.root?.message && (
            <p role="alert" className="text-destructive text-sm">
              {form.formState.errors.root.message}
            </p>
          )}
          <ControlledSelect
            name="rating"
            label="Overall experience"
            options={[1, 2, 3, 4, 5].map((rating) => ({
              value: String(rating),
              label: `${rating} ${rating === 1 ? "star" : "stars"}`,
            }))}
            returnPrimitiveValue
            disabled={mutation.isPending}
          />
          <ControlledSelect
            name="category"
            label="Category"
            options={[
              { value: "GENERAL", label: "General" },
              { value: "BUG", label: "Bug report" },
              { value: "FEATURE", label: "Feature request" },
              { value: "UI", label: "Interface & usability" },
            ]}
            returnPrimitiveValue
            disabled={mutation.isPending}
          />
          <ControlledTextarea
            name="comment"
            label="Your feedback"
            rows={5}
            disabled={mutation.isPending}
            required
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton pending={mutation.isPending}>Submit feedback</SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
