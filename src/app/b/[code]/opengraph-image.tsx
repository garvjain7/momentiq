import { ImageResponse } from "next/og";
import { getExperienceTitle, getPublicExperience } from "@/lib/experiences/public";

export const alt = "A personal birthday experience made with Momentiq";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const palettes: Record<string, { background: string; accent: string; label: string }> = {
  "year-wrapped": { background: "#342750", accent: "#d4f27e", label: "YOUR YEAR, YOUR CUT" },
  "future-me": { background: "#f1d2c1", accent: "#785c91", label: "A NOTE FOR LATER" },
  "birthday-times": { background: "#f6edda", accent: "#ad5447", label: "THE BIRTHDAY EDITION" },
  "memory-escape": { background: "#282744", accent: "#d5c8ff", label: "A VERY PERSONAL MYSTERY" },
  "roast-toast": { background: "#f2a6ad", accent: "#483457", label: "FRIEND GROUP CLASSIC" },
};

export default async function OpenGraphImage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { experience } = await getPublicExperience(code);
  const palette = palettes[experience?.type ?? ""] ?? { background: "#f7f2eb", accent: "#f2705f", label: "BIRTHDAYS, WITH A LITTLE MORE YOU" };
  const rawTitle = getExperienceTitle(experience).split(" · ")[0];
  const title = rawTitle.length > 52 ? `${rawTitle.slice(0, 49)}…` : rawTitle;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 68, background: palette.background, color: experience?.type === "birthday-times" || experience?.type === "future-me" ? "#28211d" : "#fffaf5", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 25, fontWeight: 700, letterSpacing: 2 }}><span style={{ color: palette.accent }}>✳</span> momentiq <span style={{ marginLeft: 14, fontSize: 16, letterSpacing: 3, opacity: .72 }}>{palette.label}</span></div>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 1010 }}>
        <div style={{ color: palette.accent, fontSize: 24, marginBottom: 20 }}>A moment made just for you</div>
        <div style={{ fontSize: 76, lineHeight: 1.04, fontWeight: 800, letterSpacing: -4 }}>{title}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, opacity: .72 }}><span>Open the story. Keep the feeling.</span><span>momentiq.app/b/{code}</span></div>
    </div>,
    { ...size },
  );
}
