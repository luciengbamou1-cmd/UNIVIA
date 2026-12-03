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

  const id = await context.params;
  // Access token for Supabase API calls
  const accessToken = resolved.accessToken ?? "";
  const supabase = createServerSupabase(accessToken);
  const { data: document, error } = await supabase.from("candidate_documents")
    .select(`
      id,
      type,
      filename,
      storage_path,
      mime_type,
      size,
      uploaded_at,
      verified,
      verification_error,
      verification_at,
      uploader:auth.users (
        id,
        email
      )
    `)
    .eq("id", id.id)
    .eq("candidate_id", resolved.candidate?.id)
    .maybeSingle();

  if (error || !document) {
    return NextResponse.json({ error: "introuvable" }, { status: 404 });
  }

  return candidateJson(
    { ok: true, candidate: resolved.candidate },
    { document }
  );
}