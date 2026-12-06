import { NextResponse } from "next/server";
import { z } from "zod";
import { EXPERIENCE_TYPES, isJsonObject } from "@/lib/experiences/contracts";
import { GEMINI_TEXT_MODELS, getGemini } from "@/lib/ai/gemini";
import { makePrompt, MOMENTIQ_SYSTEM_PROMPT, PromptTooLongError } from "@/lib/ai/prompt";
import { outputSchemas, validateExperienceOutput } from "@/lib/ai/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

const INPUT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_IMAGES_TOTAL = 3 * 1024 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const InputSchema = z.object({
  type: z.enum(EXPERIENCE_TYPES),
  details: z.record(z.string(), z.unknown()).default({}),
}).strict();

const REQUIRED_TEXT_FIELDS: Record<(typeof EXPERIENCE_TYPES)[number], string[]> = {
  "year-wrapped": ["recipientName", "moments"],
  "future-me": ["recipientName", "currentChapter", "hopes", "unlockAt"],
  "birthday-times": ["recipientName", "memories"],
  "memory-escape": ["recipientName", "memories"],
  "roast-toast": ["recipientName", "stories"],
};

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function hasOnlyPlainData(value: unknown, depth = 0): boolean {
  if (depth > 5) return false;
  if (value === null || typeof value === "boolean" || typeof value === "number") return true;
  if (typeof value === "string") return value.length <= 2000;
  if (Array.isArray(value)) return value.length <= 30 && value.every((item) => hasOnlyPlainData(item, depth + 1));
  if (!isJsonObject(value)) return false;
  return Object.entries(value).every(([key, child]) => !["__proto__", "constructor", "prototype"].includes(key) && key.length <= 80 && hasOnlyPlainData(child, depth + 1));
}

function imageSignatureOkay(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (mime === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

async function readImages(files: File[]) {
  if (files.length > MAX_IMAGES) throw new Error(`Attach no more than ${MAX_IMAGES} images.`);
  let total = 0;
  const parts: Array<{ type: "image"; data: string; mime_type: string }> = [];
  for (const file of files) {
    if (!INPUT_TYPES.has(file.type)) throw new Error("Images must be JPEG, PNG, or WebP.");
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Each image must be 3 MB or smaller.");
    total += file.size;
    if (total > MAX_IMAGES_TOTAL) throw new Error("Attached images must total 3 MB or less.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!imageSignatureOkay(bytes.slice(0, 16), file.type)) throw new Error("An image’s contents do not match its file type.");
    parts.push({ type: "image", data: Buffer.from(bytes).toString("base64"), mime_type: file.type });
  }
  return parts;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) return error("Keep the full request under 4 MB, including images.", 413);
  let raw: unknown;
  let files: File[] = [];
  try {
    if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await request.formData();
      const payload = form.get("payload");
      if (typeof payload !== "string") return error("Request payload is missing.", 400);
      raw = JSON.parse(payload);
      files = form.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
    } else {
      raw = await request.json();
    }
  } catch {
    return error("Send valid JSON, or multipart form data with a JSON payload.", 400);
  }

  const parsed = InputSchema.safeParse(raw);
  if (!parsed.success) return error("Provide a supported experience type and valid details.", 400);
  const { type, details } = parsed.data;
  if (!hasOnlyPlainData(details) || Buffer.byteLength(JSON.stringify(details), "utf8") > 12_000) {
    return error("Details must be plain text and under 12 KB.", 400);
  }
  const missingFields = REQUIRED_TEXT_FIELDS[type].filter((field) => typeof details[field] !== "string" || !(details[field] as string).trim());
  if (missingFields.length) return error("Add the required personal details before generating this experience.", 400);
  if (type === "memory-escape" && (details.memories as string).split(/\r?\n+/).filter((memory) => memory.trim()).length < 3) {
    return error("Add at least three specific memories, one per line, so each clue has a real answer.", 400);
  }
  if (Object.keys(details).length === 0 && files.length === 0) {
    return error("Add a personal detail or attach a photo before generating.", 400);
  }

  let imageParts: Array<{ type: "image"; data: string; mime_type: string }>;
  try { imageParts = await readImages(files); }
  catch (cause) { return error(cause instanceof Error ? cause.message : "Invalid image input.", 400); }

  let prompt: string;
  try { prompt = makePrompt(type, details, imageParts.length); }
  catch (cause) {
    if (cause instanceof PromptTooLongError) return error(cause.message, 400);
    return error("Could not prepare the request.", 400);
  }

  try {
    const ai = getGemini();
    const outputSchema = outputSchemas[type];
    let interaction;
    let lastFailure: unknown;
    for (const [index, model] of GEMINI_TEXT_MODELS.entries()) {
      try {
        interaction = await ai.interactions.create({
          model,
          system_instruction: MOMENTIQ_SYSTEM_PROMPT,
          input: [{ type: "text", text: prompt }, ...imageParts],
          response_format: { type: "text", mime_type: "application/json", schema: outputSchema.json },
          generation_config: { thinking_level: "low", max_output_tokens: 3000 },
          store: false,
        }, {
          // One short retry for transient overload, then try the second
          // documented free-tier model. This bounds extra API calls.
          timeout_ms: 22_000,
          retries: {
            strategy: "attempt-count-backoff",
            maxRetries: 1,
            backoff: { initialInterval: 1, maxInterval: 2, exponent: 2, maxElapsedTime: 4 },
          },
          retry_codes: ["503"],
        });
        break;
      } catch (cause) {
        lastFailure = cause;
        const failure = cause as { status?: unknown; name?: unknown; message?: unknown };
        const upstreamStatus = typeof failure?.status === "number" ? failure.status : 0;
        const timedOut = failure?.name === "TimeoutError" || (typeof failure?.message === "string" && /timed?\s*out|timeout/i.test(failure.message));
        const transient = [408, 500, 502, 503, 504].includes(upstreamStatus) || timedOut;
        const canFallback = transient && index < GEMINI_TEXT_MODELS.length - 1;
        if (!canFallback) throw cause;
        console.warn("Momentiq Gemini model overloaded; trying free-tier fallback", { model, nextModel: GEMINI_TEXT_MODELS[index + 1] });
      }
    }
    if (!interaction) throw lastFailure ?? new Error("No Gemini model was available.");

    if (interaction.status === "incomplete") return error("Gemini stopped before completing the draft. Try again with fewer details or photos.", 502);
    if (!interaction.output_text) return error("Gemini did not return displayable content. Please try again.", 502);
    let output: unknown;
    try { output = JSON.parse(interaction.output_text); }
    catch { return error("Gemini returned an unreadable result. Please try again.", 502); }

    let experience: unknown;
    try { experience = validateExperienceOutput(type, output); }
    catch { return error("Gemini’s result did not match the experience format. Please try again.", 502); }

    return NextResponse.json({ experience: { type, content: experience } }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (cause) {
    if (cause instanceof Error && cause.message.includes("GEMINI_API_KEY")) {
      return error("Gemini is not configured. Add GEMINI_API_KEY to the local environment.", 503);
    }
    const failure = cause as { status?: unknown; message?: unknown };
    const upstreamStatus = typeof failure?.status === "number" ? failure.status : 0;
    const originalMessage = typeof failure?.message === "string" ? failure.message : "Unknown Gemini API error.";
    const safeMessage = originalMessage
      .replaceAll(process.env.GEMINI_API_KEY ?? "\u0000", "[redacted]")
      .replace(/[\r\n\t]+/g, " ")
      .slice(0, 240);
    console.error("Momentiq Gemini request failed", { upstreamStatus, message: safeMessage });

    const explanation = upstreamStatus === 400
      ? "Gemini rejected the request. Check the model access and supported request format."
      : upstreamStatus === 401 || upstreamStatus === 403
        ? "Gemini rejected this API key or the project does not have model access."
        : upstreamStatus === 429
          ? "Gemini’s free quota is temporarily unavailable. Wait a little and try again."
          : upstreamStatus >= 500
            ? "Gemini is temporarily unavailable. Please try again shortly."
            : "Momentiq could not generate this experience. Please try again.";
    const detail = process.env.NODE_ENV !== "production" && safeMessage ? ` (${safeMessage})` : "";
    return error(`${explanation}${detail}`, upstreamStatus === 401 || upstreamStatus === 403 || upstreamStatus === 429 ? 503 : 502);
  }
}
