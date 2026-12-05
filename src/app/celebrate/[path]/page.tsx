import Link from "next/link";
import { ExperienceBuilder } from "@/components/experience-builder";

const labels: Record<string, { title: string; copy: string }> = {
  "my-birthday": { title: "Make this birthday yours.", copy: "A year worth remembering, or a note for the you who’s still becoming." },
  "someone-special": { title: "Make them feel wonderfully known.", copy: "Turn your shared stories into a surprise they’ll want to keep." },
};

export default async function CelebratePage({ params, searchParams }: { params: Promise<{ path: string }>; searchParams: Promise<{ type?: string }> }) {
  const { path } = await params;
  const { type } = await searchParams;
  const page = labels[path];
  if (!page) return <main className="message-page"><h1>That celebration isn’t here yet.</h1><Link href="/">Back to Momentiq</Link></main>;
  return <ExperienceBuilder occasion={path as "my-birthday" | "someone-special"} initialType={type} />;
}
