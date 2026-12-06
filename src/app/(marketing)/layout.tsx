import type { Metadata } from "next";

import { MarketingHeader } from "@/components/organisms/marketing-header";
import { MarketingFooter } from "@/features/marketing";
import { getEnv } from "@/lib/server/env";

export function generateMetadata(): Metadata {
  const env = getEnv();
  return { metadataBase: new URL(`${env.NEXT_PUBLIC_APP_PROTOCOL}://${env.PLATFORM_HOST}`) };
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MarketingHeader />
      <main id="main">{children}</main>
      <MarketingFooter />
    </>
  );
}
