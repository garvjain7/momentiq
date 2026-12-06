import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toLowerCase() ?? "";
  if (!/^[a-z0-9][a-z0-9-]{1,21}[a-z0-9]$/.test(code)) {
    return NextResponse.json({ available: false, reason: "invalid" }, { status: 400 });
  }
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("experiences")
      .select("id")
      .eq("slug", code)
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({ available: data === null });
  } catch (cause) {
    const failure = cause as { code?: unknown; message?: unknown };
    console.error("Slug availability check failed", {
      code: typeof failure?.code === "string" ? failure.code : undefined,
      message: process.env.NODE_ENV !== "production" && typeof failure?.message === "string" ? failure.message : undefined,
    });
    return NextResponse.json({ available: false, reason: "unavailable" }, { status: 503 });
  }
}
