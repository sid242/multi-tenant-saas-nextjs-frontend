"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon, ShieldCheckIcon } from "lucide-react";

import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateOnly } from "@/lib/format";

import { useUpdateConsentMutation, whatsAppContactsQueryOptions } from "../queries";

/** Renders the WhatsApp contacts tab component. */
export function WhatsAppContactsTab() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: contacts = [], isLoading } = useQuery(whatsAppContactsQueryOptions(searchTerm));
  const consentMutation = useUpdateConsentMutation();

  const handleToggleConsent = (contactId: string, currentStatus: "OPTED_IN" | "OPTED_OUT") => {
    consentMutation.mutate({
      contactId,
      data: {
        purpose: "MARKETING",
        status: currentStatus === "OPTED_IN" ? "OPTED_OUT" : "OPTED_IN",
      },
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>WhatsApp Contacts &amp; Consent Registry</CardTitle>
          <CardDescription>
            Manage customer phone numbers, opt-in/opt-out status, and marketing compliance under
            Meta policies.
          </CardDescription>
        </div>
        <div className="relative w-full sm:w-64">
          <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
          <Input
            placeholder="Search phone or name..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-muted-foreground p-8 text-center text-sm">Loading contacts...</div>
        ) : contacts.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">
            No contacts found in registry. Contacts are automatically captured upon receiving
            messages or sending campaigns.
          </div>
        ) : (
          <DataTable
            label="whatsapp contacts tab"
            rows={contacts ?? []}
            getRowId={(contact) => contact.id}
            loading={false}
            emptyState={null}
            columns={[
              {
                id: "column-0",
                heading: <>Phone Number (E.164)</>,
                className: "font-mono text-sm font-medium",
                cell: (contact) => {
                  return <>{contact.phoneNumber}</>;
                },
              },
              {
                id: "column-1",
                heading: <>Display Name</>,
                cell: (contact) => {
                  return <>{contact.displayName || "—"}</>;
                },
              },
              {
                id: "column-2",
                heading: <>WhatsApp ID (waId)</>,
                className: "text-muted-foreground font-mono text-xs",
                cell: (contact) => {
                  return <>{contact.waId || "—"}</>;
                },
              },
              {
                id: "column-3",
                heading: <>Marketing Consent</>,
                cell: () => {
                  return (
                    <>
                      <Badge
                        variant="outline"
                        className="border-success/20 bg-success/10 text-success"
                      >
                        <ShieldCheckIcon className="text-success mr-1 h-3.5 w-3.5" />
                        Opted In
                      </Badge>
                    </>
                  );
                },
              },
              {
                id: "column-4",
                heading: <>First Registered</>,
                className: "text-muted-foreground text-xs",
                cell: (contact) => {
                  return <>{formatDateOnly(contact.createdAt)}</>;
                },
              },
              {
                id: "column-5",
                heading: <>Action</>,
                className: "text-right",
                cell: (contact) => {
                  return (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleConsent(contact.id, "OPTED_IN")}
                        disabled={consentMutation.isPending}
                        className="h-8 text-xs"
                      >
                        Toggle Opt-out
                      </Button>
                    </>
                  );
                },
              },
            ]}
          />
        )}
      </CardContent>
    </Card>
  );
}
