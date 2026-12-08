import { WhatsAppTemplateFormPage } from "@/features/whatsapp";

export default async function EditWhatsAppTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <WhatsAppTemplateFormPage templateId={id} />;
}
