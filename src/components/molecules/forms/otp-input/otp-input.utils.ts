import { OTP_LENGTH, OTP_NON_DIGITS } from "./otp-input.constants";

export function normalizeOtp(value: string): string {
  return value.replace(OTP_NON_DIGITS, "").slice(0, OTP_LENGTH);
}
