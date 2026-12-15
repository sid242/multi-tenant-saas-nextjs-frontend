"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3Icon,
  InboxIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  MessageCircle,
  MessageSquareIcon,
  PhoneCallIcon,
  Plus,
  Send,
  Settings2Icon,
  Trash2,
  Unplug,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/molecules/empty-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate } from "@/features/platform";
import {
  addPlatformWhatsAppPhoneNumber,
  connectPlatformWhatsAppAccount,
  createPlatformWhatsAppTemplate,
  deletePlatformWhatsAppTemplate,
  disconnectPlatformWhatsAppAccount,
  getPlatformWhatsAppAccount,
  listPlatformWhatsAppMessages,
  listPlatformWhatsAppPhoneNumbers,
  listPlatformWhatsAppTemplates,
  PlatformWhatsAppOperationsTab,
  sendPlatformWhatsAppMessage,
} from "@/features/platform-messaging";
import { getErrorMessage } from "@/lib/api/errors";
import { usePersistedTab } from "@/lib/hooks";

const PLATFORM_WA_TABS = [
  "overview",
  "account",
  "phone-numbers",
  "templates",
  "conversations",
  "messages",
  "campaigns",
  "contacts",
  "usage",
] as const;

const NAV_GROUPS = [
  {
    label: "Platform Assets",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboardIcon },
      { id: "account", label: "Account", icon: Settings2Icon },
      { id: "phone-numbers", label: "Phone Numbers", icon: PhoneCallIcon },
      { id: "templates", label: "Templates", icon: MessageSquareIcon },
      { id: "conversations", label: "Inbox", icon: InboxIcon },
      { id: "messages", label: "Compose & Logs", icon: Send },
      { id: "campaigns", label: "Campaigns", icon: MegaphoneIcon },
      { id: "contacts", label: "Contacts", icon: UsersIcon },
      { id: "usage", label: "Usage & Billing", icon: BarChart3Icon },
    ],
  },
] as const;

export default function PlatformWhatsAppPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_READ}>
      <PlatformWhatsAppContent />
    </PlatformPermissionGate>
  );
}

function PlatformWhatsAppContent() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "overview",
    allowedTabs: PLATFORM_WA_TABS,
    storageKey: "platform_whatsapp_active_tab",
  });

  // Connect WABA dialog
  const [connectOpen, setConnectOpen] = useState(false);
  const [wabaId, setWabaId] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [metaPhoneNumberId, setMetaPhoneNumberId] = useState("");
  const [displayPhoneNumber, setDisplayPhoneNumber] = useState("");

  // Add phone dialog
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [newPhoneMetaId, setNewPhoneMetaId] = useState("");
  const [newPhoneDisplay, setNewPhoneDisplay] = useState("");
  const [newPhoneVerifiedName, setNewPhoneVerifiedName] = useState("");

  // Create template dialog
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState<"AUTHENTICATION" | "UTILITY" | "MARKETING">(
    "UTILITY",
  );
  const [tplLanguage, setTplLanguage] = useState("en");
  const [tplBodyText, setTplBodyText] = useState("");

  // Send message form
  const [toPhone, setToPhone] = useState("");
  const [textBody, setTextBody] = useState("");

  const accountQuery = useQuery({
    queryKey: ["platform", "whatsapp", "account"],
    queryFn: ({ signal }) => getPlatformWhatsAppAccount(signal),
  });
  const numbersQuery = useQuery({
    queryKey: ["platform", "whatsapp", "numbers"],
    queryFn: ({ signal }) => listPlatformWhatsAppPhoneNumbers(signal),
  });
  const templatesQuery = useQuery({
    queryKey: ["platform", "whatsapp", "templates"],
    queryFn: ({ signal }) => listPlatformWhatsAppTemplates({ limit: 50 }, signal),
  });
  const messagesQuery = useQuery({
    queryKey: ["platform", "whatsapp", "messages"],
    queryFn: ({ signal }) => listPlatformWhatsAppMessages({ limit: 50 }, signal),
  });

  const connectMutation = useMutation({
    mutationFn: () =>
      connectPlatformWhatsAppAccount({
        wabaId,
        businessId: businessId || undefined,
        displayName,
        accessToken,
        metaPhoneNumberId: metaPhoneNumberId || undefined,
        displayPhoneNumber: displayPhoneNumber || undefined,
      }),
    onSuccess: () => {
      toast.success("Platform WhatsApp Business account connected");
      setConnectOpen(false);
      void qc.invalidateQueries({ queryKey: ["platform", "whatsapp"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectPlatformWhatsAppAccount,
    onSuccess: () => {
      toast.success("Platform WhatsApp account disconnected");
      void qc.invalidateQueries({ queryKey: ["platform", "whatsapp"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const addPhoneMutation = useMutation({
    mutationFn: () =>
      addPlatformWhatsAppPhoneNumber({
        metaPhoneNumberId: newPhoneMetaId,
        displayPhoneNumber: newPhoneDisplay,
        verifiedName: newPhoneVerifiedName || undefined,
      }),
    onSuccess: () => {
      toast.success("Phone number added");
      setPhoneOpen(false);
      setNewPhoneMetaId("");
      setNewPhoneDisplay("");
      setNewPhoneVerifiedName("");
      void qc.invalidateQueries({ queryKey: ["platform", "whatsapp", "numbers"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createTplMutation = useMutation({
    mutationFn: () =>
      createPlatformWhatsAppTemplate({
        name: tplName,
        category: tplCategory,
        language: tplLanguage,
        components: tplBodyText ? [{ type: "BODY", text: tplBodyText }] : [],
        status: "DRAFT",
      }),
    onSuccess: () => {
      toast.success("WhatsApp template created");
      setTplOpen(false);
      setTplName("");
      setTplBodyText("");
      void qc.invalidateQueries({ queryKey: ["platform", "whatsapp", "templates"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const sendMsgMutation = useMutation({
    mutationFn: () => sendPlatformWhatsAppMessage({ toPhone, textBody }),
    onSuccess: () => {
      toast.success("WhatsApp message sent");
      setToPhone("");
      setTextBody("");
      void qc.invalidateQueries({ queryKey: ["platform", "whatsapp", "messages"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const account = accountQuery.data;
  const numbers = numbersQuery.data ?? [];

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_READ}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-balance">
              WhatsApp Business Settings
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage your platform WhatsApp Business account, phone numbers, templates, and
              messages. Review workspace inboxes, campaigns, contacts, and usage from the oversight
              tabs.
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-6">
          <TabsList
            aria-label="WhatsApp Business navigation"
            className="bg-muted/60 w-full gap-1 rounded-2xl p-2"
          >
            {NAV_GROUPS.flatMap((group) =>
              group.items.map(({ id, label, icon: Icon }) => (
                <TabsTrigger
                  key={id}
                  value={id}
                  className="data-[state=active]:bg-background gap-1.5 rounded-xl px-3 py-2 text-sm font-medium data-[state=active]:shadow-xs"
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{label}</span>
                </TabsTrigger>
              )),
            )}
          </TabsList>

          <div className="min-w-0 flex-1 space-y-6">
            {(["conversations", "campaigns", "contacts", "usage"] as const).map((resource) => (
              <TabsContent key={resource} value={resource} className="mt-0 min-w-0">
                <PlatformWhatsAppOperationsTab resource={resource} />
              </TabsContent>
            ))}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Platform WABA</CardDescription>
                    <CardTitle className="text-lg">
                      {accountQuery.isLoading ? (
                        <Skeleton className="h-6 w-28" />
                      ) : (
                        <StatusBadge
                          tone={account?.connectionStatus === "CONNECTED" ? "success" : "warning"}
                          label={account?.connectionStatus ?? "NOT_CONNECTED"}
                        />
                      )}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Platform Numbers</CardDescription>
                    <CardTitle className="text-2xl">
                      {numbersQuery.isLoading ? <Skeleton className="h-7 w-12" /> : numbers.length}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Platform Templates</CardDescription>
                    <CardTitle className="text-2xl">
                      {templatesQuery.isLoading ? (
                        <Skeleton className="h-7 w-12" />
                      ) : (
                        (templatesQuery.data?.total ?? 0)
                      )}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Quick Actions</CardTitle>
                  <CardDescription>Jump directly to platform WhatsApp setup</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button onClick={() => setActiveTab("account")} variant="outline">
                    Manage Platform WABA
                  </Button>
                  <Button onClick={() => setActiveTab("templates")} variant="outline">
                    Manage Templates
                  </Button>
                  <Button onClick={() => setActiveTab("messages")} variant="outline">
                    Send Message
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="account" className="mt-0">
              {accountQuery.isLoading ? (
                <Skeleton className="h-44 w-full rounded-xl" />
              ) : (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">WhatsApp Business Account</CardTitle>
                      <CardDescription>
                        Connect your Meta WhatsApp Business Account (WABA) for platform-wide
                        messaging.
                      </CardDescription>
                    </div>
                    <StatusBadge
                      tone={account?.connectionStatus === "CONNECTED" ? "success" : "warning"}
                      label={account?.connectionStatus ?? "NOT_CONNECTED"}
                    />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {account ? (
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="space-y-1 text-sm">
                          <p className="font-semibold">{account.displayName}</p>
                          <p className="text-muted-foreground">
                            WABA ID: <code>{account.wabaId}</code>
                            {account.businessId ? ` · Business ID: ${account.businessId}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <PlatformPermissionGate
                            permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                            hideInsteadOfBanner
                          >
                            <Button variant="outline" onClick={() => setConnectOpen(true)}>
                              Update Connection
                            </Button>
                          </PlatformPermissionGate>
                          {account.connectionStatus === "CONNECTED" && (
                            <PlatformPermissionGate
                              permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                              hideInsteadOfBanner
                            >
                              <Button
                                variant="destructive"
                                disabled={disconnectMutation.isPending}
                                onClick={() => disconnectMutation.mutate()}
                              >
                                <Unplug className="mr-1.5 size-4" /> Disconnect
                              </Button>
                            </PlatformPermissionGate>
                          )}
                        </div>
                      </div>
                    ) : (
                      <EmptyState
                        icon={<MessageCircle className="size-8" />}
                        title="No WhatsApp Business Account connected"
                        description="Connect your Meta Business assets to get started."
                        action={
                          <PlatformPermissionGate
                            permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                            hideInsteadOfBanner
                          >
                            <Button onClick={() => setConnectOpen(true)} className="gap-2">
                              <Plus className="size-4" /> Connect WABA
                            </Button>
                          </PlatformPermissionGate>
                        }
                      />
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="phone-numbers" className="mt-0">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Platform Phone Numbers</CardTitle>
                    <CardDescription>
                      Registered sender phone numbers for platform WABA
                    </CardDescription>
                  </div>
                  {account ? (
                    <PlatformPermissionGate
                      permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                      hideInsteadOfBanner
                    >
                      <Button size="sm" onClick={() => setPhoneOpen(true)} className="gap-1.5">
                        <Plus className="size-4" /> Add Number
                      </Button>
                    </PlatformPermissionGate>
                  ) : null}
                </CardHeader>
                <CardContent>
                  {numbersQuery.isLoading ? (
                    <Skeleton className="h-24 w-full rounded-xl" />
                  ) : numbers.length === 0 ? (
                    <EmptyState
                      icon={<PhoneCallIcon className="size-8" />}
                      title="No phone numbers configured"
                      description="Connect a WABA and add a Meta phone number."
                    />
                  ) : (
                    <div className="space-y-2">
                      {numbers.map((num) => (
                        <div
                          key={num.id}
                          className="flex items-center justify-between rounded-lg border p-3"
                        >
                          <div>
                            <p className="font-medium">{num.displayPhoneNumber}</p>
                            <p className="text-muted-foreground text-xs">
                              {num.verifiedName ?? "Unverified"} · ID: {num.metaPhoneNumberId}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {num.isDefault ? <Badge>Default</Badge> : null}
                            <StatusBadge tone="success" label={num.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="templates" className="mt-0">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Platform WhatsApp Templates</CardTitle>
                    <CardDescription>Reusable message templates for platform WABA</CardDescription>
                  </div>
                  <PlatformPermissionGate
                    permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                    hideInsteadOfBanner
                  >
                    <Button size="sm" onClick={() => setTplOpen(true)} className="gap-1.5">
                      <Plus className="size-4" /> New Template
                    </Button>
                  </PlatformPermissionGate>
                </CardHeader>
                <CardContent>
                  {templatesQuery.isLoading ? (
                    <Skeleton className="h-24 w-full rounded-xl" />
                  ) : (templatesQuery.data?.templates ?? []).length === 0 ? (
                    <EmptyState
                      icon={<MessageSquareIcon className="size-8" />}
                      title="No platform templates yet"
                      description="Create a WhatsApp template to send structured messages."
                    />
                  ) : (
                    <div className="space-y-2">
                      {(templatesQuery.data?.templates ?? []).map((tpl) => (
                        <div
                          key={tpl.id}
                          className="flex items-center justify-between rounded-lg border p-3"
                        >
                          <div>
                            <p className="font-medium">{tpl.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {tpl.category} · {tpl.language}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusBadge
                              tone={tpl.status === "APPROVED" ? "success" : "warning"}
                              label={tpl.status}
                            />
                            <PlatformPermissionGate
                              permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                              hideInsteadOfBanner
                            >
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() =>
                                  void deletePlatformWhatsAppTemplate(tpl.id).then(() => {
                                    toast.success("Template deleted");
                                    void qc.invalidateQueries({
                                      queryKey: ["platform", "whatsapp", "templates"],
                                    });
                                  })
                                }
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </PlatformPermissionGate>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="messages" className="mt-0">
              <div className="grid gap-6 lg:grid-cols-2">
                <PlatformPermissionGate
                  permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
                  hideInsteadOfBanner
                >
                  {" "}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Compose Message</CardTitle>
                      <CardDescription>Send a quick text message via platform WABA</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid gap-1.5">
                        <Label>Recipient Phone (E.164)</Label>
                        <Input
                          value={toPhone}
                          onChange={(e) => setToPhone(e.target.value)}
                          placeholder="+919876543210"
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Message Text</Label>
                        <Textarea
                          rows={4}
                          value={textBody}
                          onChange={(e) => setTextBody(e.target.value)}
                          placeholder="Hello from Platform Support…"
                        />
                      </div>
                      <Button
                        disabled={sendMsgMutation.isPending || !toPhone.trim() || !textBody.trim()}
                        onClick={() => sendMsgMutation.mutate()}
                        className="gap-2"
                      >
                        <Send className="size-4" />
                        {sendMsgMutation.isPending ? "Sending…" : "Send Message"}
                      </Button>
                    </CardContent>
                  </Card>
                </PlatformPermissionGate>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Message Logs</CardTitle>
                    <CardDescription>Recent outbound platform messages</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {messagesQuery.isLoading ? (
                      <Skeleton className="h-24 w-full rounded-xl" />
                    ) : (messagesQuery.data?.messages ?? []).length === 0 ? (
                      <p className="text-muted-foreground text-sm">No messages sent yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {(messagesQuery.data?.messages ?? []).map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between rounded-lg border p-2.5 text-sm"
                          >
                            <div className="min-w-0">
                              <p className="font-medium">{m.toPhone}</p>
                              <p className="text-muted-foreground truncate text-xs">
                                {m.bodyPreview ?? m.messageType}
                              </p>
                            </div>
                            <StatusBadge
                              tone={m.status === "SENT" ? "success" : "destructive"}
                              label={m.status ?? "QUEUED"}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.WHATSAPP_MANAGE}
          hideInsteadOfBanner
        >
          {" "}
          <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Connect Platform WhatsApp Business Account</DialogTitle>
                <DialogDescription>
                  Enter your Meta WABA credentials. Access tokens are encrypted at rest.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1.5">
                  <Label>Display Name</Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Platform Official WhatsApp"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>WABA ID</Label>
                    <Input
                      value={wabaId}
                      onChange={(e) => setWabaId(e.target.value)}
                      placeholder="123456789012345"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Business ID (optional)</Label>
                    <Input value={businessId} onChange={(e) => setBusinessId(e.target.value)} />
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label>Permanent Access Token</Label>
                  <Input
                    type="password"
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="EAAG..."
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Meta Phone Number ID (optional)</Label>
                    <Input
                      value={metaPhoneNumberId}
                      onChange={(e) => setMetaPhoneNumberId(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Display Phone Number (optional)</Label>
                    <Input
                      value={displayPhoneNumber}
                      onChange={(e) => setDisplayPhoneNumber(e.target.value)}
                      placeholder="+15550001234"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConnectOpen(false)}>
                  Cancel
                </Button>
                <Button
                  disabled={
                    connectMutation.isPending ||
                    !displayName.trim() ||
                    !wabaId.trim() ||
                    !accessToken.trim()
                  }
                  onClick={() => connectMutation.mutate()}
                >
                  {connectMutation.isPending ? "Connecting…" : "Connect Account"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={phoneOpen} onOpenChange={setPhoneOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Platform Phone Number</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1.5">
                  <Label>Meta Phone Number ID</Label>
                  <Input
                    value={newPhoneMetaId}
                    onChange={(e) => setNewPhoneMetaId(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Display Phone Number</Label>
                  <Input
                    value={newPhoneDisplay}
                    onChange={(e) => setNewPhoneDisplay(e.target.value)}
                    placeholder="+15550001234"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Verified Name (optional)</Label>
                  <Input
                    value={newPhoneVerifiedName}
                    onChange={(e) => setNewPhoneVerifiedName(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPhoneOpen(false)}>
                  Cancel
                </Button>
                <Button
                  disabled={
                    addPhoneMutation.isPending || !newPhoneMetaId.trim() || !newPhoneDisplay.trim()
                  }
                  onClick={() => addPhoneMutation.mutate()}
                >
                  {addPhoneMutation.isPending ? "Adding…" : "Add Number"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={tplOpen} onOpenChange={setTplOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Platform WhatsApp Template</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1.5">
                  <Label>Template Name (lowercase & underscores)</Label>
                  <Input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="platform_system_alert"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Category</Label>
                    <select
                      value={tplCategory}
                      onChange={(e) =>
                        setTplCategory(e.target.value as "AUTHENTICATION" | "UTILITY" | "MARKETING")
                      }
                      className="border-input bg-background h-10 rounded-md border px-3 text-sm"
                    >
                      <option value="UTILITY">UTILITY</option>
                      <option value="AUTHENTICATION">AUTHENTICATION</option>
                      <option value="MARKETING">MARKETING</option>
                    </select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Language</Label>
                    <Input value={tplLanguage} onChange={(e) => setTplLanguage(e.target.value)} />
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label>Body Text</Label>
                  <Textarea
                    rows={4}
                    value={tplBodyText}
                    onChange={(e) => setTplBodyText(e.target.value)}
                    placeholder="Hello {{1}}, your workspace update is ready."
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setTplOpen(false)}>
                  Cancel
                </Button>
                <Button
                  disabled={createTplMutation.isPending || !tplName.trim()}
                  onClick={() => createTplMutation.mutate()}
                >
                  {createTplMutation.isPending ? "Creating…" : "Create Template"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PlatformPermissionGate>
      </div>
    </PlatformPermissionGate>
  );
}
