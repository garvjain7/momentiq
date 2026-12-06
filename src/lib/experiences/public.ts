import "server-only";
import { cache } from "react";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createMediaUrls } from "@/lib/experiences/media";
import { isJsonObject } from "@/lib/experiences/contracts";

export type PublicExperience = {
  id?: string;
  code: string;
  type: string;
  status: "published" | "locked";
  unlockAt?: string;
  expiresAt?: string | null;
  createdAt?: string;
  theme?: string;
  generatedData?: Record<string, unknown>;
  media?: Array<{ url: string; path?: string; mimeType?: string }>;
  artwork?: string;
  contributions?: Array<{ id: string; name: string; memory: string; createdAt: string }>;
  acceptingContributions?: boolean;
};

function publicGeneratedData(type: string, value: unknown) {
  if (!isJsonObject(value)) return value;
  const publicValue = { ...value };
  delete publicValue.artworkPath;
  if (type !== "memory-escape" || !Array.isArray(publicValue.clues)) return publicValue;
  return { ...publicValue, clues: publicValue.clues.map((clue) => isJsonObject(clue)
      ? Object.fromEntries(Object.entries(clue).filter(([key]) => key !== "acceptedAnswers"))
      : clue) };
}

const loadByCode = cache(async (code: string): Promise<{ experience: PublicExperience | null; error?: string }> => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("experiences")
    .select("id, slug, type, input_data, generated_data, file_paths, created_at, expires_at")
    .eq("slug", code.trim().toLowerCase()).maybeSingle();
  if (error) return { experience: null, error: "Could not load this experience." };
  if (!data || (data.expires_at && Date.parse(data.expires_at) <= Date.now())) return { experience: null };

  const input = isJsonObject(data.input_data) ? data.input_data : {};
  if (data.type === "future-me" && typeof input.unlockAt === "string" && Date.parse(input.unlockAt) > Date.now()) {
    return { experience: { code: data.slug, type: data.type, status: "locked", unlockAt: input.unlockAt } };
  }

  try {
    const mediaPaths = Array.isArray(data.file_paths) ? data.file_paths : [];
    const artworkPath = isJsonObject(data.generated_data) && typeof data.generated_data.artworkPath === "string" ? data.generated_data.artworkPath : undefined;
    const media = (await createMediaUrls(supabase, mediaPaths.filter((path) => path !== artworkPath)))
      .filter((item): item is { path: string; url: string } => Boolean(item.path && item.url));
    let artwork: string | undefined;
    if (artworkPath) {
      try { artwork = (await createMediaUrls(supabase, [artworkPath])).find((item) => item.url)?.url ?? undefined; }
      catch { console.warn("Saved artwork could not be signed; serving the original uploaded photos instead."); }
    }
    const contributions = data.type === "roast-toast" && Array.isArray(input.contributions) ? input.contributions : [];
    return { experience: {
      id: data.id,
      code: data.slug,
      type: data.type,
      status: "published",
      createdAt: data.created_at,
      expiresAt: data.expires_at,
      theme: typeof input.style === "string" ? input.style : undefined,
      generatedData: publicGeneratedData(data.type, data.generated_data) as Record<string, unknown>,
      media,
      ...(artwork ? { artwork } : {}),
      ...(data.type === "roast-toast" ? { contributions, acceptingContributions: input.acceptingContributions !== false } : {}),
    } };
  } catch {
    return { experience: null, error: "Could not prepare this experience’s media." };
  }
});

export function getPublicExperience(code: string) {
  return loadByCode(code);
}

export function getExperienceTitle(experience: PublicExperience | null) {
  const content = experience?.generatedData ?? {};
  const name = typeof content.headline === "string" && experience?.type === "birthday-times"
    ? content.headline
    : typeof content.title === "string" ? content.title : "A birthday moment worth sharing";
  const label: Record<string, string> = {
    "year-wrapped": "Year Wrapped",
    "future-me": "A Letter to Future Me",
    "birthday-times": "The Birthday Times",
    "memory-escape": "Memory Escape",
    "roast-toast": "Roast & Toast",
  };
  return `${name} · ${label[experience?.type ?? ""] ?? "Momentiq"}`;
}
