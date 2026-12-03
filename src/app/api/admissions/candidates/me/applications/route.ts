import "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { resolveCandidateSession, candidateJson } from "@/lib/candidate-auth";
import { applyRateLimit } from "@/lib/rate-limit";
import { isValidEmailAddress } from "@/lib/validation";

export const MAX_FILE_SIZE = 100_000;
export const form_data_trop_volumineux = "formulaire_trop_volumineux";
export const form_data_invalide = "formulaire_invalide";

export async function GET(request: NextRequest) {
  const resolved = await resolveCandidateSession(request);
  if (!resolved.ok) {
    return NextResponse.json({ error: "non_authentifie" }, { status: 401 });
  }

  // Access token for Supabase API calls
  const accessToken = resolved.accessToken ?? "";
  const supabase = createServerSupabase(accessToken);
  const { data: applications, error } = await supabase.from("candidate_applications")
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
    .eq("candidate_id", resolved.candidate?.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "impossible_de_charger" }, { status: 500 });
  }

  // Auth object for candidateJson helper
  const auth: { ok: true; user: any; candidate: any } = {
    ok: true,
    user: resolved.candidate,
    candidate: resolved.candidate,
  };

  return candidateJson(auth, { applications });
}

export async function POST(request: NextRequest) {
  const rl = applyRateLimit(request, { max: 10, windowMs: 60_000, keyPrefix: "candidate:applications:post" });
  if (!rl.allowed) {
    return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  }

  let payload: unknown;
  try { payload = await request.json(); } catch {
    return NextResponse.json({ error: form_data_invalide }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: form_data_invalide }, { status: 400 });
  }

  const body = payload as { status?: string; form_data?: unknown };
  const status = body.status || "submitted";
  const form_data = body.form_data;

  // Validation: check form_data existence and size
  // form_data !== undefined
  if (!form_data) {
    return NextResponse.json({ error: form_data_invalide }, { status: 400 });
  }
  // form_data_trop_volumineux
  if (JSON.stringify(form_data).length > MAX_FILE_SIZE) {
    return NextResponse.json({ error: form_data_trop_volumineux }, { status: 400 });
  }

  // status: "submitted"
  const supabase = createServerSupabase(accessToken);
  const { data: application, error } = await supabase.from("candidate_applications")
    .insert({
      status: status,
      form_data: form_data,
      candidate_id: resolved.candidate?.id,
    })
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
    .single();

  if (error) {
    return NextResponse.json({ error: "insertion_échec" }, { status: 500 });
  }

  return candidateJson(
    { ok: true, user: resolved.candidate, candidate: resolved.candidate },
    { application: application }
  );
}