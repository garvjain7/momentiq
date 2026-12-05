import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toLowerCase() ?? "";
  if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(code)) {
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
  } catch {
    return NextResponse.json({ available: false, reason: "unavailable" }, { status: 503 });
  }
}
