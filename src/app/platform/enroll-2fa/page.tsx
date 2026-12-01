import { StaffEnrollmentForm } from "@/features/platform";

export const metadata = {
  title: "Enroll platform authenticator",
  robots: { index: false, follow: false },
};

export default function StaffEnrollmentPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <StaffEnrollmentForm />
    </main>
  );
}
