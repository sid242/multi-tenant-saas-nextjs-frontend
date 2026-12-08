/** A local guidance score; never replaces the server's password policy. */
export function passwordGuidanceScore(value: string): number {
  if (!value) return 0;
  return (
    Number(value.length >= 8) +
    Number(value.length >= 12) +
    Number(/[a-z]/.test(value) && /[A-Z]/.test(value)) +
    Number(/\d/.test(value) && /[^a-z\d]/i.test(value))
  );
}
