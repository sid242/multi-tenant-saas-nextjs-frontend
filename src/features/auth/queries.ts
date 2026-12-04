"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  acceptWorkspaceInvite,
  changePassword,
  disableTwoFactor,
  enableTwoFactor,
  getLoginHistory,
  getTwoFactorStatus,
  getUserSessions,
  previewWorkspaceInvite,
  regenerateRecoveryCodes,
  requestEmailVerification,
  requestMagicLink,
  revokeOtherSessions,
  revokeSession,
  setupTwoFactor,
  stopImpersonation,
  verifyEmail,
  verifyMagicLink,
  verifyTwoFactorChallenge,
  type AcceptWorkspaceInviteValues,
} from "./api";
import { authKeys } from "./keys";
import type {
  ChangePasswordValues,
  RegenerateRecoveryCodesValues,
  RequestEmailVerificationValues,
  RequestMagicLinkValues,
  TwoFactorChallengeValues,
  TwoFactorCodeValues,
  TwoFactorDisableValues,
  TwoFactorStatus,
  UserSession,
  VerifyMagicLinkValues,
} from "./schemas";

/** Handles two factor status query options. */
export const twoFactorStatusQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.twoFactorStatus(),
    queryFn: ({ signal }) => getTwoFactorStatus(signal),
    staleTime: 60 * 1000,
  });

/** React hook for two factor status. */
export function useTwoFactorStatus() {
  return useQuery(twoFactorStatusQueryOptions());
}

/** React hook for setup two factor. */
export function useSetupTwoFactor() {
  return useMutation({
    mutationFn: () => setupTwoFactor(),
  });
}

/** React hook for enable two factor. */
export function useEnableTwoFactor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: TwoFactorCodeValues) => enableTwoFactor(values),
    onSuccess: () => {
      queryClient.setQueryData<TwoFactorStatus>(authKeys.twoFactorStatus(), {
        enabled: true,
        enabledAt: new Date().toISOString(),
      });
    },
  });
}

/** React hook for disable two factor. */
export function useDisableTwoFactor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: TwoFactorDisableValues) => disableTwoFactor(values),
    onSuccess: () => {
      queryClient.setQueryData<TwoFactorStatus>(authKeys.twoFactorStatus(), {
        enabled: false,
        enabledAt: null,
      });
    },
  });
}

/** React hook for verify two factor challenge. */
export function useVerifyTwoFactorChallenge() {
  return useMutation({
    mutationFn: (values: TwoFactorChallengeValues) => verifyTwoFactorChallenge(values),
    meta: { silent: true },
  });
}

/** Handles sessions query options. */
export const sessionsQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.sessions(),
    queryFn: ({ signal }) => getUserSessions(signal),
    staleTime: 60 * 1000,
  });

/** React hook for user sessions. */
export function useUserSessions() {
  return useQuery(sessionsQueryOptions());
}

/** React hook for revoke session. */
export function useRevokeSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => revokeSession(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<UserSession[]>(authKeys.sessions(), (old = []) =>
        old.filter((s) => s.id !== id),
      );
    },
  });
}

/** React hook for revoke other sessions. */
export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (currentSessionId?: string) => revokeOtherSessions(currentSessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.sessions() });
    },
  });
}

/** React hook for regenerate recovery codes. */
export function useRegenerateRecoveryCodes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: RegenerateRecoveryCodesValues) => regenerateRecoveryCodes(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.twoFactorStatus() });
    },
  });
}

/**
 * Handles login history query options.
 * @param page - Input parameter.
 * @param limit - Input parameter.
 */
export const loginHistoryQueryOptions = (page = 1, limit = 10) =>
  queryOptions({
    queryKey: authKeys.loginHistory(page, limit),
    queryFn: ({ signal }) => getLoginHistory(page, limit, signal),
    staleTime: 30 * 1000,
  });

/**
 * React hook for login history.
 * @param page - Input parameter.
 * @param limit - Input parameter.
 */
export function useLoginHistory(page = 1, limit = 10) {
  return useQuery(loginHistoryQueryOptions(page, limit));
}

/** React hook for stop impersonation. */
export function useStopImpersonation() {
  return useMutation({
    mutationFn: () => stopImpersonation(),
    onSuccess: () => {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Full page navigation needed to clear application state
      window.location.assign("/dashboard");
    },
  });
}

/** React hook for change password. */
export function useChangePassword() {
  return useMutation({
    mutationFn: (values: ChangePasswordValues) => changePassword(values),
  });
}

/** React hook for verify email. */
export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => verifyEmail(token),
  });
}

/** React hook for request email verification. */
export function useRequestEmailVerification() {
  return useMutation({
    mutationFn: (values?: RequestEmailVerificationValues) => requestEmailVerification(values),
  });
}

/** React hook for request magic link. */
export function useRequestMagicLink() {
  return useMutation({
    mutationFn: (values: RequestMagicLinkValues) => requestMagicLink(values),
  });
}

/** React hook for verify magic link. */
export function useVerifyMagicLink() {
  return useMutation({
    mutationFn: (values: VerifyMagicLinkValues) => verifyMagicLink(values),
  });
}

/**
 * React hook for preview workspace invite.
 * @param token - Input parameter.
 */
export function usePreviewWorkspaceInvite(token: string) {
  return useQuery({
    queryKey: ["auth", "invitation-preview", token],
    queryFn: () => previewWorkspaceInvite(token),
    enabled: Boolean(token),
    retry: false,
  });
}

/** React hook for accept workspace invite. */
export function useAcceptWorkspaceInvite() {
  return useMutation({
    mutationFn: (values: AcceptWorkspaceInviteValues) => acceptWorkspaceInvite(values),
  });
}
