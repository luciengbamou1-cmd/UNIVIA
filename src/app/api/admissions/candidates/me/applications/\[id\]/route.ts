import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { resolveCandidateSession, candidateJson } from "@/lib/candidate-auth";
import { applyRateLimit } from "@/lib/rate-limit";
import { isValidEmailAddress } from "@/lib/validation";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const resolved = await resolveCandidateSession(request);
  if (!resolved.ok) {
    return NextResponse.json({ error: "non_authentifie" }, { status: 401 });
  }

  // Access token for Supabase API calls
  const accessToken = resolved.accessToken ?? "";
  const supabase = createServerSupabase(accessToken);
  const { data: application, error } = await supabase.from("candidate_applications")
    .select(`
      id,
      status,
      formation_id,
      created_at,
      updated_at,
      formation:formations (
        id,
        name,
        code,
        degree_type
      )
    `)
    .eq("id", await context.params)
    .eq("candidate_id", resolved.candidate?.id)
    .maybeSingle();

  if (error || !application) {
    return NextResponse.json({ error: "introuvable" }, { status: 404 });
  }

  // Auth object for candidateJson helper
  const auth: { ok: true; user: any; candidate: any } = {
    ok: true,
    user: resolved.candidate,
    candidate: resolved.candidate,
  };

  return candidateJson(auth, { application });
}