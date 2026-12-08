"use client";

import { LaptopIcon, LogOutIcon, ShieldOffIcon, SmartphoneIcon } from "lucide-react";
import { toast } from "sonner";

import { ErrorState } from "@/components/molecules/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";

import { useRevokeOtherSessions, useRevokeSession, useUserSessions } from "../queries";

/** Renders the active sessions card component. */
export function ActiveSessionsCard() {
  const { data: sessions = [], isLoading, isError, error, refetch } = useUserSessions();
  const revokeSessionMutation = useRevokeSession();
  const revokeOthersMutation = useRevokeOtherSessions();

  const handleRevoke = async (id: string) => {
    try {
      const res = (await revokeSessionMutation.mutateAsync(id)) as { message?: string } | undefined;
      toast.success(res?.message ?? "Device session revoked successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRevokeOthers = async () => {
    try {
      const current = sessions.find((s) => s.isCurrent);
      const res = (await revokeOthersMutation.mutateAsync(current?.id)) as
        { message?: string } | undefined;
      toast.success(res?.message ?? "Other device sessions revoked successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const hasOtherSessions = sessions.some((s) => !s.isCurrent);

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Active Device Sessions</CardTitle>
            <CardDescription className="text-xs">
              Devices and browsers that are currently authenticated to your account.
            </CardDescription>
          </div>
          {hasOtherSessions && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevokeOthers}
              disabled={revokeOthersMutation.isPending}
              className="text-destructive hover:bg-destructive/10 border-destructive/30 h-8 gap-1.5 text-xs"
            >
              <ShieldOffIcon className="size-3.5" /> Sign out other devices
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <Skeleton className="m-6 h-24" />
        ) : isError ? (
          <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
        ) : sessions.length === 0 ? (
          <div className="text-muted-foreground p-6 text-center text-xs">
            No other active sessions found.
          </div>
        ) : (
          <div className="divide-border/50 divide-y">
            {sessions.map((session) => {
              const isMobile =
                session.userAgent?.toLowerCase().includes("mobile") ||
                session.userAgent?.toLowerCase().includes("android") ||
                session.userAgent?.toLowerCase().includes("iphone");

              const location = [session.city, session.country].filter(Boolean).join(", ");

              return (
                <div
                  key={session.id}
                  className="hover:bg-accent/30 flex flex-col gap-2 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-lg">
                      {isMobile ? (
                        <SmartphoneIcon className="size-4" />
                      ) : (
                        <LaptopIcon className="size-4" />
                      )}
                    </div>
                    <div className="grid leading-tight">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground text-xs font-semibold">
                          {session.deviceName || session.userAgent || "Web Browser"}
                        </span>
                        {session.isCurrent && (
                          <Badge
                            variant="outline"
                            className="border-success/20 bg-success/10 text-success text-xs"
                          >
                            Current Device
                          </Badge>
                        )}
                      </div>
                      <span className="text-muted-foreground text-xs">
                        IP: <span className="font-mono">{session.ipAddress ?? "Unknown"}</span>
                        {location ? ` • ${location}` : ""} • Last active{" "}
                        {formatDate(session.lastActiveAt)}
                      </span>
                    </div>
                  </div>

                  {!session.isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevoke(session.id)}
                      disabled={revokeSessionMutation.isPending}
                      className="text-muted-foreground hover:text-destructive h-8 gap-1.5 text-xs"
                    >
                      <LogOutIcon className="size-3.5" /> Revoke
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
