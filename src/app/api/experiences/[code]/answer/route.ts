import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isJsonObject } from "@/lib/experiences/contracts";

type RouteContext = { params: Promise<{ code: string }> };
const AnswerSchema = z.object({ clueIndex: z.number().int().min(0).max(5), answer: z.string().trim().min(1).max(160) }).strict();

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, private" } });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { code } = await params;
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return reply({ error: "Send a clue number and answer." }, 400); }
  const parsed = AnswerSchema.safeParse(raw);
  if (!parsed.success) return reply({ error: "That answer could not be checked." }, 400);

  const { data, error } = await getSupabaseAdmin().from("experiences")
    .select("type, generated_data, expires_at")
    .eq("slug", code.trim().toLowerCase())
    .maybeSingle();
  if (error) return reply({ error: "Could not check this clue." }, 503);
  if (!data || data.type !== "memory-escape" || (data.expires_at && Date.parse(data.expires_at) <= Date.now())) {
    return reply({ error: "This mystery is unavailable." }, 404);
  }

  const generated = isJsonObject(data.generated_data) ? data.generated_data : {};
  const clues = Array.isArray(generated.clues) ? generated.clues : [];
  const clue = clues[parsed.data.clueIndex];
  if (!isJsonObject(clue) || !Array.isArray(clue.acceptedAnswers)) return reply({ error: "This clue is unavailable." }, 404);

  const answer = parsed.data.answer.normalize("NFKC").trim().toLocaleLowerCase();
  const correct = clue.acceptedAnswers.some((candidate) => typeof candidate === "string" && candidate.normalize("NFKC").trim().toLocaleLowerCase() === answer);
  return reply(correct
    ? { correct: true, message: typeof clue.successText === "string" ? clue.successText : "That’s it." }
    : { correct: false, hint: typeof clue.hint === "string" ? clue.hint : "Try another answer." });
}
