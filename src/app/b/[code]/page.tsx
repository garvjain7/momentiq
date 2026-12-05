import { SharedExperience } from "@/components/shared-experience";

export default async function SharedExperiencePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <SharedExperience code={code} />;
}
