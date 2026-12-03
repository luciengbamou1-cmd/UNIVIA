import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/auth";

/**
 * GET /api/admissions/candidates/auth/session
 * Récupère la session candidat courante.
 * Utilisé pour vérifier l'authentification côté client.
 */
export async function GET(request: NextRequest) {
  const refreshToken = request.cookies.get("sb-candidate-refresh-token")?.value;
  let accessToken = request.cookies.get("sb-candidate-access-token")?.value;

  const supabase = createServerSupabase(accessToken);

  // Essayer de rafraîchir la session si access token expiré
  let session = null;
  if (accessToken) {
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (!error && user) {
      session = { user };
    }
  }

  if ((!session || !session.user) && refreshToken) {
    const { data: refreshed, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (!error && refreshed.session) {
      accessToken = refreshed.session.access_token;
      session = { user: refreshed.session.user };
    }
  }

  if (!session?.user) {
    return NextResponse.json({ authenticated: false });
  }

  const supabaseAdmin = createServerSupabase(accessToken);

  // Récupérer le profil candidat
  const { data: candidate, error: candidateError } = await supabaseAdmin.from("candidates")
    .select("id,email,full_name,phone,date_of_birth,nationality,is_active,email_confirmed_at,created_at")
    .eq("id", session.user.id)
    .maybeSingle();

  if (candidateError || !candidate || !candidate.is_active) {
    return NextResponse.json({ authenticated: false });
  }

  if (!accessToken) {
    return NextResponse.json({ authenticated: false });
  }

  const response = NextResponse.json({
    authenticated: true,
    candidate: candidate,
    session: { access_token: accessToken, refresh_token: refreshToken },
  });

  response.cookies.set("sb-candidate-access-token", accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 15,
    path: "/",
  });

  return response;
}