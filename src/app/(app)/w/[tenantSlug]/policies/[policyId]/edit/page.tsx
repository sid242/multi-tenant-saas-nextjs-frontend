"use client";

import { useParams } from "next/navigation";

import { PolicyFormPage } from "@/features/policies";

/** Renders the edit policy route component. */
export default function EditPolicyRoute() {
  const params = useParams<{ policyId: string }>();
  return <PolicyFormPage policyId={params?.policyId} />;
}
