import { StaffPasswordResetForm } from "@/features/platform";

export const metadata = {
  title: "Reset platform password",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

/** Renders the platform password reset page component. */
export default function PlatformPasswordResetPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <StaffPasswordResetForm />
    </main>
  );
}
