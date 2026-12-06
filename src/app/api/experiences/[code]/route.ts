import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createMediaUrls } from "@/lib/experiences/media";
import { getBearerToken, tokenMatches } from "@/lib/experiences/tokens";
import { isJsonObject } from "@/lib/experiences/contracts";

type RouteContext = { params: Promise<{ code: string }> };

function noStoreJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, private" } });
}

function publicGeneratedData(type: string, value: unknown) {
  if (type !== "memory-escape" || !isJsonObject(value) || !Array.isArray(value.clues)) return value;
  return {
    ...value,
    clues: value.clues.map((clue) => isJsonObject(clue)
      ? Object.fromEntries(Object.entries(clue).filter(([key]) => key !== "acceptedAnswers"))
      : clue),
  };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { code } = await params;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("experiences")
    .select("id, slug, type, input_data, generated_data, file_paths, created_at, expires_at")
    .eq("slug", code.trim().toLowerCase()).maybeSingle();
  if (error) return noStoreJson({ error: "Could not load this experience." }, 503);
  if (!data || (data.expires_at && Date.parse(data.expires_at) <= Date.now())) {
    return noStoreJson({ error: "This Momentiq link is unavailable." }, 404);
  }

  const input = isJsonObject(data.input_data) ? data.input_data : {};
  if (data.type === "future-me" && typeof input.unlockAt === "string" && Date.parse(input.unlockAt) > Date.now()) {
    return noStoreJson({ experience: { code: data.slug, type: data.type, status: "locked", unlockAt: input.unlockAt } });
  }

  try {
    const media = await createMediaUrls(supabase, Array.isArray(data.file_paths) ? data.file_paths : []);
    const contributions = data.type === "roast-toast" && Array.isArray(input.contributions)
      ? input.contributions
      : undefined;
    return noStoreJson({
      experience: {
        id: data.id,
        code: data.slug,
        type: data.type,
        status: "published",
        createdAt: data.created_at,
        expiresAt: data.expires_at,
        theme: typeof input.style === "string" ? input.style : undefined,
        generatedData: publicGeneratedData(data.type, data.generated_data),
        media,
        ...(data.type === "roast-toast" ? {
          contributions: contributions ?? [],
          acceptingContributions: input.acceptingContributions !== false,
        } : {}),
      },
    });
  } catch {
    return noStoreJson({ error: "Could not prepare this experience’s media." }, 503);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { code } = await params;
  const ownerToken = getBearerToken(request);
  if (!ownerToken) return noStoreJson({ error: "Creator access is required." }, 401);

  let body: unknown;
  try { body = await request.json(); }
  catch { return noStoreJson({ error: "The request body must contain valid JSON." }, 400); }
  if (!isJsonObject(body)) return noStoreJson({ error: "Update details are required." }, 400);

  const supabase = getSupabaseAdmin();
  const { data: row, error: readError } = await supabase.from("experiences")
    .select("id, type, access_token_hash, input_data")
    .eq("slug", code.trim().toLowerCase()).maybeSingle();
  if (readError) return noStoreJson({ error: "Could not update this experience." }, 503);
  if (!row || !tokenMatches(ownerToken, row.access_token_hash)) return noStoreJson({ error: "Creator access is invalid." }, 403);

  if (body.generatedData !== undefined && body.acceptingContributions !== undefined) {
    return noStoreJson({ error: "Update one field at a time." }, 400);
  }
  if (body.generatedData !== undefined) {
    if (!isJsonObject(body.generatedData) || Buffer.byteLength(JSON.stringify(body.generatedData), "utf8") > 250_000) {
      return noStoreJson({ error: "Generated data must be a JSON object under 250 KB." }, 400);
    }
    const { error } = await supabase.from("experiences").update({ generated_data: body.generatedData }).eq("id", row.id);
    if (error) return noStoreJson({ error: "Could not update this experience." }, 503);
    return noStoreJson({ updated: true });
  }
  if (body.acceptingContributions !== undefined) {
    if (row.type !== "roast-toast" || typeof body.acceptingContributions !== "boolean") {
      return noStoreJson({ error: "Only Roast & Toast rooms can change contribution status." }, 400);
    }
    const { data, error } = await supabase.rpc("set_roast_toast_accepting", {
      p_slug: code.trim().toLowerCase(),
      p_accepting: body.acceptingContributions,
    });
    if (error) return noStoreJson({ error: "Could not update contribution status." }, 503);
    if (data !== true) return noStoreJson({ error: "This Roast & Toast room is unavailable." }, 404);
    return noStoreJson({ updated: true });
  }
  return noStoreJson({ error: "No supported changes were provided." }, 400);
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { code } = await params;
  const ownerToken = getBearerToken(request);
  if (!ownerToken) return noStoreJson({ error: "Creator access is required." }, 401);
  const supabase = getSupabaseAdmin();
  const { data: row, error: readError } = await supabase.from("experiences")
    .select("id, access_token_hash, file_paths")
    .eq("slug", code.trim().toLowerCase()).maybeSingle();
  if (readError) return noStoreJson({ error: "Could not delete this experience." }, 503);
  if (!row || !tokenMatches(ownerToken, row.access_token_hash)) return noStoreJson({ error: "Creator access is invalid." }, 403);

  const { error } = await supabase.from("experiences").delete().eq("id", row.id);
  if (error) return noStoreJson({ error: "Could not delete this experience." }, 503);
  if (Array.isArray(row.file_paths) && row.file_paths.length) {
    await supabase.storage.from("momentiq-files").remove(row.file_paths);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
