import { NextResponse, type NextRequest } from "next/server";
import {
  REFRESH_COOKIE,
  requestAccessToken,
  requireAdmin,
  setSessionCookies,
} from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(
    requestAccessToken(request),
    request.cookies.get(REFRESH_COOKIE)?.value
  );
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  try {
    const admin = createSupabaseAdmin();
    const { data: grantRow, error: grantError } = await admin
      .from("support_grants")
      .select("id,request_id,tenant_key,support_user_id,status,revoked_at")
      .eq("id", id)
      .maybeSingle();
    if (grantError || !grantRow) {
      return NextResponse.json({ error: "grant_introuvable" }, { status: 404 });
    }
    if (grantRow.status === "revoked") {
      return NextResponse.json({ error: "grant_deja_revoque" }, { status: 409 });
    }
    if (auth.user.role !== "dev" && auth.user.id !== grantRow.support_user_id) {
      return NextResponse.json({ error: "revocation_non_autorisee" }, { status: 403 });
    }

    const revokedAt = new Date().toISOString();
    const { error: revokeError } = await admin
      .from("support_grants")
      .update({ status: "revoked", revoked_at: revokedAt })
      .eq("id", id);
    if (revokeError) {
      return NextResponse.json({ error: "revocation_impossible" }, { status: 500 });
    }

    await admin.from("support_audit_events").insert({
      grant_id: id,
      request_id: grantRow.request_id,
      actor_id: auth.user.id,
      tenant_key: grantRow.tenant_key,
      event_type: "SUPPORT_ACCESS_REVOKED",
      resource_key: null,
      action: null,
      reason: "revoked by authorized server request",
    });

    const response = NextResponse.json({ ok: true, revoked_at: revokedAt });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}
