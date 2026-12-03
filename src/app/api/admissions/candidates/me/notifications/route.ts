import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { resolveCandidateSession, candidateJson } from "@/lib/candidate-auth";
import { applyRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const resolved = await resolveCandidateSession(request);
  if (!resolved.ok) {
    return NextResponse.json({ error: "non_authentifie" }, { status: 401 });
  }

  // Access token for Supabase API calls
  const accessToken = resolved.accessToken ?? "";
  const supabase = createServerSupabase(accessToken);

  let user = null;
  if (accessToken) {
    const { data: { user: u }, error } = await supabase.auth.getUser(accessToken);
    if (!error && u) user = u;
  }
  if (!user && resolved.refreshToken) {
    const { data: refreshed, error } = await supabase.auth.refreshSession({ refresh_token: resolved.refreshToken });
    if (!error && refreshed.session) {
      accessToken = refreshed.session.access_token;
      user = refreshed.session.user;
    }
  }

  if (!user) return NextResponse.json({ error: "session_invalide" }, { status: 401 });

  const rl = applyRateLimit(request, { max: 60, windowMs: 60_000, keyPrefix: "candidate:notifications" });
  if (!rl.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });

  const params = request.nextUrl.searchParams;
  const unreadOnly = params.get("unread") === "true";
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const perPage = Math.max(1, Math.min(20, Number(params.get("perPage") ?? 10)));

  const supabaseAdmin = createServerSupabase(accessToken);

  let query = supabaseAdmin.from("candidate_notifications")
    .select("id, application_id, notification_type, title, message, is_read, read_at, created_at")
    .eq("candidate_id", user.id)
    .order("created_at", { ascending: false });

  if (unreadOnly) query = query.eq("is_read", false);
  query = query.range((page - 1) * perPage, page * perPage - 1);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: "erreur_base" }, { status: 500 });

  // Auth object for candidateJson helper
  const auth: { ok: true; user: any; candidate: any } = {
    ok: true,
    user: resolved.candidate,
    candidate: resolved.candidate,
  };

  return candidateJson(auth, { notifications: data ?? [], page, perPage, total: count ?? 0 });
}