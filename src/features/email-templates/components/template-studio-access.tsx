"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useActiveTenant } from "@/features/tenants";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import type { EmailTemplate } from "../types";
import { TemplateStudio } from "./template-studio";

/** Renders the template studio access component. */
export function TemplateStudioAccess({ initialTemplate }: { initialTemplate?: EmailTemplate }) {
  const { activeTenantId } = useActiveTenant();
  const action = initialTemplate?.id ? "update" : "create";
  const policyAllows = useCan("email-templates", action, activeTenantId);
  const permissionAllows = usePermission(TENANT_PERMISSIONS.EMAIL_TEMPLATES_WRITE, activeTenantId);
  if (
    !policyAllows ||
    !permissionAllows ||
    (initialTemplate && initialTemplate?.canUpdate !== true)
  ) {
    return (
      <p role="status">Access Restricted: you do not have permission to {action} this template.</p>
    );
  }
  return <TemplateStudio initialTemplate={initialTemplate} />;
}
