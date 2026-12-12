import { unsubscribeBrowserPushOnLogout } from "@/features/notifications";
import { clearSessionPlanHint } from "@/features/plans/plan-hint";
import { authApi } from "@/lib/api/http";
import type { User } from "@/lib/api/types";
import type { UserMembershipSummary } from "@/lib/tenancy/after-login";

import type {
  ChangePasswordValues,
  ForgotPasswordValues,
  LoginValues,
  RegenerateRecoveryCodesData,
  RegenerateRecoveryCodesValues,
  RegisterValues,
  RequestEmailVerificationValues,
  RequestMagicLinkValues,
  ResetPasswordValues,
  TwoFactorChallengeValues,
  TwoFactorCodeValues,
  TwoFactorDisableValues,
  TwoFactorEnableData,
  TwoFactorSetupData,
  TwoFactorStatus,
  UserLoginEvent,
  UserSession,
  VerifyMagicLinkValues,
} from "./schemas";

export type LoginResult =
  | { user: User; memberships?: UserMembershipSummary[]; twoFactorRequired?: false }
  | {
      user?: never;
      memberships?: never;
      twoFactorRequired: true;
      challengeToken: string;
      method: "totp";
    };

// These hit our own Next.js BFF routes (/api/auth/*), which keep tokens in httpOnly cookies.
/**
 * Handles login.
 */
export const login = (values: LoginValues) => authApi.post<LoginResult>("/login", values);
/**
 * Registers the target value.
 */
export const register = (
  values: RegisterValues & {
    planKey?: string;
    billingInterval?: "monthly" | "yearly";
    couponCode?: string;
  },
) =>
  authApi.post<{ user: User; emailVerificationRequired?: boolean; message?: string }>(
    "/register",
    values,
  );

/** Handles logout. */
export const logout = async () => {
  clearSessionPlanHint();
  await unsubscribeBrowserPushOnLogout("tenant");
  return authApi.post("/logout");
};

// ─── Two-Factor Authentication (2FA) ────────────────────────────────────────────

/** Handles setup two factor. */
export const setupTwoFactor = () => authApi.post<TwoFactorSetupData>("/2fa/setup");

/**
 * Enables two factor.
 */
export const enableTwoFactor = (values: TwoFactorCodeValues) =>
  authApi.post<TwoFactorEnableData>("/2fa/enable", values);

/**
 * Disables two factor.
 */
export const disableTwoFactor = (values: TwoFactorDisableValues) =>
  authApi.post<{ message: string }>("/2fa/disable", values);

/**
 * Verifies two factor challenge.
 */
export const verifyTwoFactorChallenge = (values: TwoFactorChallengeValues) =>
  authApi.post<{ user: User; memberships?: UserMembershipSummary[] }>("/2fa/verify", values);

/**
 * Retrieves two factor status.
 */
export const getTwoFactorStatus = (signal?: AbortSignal) =>
  authApi.get<TwoFactorStatus>("/2fa/status", { signal });

/**
 * Requests magic link.
 */
export const requestMagicLink = (values: RequestMagicLinkValues) =>
  authApi.post<{ message: string; email?: string; token?: string; magicLinkUrl?: string }>(
    "/magic-link/request",
    values,
  );

/**
 * Verifies magic link.
 */
export const verifyMagicLink = (values: VerifyMagicLinkValues) =>
  authApi.post<LoginResult>("/magic-link/verify", values);

export interface InvitationPreview {
  email: string;
  firstName?: string;
  lastName?: string;
  tenantName: string;
  tenantSlug?: string;
  roleName: string;
  expiresAt: string;
  hasAccount: boolean;
}

export interface AcceptWorkspaceInviteValues {
  token: string;
  tenantId?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
}

/**
 * Handles preview workspace invite.
 */
export const previewWorkspaceInvite = (token: string) =>
  authApi.get<InvitationPreview>(`/invitation/preview?token=${encodeURIComponent(token)}`);

/**
 * Accepts workspace invite.
 */
export const acceptWorkspaceInvite = (values: AcceptWorkspaceInviteValues) =>
  authApi.post<{ user: User; activeTenantId?: string }>("/invitation/accept", values);

/**
 * Handles forgot password.
 */
export const forgotPassword = (values: ForgotPasswordValues) =>
  authApi.post<{ message: string }>("/forgot-password", values);

/**
 * Resets password.
 */
export const resetPassword = (values: ResetPasswordValues) =>
  authApi.post<{ message: string }>("/reset-password", {
    token: values.token,
    password: values.newPassword,
  });

/**
 * Handles change password.
 */
export const changePassword = (values: ChangePasswordValues) =>
  authApi.post<{ message: string }>("/change-password", values);

/**
 * Verifies email.
 */
export const verifyEmail = (token: string) =>
  authApi.post<{ message: string; user?: User }>("/verify-email", { token });

/**
 * Requests email verification.
 */
export const requestEmailVerification = (values?: RequestEmailVerificationValues) =>
  authApi.post<{ message: string }>("/verify-email/request", values ?? {});

/**
 * Retrieves user sessions.
 */
export const getUserSessions = async (signal?: AbortSignal): Promise<UserSession[]> => {
  try {
    const data = await authApi.get<UserSession[]>("/sessions", { signal });
    return data ?? [];
  } catch {
    return [];
  }
};

/**
 * Revokes session.
 */
export const revokeSession = (id: string) => authApi.delete(`/sessions/${id}`);

/**
 * Revokes other sessions.
 */
export const revokeOtherSessions = (currentSessionId?: string) =>
  authApi.post<{ count: number; message: string }>("/sessions/revoke-others", { currentSessionId });

/**
 * Handles regenerate recovery codes.
 */
export const regenerateRecoveryCodes = (values: RegenerateRecoveryCodesValues) =>
  authApi.post<RegenerateRecoveryCodesData>("/2fa/recovery-codes/regenerate", values);

/**
 * Retrieves login history.
 */
export const getLoginHistory = (page = 1, limit = 10, signal?: AbortSignal) =>
  authApi.get<{
    items: UserLoginEvent[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>(`/login-history?page=${page}&limit=${limit}`, { signal });

/**
 * Handles impersonate user.
 */
export const impersonateUser = (userId: string, reason: string) =>
  authApi.post<{ ok: boolean }>("/impersonate", { targetUserId: userId, reason });

/** Stops impersonation. */
export const stopImpersonation = () => authApi.post<{ ok: boolean }>("/stop-impersonate");
