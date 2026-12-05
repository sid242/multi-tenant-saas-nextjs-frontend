import { BlogFormPage } from "@/features/blog-admin";

export default async function Page({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  return <BlogFormPage postId={postId} />;
}
