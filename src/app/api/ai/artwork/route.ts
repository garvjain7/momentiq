import { NextResponse } from "next/server";
import { z } from "zod";
import { EXPERIENCE_TYPES } from "@/lib/experiences/contracts";
import { getImageMimeType, makeArtworkPrompt } from "@/lib/ai/artwork-prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  type: z.enum(EXPERIENCE_TYPES),
  details: z.record(z.string(), z.unknown()).default({}),
}).strict();

const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const MAX_REQUEST_BYTES = 16 * 1024;
const MAX_ARTWORK_BYTES = 3 * 1024 * 1024;

function failure(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function onlyPlainTextDetails(value: Record<string, unknown>) {
  return Object.entries(value).every(([key, item]) =>
    key.length <= 80 && typeof item === "string" && item.length <= 2_000,
  );
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) return failure("Artwork details are too large.", 413);

  let raw: unknown;
  try { raw = await request.json(); }
  catch { return failure("Send valid JSON artwork details.", 400); }

  const parsed = RequestSchema.safeParse(raw);
  if (!parsed.success || !onlyPlainTextDetails(parsed.data.details)) {
    return failure("Provide a supported experience and plain-text details.", 400);
  }
  if (Buffer.byteLength(JSON.stringify(parsed.data.details), "utf8") > 12_000) {
    return failure("Artwork details must be under 12 KB.", 400);
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) return failure("AI artwork is not connected yet.", 503);

  const form = new FormData();
  form.set("prompt", makeArtworkPrompt(parsed.data.type, parsed.data.details));
  form.set("width", "1024");
  form.set("height", "768");

  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("Momentiq artwork provider returned an error", { status: response.status });
      const message = response.status === 429
        ? "The free AI artwork allowance is temporarily unavailable. Try again later."
        : response.status === 401 || response.status === 403
          ? "The AI artwork connection needs attention."
          : "The artwork service could not finish this image. Try again.";
      return failure(message, response.status === 429 ? 503 : 502);
    }

    const payload = await response.json() as { result?: { image?: unknown } };
    const encoded = payload.result?.image;
    if (typeof encoded !== "string" || encoded.length < 1_000) {
      return failure("The artwork service did not return an image. Try again.", 502);
    }
    const base64 = encoded.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return failure("The artwork service returned an invalid image.", 502);
    const bytes = Buffer.from(base64, "base64");
    if (bytes.length > MAX_ARTWORK_BYTES) return failure("The generated artwork is too large. Try again.", 502);
    const mimeType = getImageMimeType(bytes);
    if (!mimeType) return failure("The artwork service returned an unsupported image format.", 502);

    return NextResponse.json({ image: `data:${mimeType};base64,${bytes.toString("base64")}`, mimeType, model: MODEL }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (cause) {
    console.error("Momentiq artwork request failed", { message: cause instanceof Error ? cause.name : "Unknown error" });
    return failure("The artwork service could not be reached. Your story and photos are still safe.", 502);
  }
}
