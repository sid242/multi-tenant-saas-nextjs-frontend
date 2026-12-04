import { StaffEnrollmentForm } from "@/features/platform";

export const metadata = {
  title: "Enroll platform authenticator",
  robots: { index: false, follow: false },
};

/** Renders the staff enrollment page component. */
export default function StaffEnrollmentPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <StaffEnrollmentForm />
    </main>
  );
}
