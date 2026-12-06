import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { MAX_IMAGE_COUNT, uploadExperienceImages } from "@/lib/experiences/media";
import { parseNewExperience, RequestValidationError } from "@/lib/experiences/contracts";
import { createOwnerToken } from "@/lib/experiences/tokens";
import { randomBytes } from "node:crypto";

export const runtime = "nodejs";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let draft;
  let files: File[] = [];
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let raw: unknown;
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const encoded = form.get("experience");
      if (typeof encoded !== "string") throw new RequestValidationError("Experience details are missing.");
      raw = JSON.parse(encoded);
      files = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
      if (files.length > MAX_IMAGE_COUNT) throw new RequestValidationError(`Choose no more than ${MAX_IMAGE_COUNT} photos.`);
    } else {
      raw = await request.json();
    }
    draft = parseNewExperience(raw);
  } catch (error) {
    if (error instanceof RequestValidationError) return jsonError(error.message, 400);
    if (error instanceof SyntaxError) return jsonError("The request body must contain valid JSON.", 400);
    return jsonError("Could not read the experience details.", 400);
  }

  const supabase = getSupabaseAdmin();
  const slug = `${draft.slug}-${randomBytes(3).toString("hex")}`;
  const { token, hash } = createOwnerToken();
  let filePaths: string[] = [];
  try {
    filePaths = await uploadExperienceImages(supabase, slug, files);
    const { data, error } = await supabase.from("experiences").insert({
      type: draft.type,
      slug,
      access_token_hash: hash,
      input_data: draft.inputData,
      generated_data: draft.generatedData,
      file_paths: filePaths,
      expires_at: draft.expiresAt,
    }).select("id, slug, type, created_at, expires_at").single();

    if (error?.code === "23505") {
      if (filePaths.length) await supabase.storage.from("momentiq-files").remove(filePaths);
      return jsonError("That share code was just claimed. Choose another one.", 409);
    }
    if (error || !data) throw new Error("Could not save the experience.");

    return NextResponse.json({
      experience: {
        id: data.id,
        code: data.slug,
        type: data.type,
        createdAt: data.created_at,
        expiresAt: data.expires_at,
        url: `/b/${data.slug}`,
      },
      ownerToken: token,
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (filePaths.length) await supabase.storage.from("momentiq-files").remove(filePaths);
    if (error instanceof Error && /10 MB|25 MB|no more than|JPEG|contents do not match/.test(error.message)) {
      return jsonError(error.message, 400);
    }
    return jsonError("Momentiq could not publish this experience. Please try again.", 500);
  }
}
