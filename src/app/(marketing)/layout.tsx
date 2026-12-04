import { MarketingHeader } from "@/components/organisms/marketing-header";

/** Renders the marketing layout component. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MarketingHeader />
      <main id="main">{children}</main>
    </>
  );
}
