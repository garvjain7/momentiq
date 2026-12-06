import { SharedExperience } from "@/components/shared-experience";
import { getExperienceTitle, getPublicExperience } from "@/lib/experiences/public";
import type { Metadata } from "next";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const { experience } = await getPublicExperience(code);
  const title = getExperienceTitle(experience);
  return {
    title,
    description: "A birthday experience made personal with Momentiq. Open the story, share a memory, and celebrate together.",
    openGraph: { title, description: "A birthday experience made personal with Momentiq.", type: "website" },
    twitter: { card: "summary_large_image", title, description: "A birthday experience made personal with Momentiq." },
  };
}

export default async function SharedExperiencePage({ params }: Props) {
  const { code } = await params;
  const { experience, error } = await getPublicExperience(code);
  return <SharedExperience code={code} initialExperience={experience} initialError={error ?? (experience ? undefined : "This Momentiq link is unavailable.")} />;
}
