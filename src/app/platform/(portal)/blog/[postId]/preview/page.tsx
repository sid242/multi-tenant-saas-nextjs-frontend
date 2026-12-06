import type { Metadata } from "next";

import { BlogPreview } from "@/features/blog-admin";

export const metadata: Metadata = {
  title: "Article preview",
  robots: { index: false, follow: false },
};
export default async function Page({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  return <BlogPreview id={postId} />;
}
