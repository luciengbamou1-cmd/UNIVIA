import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { resolveCandidateSession } from "@/lib/candidate-auth";
import { applyRateLimit } from "@/lib/rate-limit";
import { isValidEmailAddress } from "@/lib/validation";
import { candidateJson } from "@/lib/candidate-auth";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const resolved = await resolveCandidateSession(request);
  if (!resolved.ok) {
    return NextResponse.json({ error: "non_authentifie" }, { status: 401 });
  const accessToken = resolved.accessToken ?? "";
  }

  const id = await context.params;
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
    .eq("id", id.id)
    .eq("candidate_id", resolved.candidate?.id)
    .maybeSingle();

  if (error || !application) {
    return NextResponse.json({ error: "introuvable" }, { status: 404 });
  }

  return candidateJson(
    { ok: true, candidate: resolved.candidate },
    { application }
  );
}