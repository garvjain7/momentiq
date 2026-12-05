import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isJsonObject } from "@/lib/experiences/contracts";

type RouteContext = { params: Promise<{ code: string }> };

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, private" } });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { code } = await params;
  let body: unknown;
  try { body = await request.json(); }
  catch { return reply({ error: "The request body must contain valid JSON." }, 400); }
  if (!isJsonObject(body)) return reply({ error: "Contribution details are required." }, 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const memory = typeof body.memory === "string" ? body.memory.trim() : "";
  if (name.length < 1 || name.length > 60) return reply({ error: "Name must be 1–60 characters." }, 400);
  if (memory.length < 3 || memory.length > 1200) return reply({ error: "Memory must be 3–1,200 characters." }, 400);

  const supabase = getSupabaseAdmin();
  const { data: room, error: readError } = await supabase.from("experiences")
    .select("id, type, input_data")
    .eq("slug", code.trim().toLowerCase()).maybeSingle();
  if (readError) return reply({ error: "Could not load this room." }, 503);
  if (!room || room.type !== "roast-toast") return reply({ error: "This Roast & Toast room is unavailable." }, 404);

  const input = isJsonObject(room.input_data) ? room.input_data : {};
  if (input.acceptingContributions === false) return reply({ error: "This room is no longer accepting stories." }, 409);

  const contribution = {
    id: randomUUID(),
    name,
    memory,
    createdAt: new Date().toISOString(),
  };
  const { data, error } = await supabase.rpc("append_roast_toast_contribution", {
    p_slug: code.trim().toLowerCase(),
    p_contribution: contribution,
  });
  if (error) return reply({ error: "Could not save this story. Please try again." }, 503);
  if (data !== true) return reply({ error: "This room is full or no longer accepting stories." }, 409);
  return reply({ contribution }, 201);
}
