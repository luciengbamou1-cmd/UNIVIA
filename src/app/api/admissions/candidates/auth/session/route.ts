import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { candidateJson } from "@/lib/candidate-auth";

export async function GET(request: NextRequest) {
  // Resolve candidate session from HTTP-only access token cookie
  const accessToken = request.cookies.get("sb-can-access")?.value;

  let auth: { ok: true; user: any; candidate: any } | { ok: false } = { ok: false };

  if (accessToken) {
    const client = createServerSupabase(accessToken);
    const { data, error } = client.auth.getUser(accessToken);
    if (!error && data?.user) {
      const uc = createServerSupabase(accessToken);
      const { data: candidate, error: ce } = await uc.from("candidates")
        .select("id,email,full_name")
        .eq("id", data.user.id)
        .maybeSingle();
      if (!ce && candidate?.is_active) {
        auth = { ok: true, user: data.user, candidate };
      }
      if (!ce) {
        await createSupabaseAdmin().auth.admin.signOut(accessToken, "global");
      }
    }
  }

  if (!auth.ok) {
    return NextResponse.json({ authenticated: false });
  }

  // Use candidateJson helper which sets HTTP-only cookies via setCandidateSessionCookies
  return candidateJson(auth, {
    authenticated: true,
    candidate: {
      id: auth.candidate.id,
      email: auth.candidate.email,
      full_name: auth.candidate.full_name,
    },
  });
}