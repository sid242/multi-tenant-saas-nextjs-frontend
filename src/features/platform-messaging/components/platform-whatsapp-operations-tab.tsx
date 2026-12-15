"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { TablePagination } from "@/components/molecules/table-pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { listCrossTenantWhatsAppOperations, listCrossTenantWhatsAppUsage } from "../whatsapp.api";

const searchSchema = z.object({ search: z.string() });

const titles = {
  conversations: "Workspace inboxes",
  campaigns: "Workspace campaigns",
  contacts: "Workspace contacts",
  usage: "Workspace usage & billing",
} as const;

export function PlatformWhatsAppOperationsTab({ resource }: { resource: keyof typeof titles }) {
  const methods = useForm({ resolver: zodResolver(searchSchema), defaultValues: { search: "" } });
  const [filters, setFilters] = useState({ page: 1, pageSize: 20, search: "" });
  const query = useQuery({
    queryKey: ["platform", "whatsapp", "tenants", resource, filters],
    queryFn: async ({ signal }) => {
      const params = {
        page: filters.page,
        limit: filters.pageSize,
        search: filters.search || undefined,
      };
      if (resource === "usage") {
        const data = await listCrossTenantWhatsAppUsage(params, signal);
        return {
          total: data.total,
          rows:
            data.usage?.map((item) => ({
              id: item.id,
              workspace: item.tenantName ?? item.tenantSlug ?? item.tenantId,
              label: item.templateCategory,
              detail: `${item.actualCost ?? item.estimatedCost} ${item.currency ?? ""}`,
            })) ?? [],
        };
      }
      const data = await listCrossTenantWhatsAppOperations(resource, params, signal);
      return {
        total: data.total,
        rows:
          data.items?.map((item) => ({
            id: item.id,
            workspace: item.tenantName ?? item.tenantSlug ?? item.tenantId,
            label: item.name ?? item.displayName ?? item.phoneNumber ?? "Conversation",
            detail:
              resource === "conversations"
                ? `${item.status} · ${item.unreadCount ?? 0} unread`
                : resource === "campaigns"
                  ? `${item.status} · ${item.deliveredCount ?? 0}/${item.totalRecipients ?? 0} delivered · ${item.failedCount ?? 0} failed`
                  : (item.phoneNumber ?? ""),
          })) ?? [],
      };
    },
  });

  return (
    <FormWrapper methods={methods} onSubmit={() => undefined}>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{titles[resource]}</CardTitle>
          <CardDescription>
            Read-only oversight across workspaces. Workspace messaging operations remain in each
            tenant’s WhatsApp hub.
          </CardDescription>
        </CardHeader>
        <CardContent className="min-w-0 space-y-4">
          <ControlledInput
            label="Search workspaces"
            name="search"
            control={methods.control}
            handleChange={(event) =>
              setFilters((state) => ({ ...state, page: 1, search: event?.target?.value ?? "" }))
            }
          />
          {query.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : query.isError ? (
            <div role="alert" className="space-y-2">
              <p>Unable to load workspace WhatsApp activity.</p>
              <Button variant="outline" onClick={() => void query.refetch()}>
                Try again
              </Button>
            </div>
          ) : query.data.rows.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              No workspace records found.
            </p>
          ) : (
            <>
              <div className="w-full overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Workspace</TableHead>
                      <TableHead>{resource === "usage" ? "Category" : "Record"}</TableHead>
                      <TableHead>{resource === "usage" ? "Cost" : "Details"}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.workspace}</TableCell>
                        <TableCell>{row.label}</TableCell>
                        <TableCell>{row.detail}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <TablePagination
                currentPage={filters.page}
                totalPages={Math.max(1, Math.ceil(query.data.total / filters.pageSize))}
                totalItems={query.data.total}
                pageSize={filters.pageSize}
                onPageChange={(page) => setFilters((state) => ({ ...state, page }))}
              />
            </>
          )}
        </CardContent>
      </Card>
    </FormWrapper>
  );
}
