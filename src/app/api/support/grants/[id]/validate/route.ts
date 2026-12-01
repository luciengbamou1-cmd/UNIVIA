import { NextResponse, type NextRequest } from "next/server";
import {
  REFRESH_COOKIE,
  requestAccessToken,
  requireAdmin,
  setSessionCookies,
} from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { evaluateSupportGrant } from "@/lib/support-access";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(
    requestAccessToken(request),
    request.cookies.get(REFRESH_COOKIE)?.value
  );
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  const value = body as {
    tenant_key?: unknown;
    resource_key?: unknown;
    action?: unknown;
  };
  if (
    typeof value.tenant_key !== "string" ||
    typeof value.resource_key !== "string" ||
    (value.action !== "read" && value.action !== "write")
  ) {
    return NextResponse.json({ error: "champs_validation_invalides" }, { status: 400 });
  }

  const { id } = await context.params;
  try {
    const admin = createSupabaseAdmin();
    const { data: grantRow, error: grantError } = await admin
      .from("support_grants")
      .select("id,request_id,support_user_id,tenant_key,resource_keys,allowed_actions,allow_write,status,starts_at,expires_at,revoked_at")
      .eq("id", id)
      .maybeSingle();
    if (grantError) {
      return NextResponse.json({ error: "validation_support_indisponible" }, { status: 500 });
    }
    if (!grantRow) {
      return NextResponse.json({ error: "grant_absent" }, { status: 403 });
    }

    const result = evaluateSupportGrant(
      grantRow,
      auth.user.id,
      value.tenant_key,
      value.resource_key,
      value.action
    );
    if (!result.ok) {
      if (grantRow) {
        await admin.from("support_audit_events").insert({
          grant_id: grantRow.id,
          request_id: grantRow.request_id,
          actor_id: auth.user.id,
          tenant_key: grantRow.tenant_key,
          event_type: "SUPPORT_TRANSITION_REJECTED",
          resource_key: value.resource_key,
          action: value.action,
          reason: result.reason,
        });
      }
      return NextResponse.json({ error: result.reason }, { status: 403 });
    }

    await admin.from("support_audit_events").insert({
      grant_id: grantRow.id,
      request_id: grantRow.request_id,
      actor_id: auth.user.id,
      tenant_key: grantRow.tenant_key,
      event_type: "SUPPORT_ACCESS_GRANTED",
      resource_key: value.resource_key,
      action: value.action,
      reason: null,
    });

    const response = NextResponse.json({ ok: true });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}
