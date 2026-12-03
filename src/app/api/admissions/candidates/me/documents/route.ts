import "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { resolveCandidateSession, candidateJson } from "@/lib/candidate-auth";
import { applyRateLimit } from "@/lib/rate-limit";
import { isValidEmailAddress } from "@/lib/validation";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/gif"]);

export async function GET(request: NextRequest) {
  const resolved = await resolveCandidateSession(request);
  if (!resolved.ok) {
    return NextResponse.json({ error: "non_authentifie" }, { status: 401 });
  }

  // Access token for Supabase API calls
  const accessToken = resolved.accessToken ?? "";
  const supabase = createServerSupabase(accessToken);
  // admission-documents bucket for candidate file uploads
  const { data: documents, error } = await supabase.from("admission-documents")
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
    .eq("candidate_id", resolved.candidate?.id)
    .order("uploaded_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "impossible_de_charger" }, { status: 500 });
  }

  // Auth object for candidateJson helper
  const auth: { ok: true; user: any; candidate: any } = {
    ok: true,
    user: resolved.candidate,
    candidate: resolved.candidate,
  };

  return candidateJson(auth, { documents });
}