import type { ExperienceType } from "@/lib/experiences/contracts";

const artDirections: Record<ExperienceType, string> = {
  "year-wrapped": "a collectible year-in-review scrapbook cover with blank paper keepsake shapes and confetti details",
  "future-me": "a dreamy letter-to-the-future keepsake with a sealed envelope, soft stars, and gentle horizon light",
  "birthday-times": "a stylish birthday editorial keepsake illustration with newspaper-inspired paper framing, a large blank central panel, small fruit and scrapbook details, and tactile paper texture",
  "memory-escape": "a playful birthday mystery case-file illustration with a tiny key, map marks, and warm desk-lamp light",
  "roast-toast": "a bold affectionate birthday concert-poster illustration with stage lights and joyful paper-cut shapes",
};

const paletteDirections: Record<string, string> = {
  "Glossy pop-culture cover": "glossy coral, cherry red, and warm cream",
  "Vintage birthday paper": "aged ivory, ink brown, and muted gold",
  "Breaking-news tabloid": "bright newsprint cream, punchy red, and deep charcoal",
  "Royal announcement": "lavender, plum, and antique gold",
};

const visualMotifs: Array<[string, string[]]> = [
  ["cake", ["cake", "cupcake", "icing"]],
  ["candles", ["candle", "candles"]],
  ["flowers", ["flower", "flowers", "bouquet", "rose", "roses"]],
  ["music notes", ["song", "music", "playlist", "concert", "orchestra"]],
  ["camera and snapshots", ["photo", "camera", "picture", "album"]],
  ["bicycle", ["bicycle", "bike", "cycling"]],
  ["books and little notes", ["book", "reading", "library", "journal"]],
  ["ocean waves", ["ocean", "sea", "beach", "waves"]],
  ["mountain shapes", ["mountain", "hike", "camping", "trail"]],
  ["stars and a night sky", ["stars", "starry", "night sky", "stargazing"]],
  ["paintbrushes and color swatches", ["paint", "painting", "art", "drawing", "sketch"]],
  ["tiny travel stamps", ["travel", "trip", "passport", "train", "flight"]],
  ["mangoes and a tiny recipe card", ["mango", "mangoes", "pancake", "recipe", "cooking"]],
  ["a small trophy", ["win", "won", "award", "achievement", "graduated"]],
  ["a friendly pet silhouette", ["cat", "kitten", "dog", "puppy", "pet"]],
  ["a warm cup and cafe table", ["coffee", "cafe", "tea", "latte"]],
];

function mentionsAny(text: string, words: string[]) {
  return words.some((word) => new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i").test(text));
}

export function makeArtworkPrompt(type: ExperienceType, details: Record<string, unknown>) {
  const source = Object.values(details).filter((value): value is string => typeof value === "string").join(" ").slice(0, 12_000).toLowerCase();
  const motifs = visualMotifs.filter(([, aliases]) => mentionsAny(source, aliases)).slice(0, 3).map(([motif]) => motif);
  const style = typeof details.style === "string" && paletteDirections[details.style]
    ? paletteDirections[details.style]
    : "vivid birthday colors, warm cream, and playful coral accents";
  const selectedMotifs = motifs.length ? `Add subtle decorative motifs of ${motifs.join(", ")}.` : "Add subtle confetti, stars, and a few tactile paper details.";

  return `Create an original, polished birthday keepsake illustration: ${artDirections[type]}. Palette: ${style}. ${selectedMotifs} Use an editorial mixed-media collage style, layered paper and soft realistic shadows, with a clear uncluttered focal point. This is decorative artwork, not a photograph and not a depiction of a real person. Keep every paper panel completely blank: no writing-like marks, pseudo-text, columns, letters, numbers, words, logos, labels, signatures, or watermarks. No recognizable faces. Landscape 4:3 composition.`;
}

export function getImageMimeType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
