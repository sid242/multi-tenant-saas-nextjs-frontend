"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";

import { PageHeader } from "@/components/molecules/page-header";
import { Button } from "@/components/ui/button";
import { FeedbackWidget, SupportTicketsCard } from "@/features/support";
import { TENANT_PERMISSIONS, TenantPermissionGate, useActiveTenant } from "@/features/tenants";

/** Renders the support page component. */
export default function SupportPage() {
  const { activeTenant } = useActiveTenant();

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.SUPPORT_READ}>
      <div className="grid gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Help & Support Desk"
            description={`Technical assistance, incident ticketing, and customer operations for ${activeTenant?.name ?? "your organization"}.`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
              <Link href="/faq">
                <BookOpen className="size-3.5" />
                Documentation &amp; FAQs
              </Link>
            </Button>
            <FeedbackWidget />
          </div>
        </div>

        <SupportTicketsCard />
      </div>
    </TenantPermissionGate>
  );
}
