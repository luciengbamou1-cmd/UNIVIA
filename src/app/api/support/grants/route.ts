import { NextResponse, type NextRequest } from "next/server";
import {
  REFRESH_COOKIE,
  requestAccessToken,
  requireAdmin,
  setSessionCookies,
} from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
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
  const value = body as { request_id?: unknown; allow_write?: unknown };
  if (typeof value.request_id !== "string" || typeof value.allow_write !== "boolean") {
    return NextResponse.json({ error: "champs_grant_invalides" }, { status: 400 });
  }

  try {
    const admin = createSupabaseAdmin();
    const { data: supportRequest, error: requestError } = await admin
      .from("support_requests")
      .select("id,requester_id,tenant_key,resource_keys,requested_actions,status")
      .eq("id", value.request_id)
      .maybeSingle();
    if (requestError || !supportRequest) {
      return NextResponse.json({ error: "demande_introuvable" }, { status: 404 });
    }
    if (supportRequest.status !== "approved") {
      return NextResponse.json({ error: "double_approbation_requise" }, { status: 409 });
    }
    if (!supportRequest.requested_actions.includes("read")) {
      return NextResponse.json({ error: "grant_lecture_requis" }, { status: 409 });
    }
    if (value.allow_write && !supportRequest.requested_actions.includes("write")) {
      return NextResponse.json({ error: "ecriture_non_approuvee" }, { status: 409 });
    }
    if (auth.user.role !== "dev" && auth.user.id !== supportRequest.requester_id) {
      return NextResponse.json({ error: "grant_acteur_non_autorise" }, { status: 403 });
    }

    const { data: establishmentApproval } = await admin
      .from("support_approvals")
      .select("id")
      .eq("request_id", supportRequest.id)
      .eq("approval_type", "establishment")
      .maybeSingle();
    const { data: platformApproval } = await admin
      .from("support_approvals")
      .select("id")
      .eq("request_id", supportRequest.id)
      .eq("approval_type", "platform_security")
      .maybeSingle();
    if (!establishmentApproval || !platformApproval) {
      return NextResponse.json({ error: "double_approbation_requise" }, { status: 409 });
    }

    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + 20 * 60 * 1000);
    const allowedActions = value.allow_write
      ? ["read", "write"]
      : ["read"];
    const { data: grantRow, error: grantError } = await admin
      .from("support_grants")
      .insert({
        request_id: supportRequest.id,
        support_user_id: supportRequest.requester_id,
        tenant_key: supportRequest.tenant_key,
        resource_keys: supportRequest.resource_keys,
        allowed_actions: allowedActions,
        allow_write: value.allow_write,
        status: "active",
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .select("id,request_id,tenant_key,resource_keys,allowed_actions,allow_write,status,starts_at,expires_at")
      .single();
    if (grantError || !grantRow) {
      return NextResponse.json({ error: "grant_impossible" }, { status: 500 });
    }

    await admin.from("support_audit_events").insert([
      {
        grant_id: grantRow.id,
        request_id: supportRequest.id,
        actor_id: auth.user.id,
        tenant_key: supportRequest.tenant_key,
        event_type: "SUPPORT_ACCESS_GRANTED",
        resource_key: null,
        action: null,
        reason: "double approval recorded",
      },
      {
        grant_id: grantRow.id,
        request_id: supportRequest.id,
        actor_id: auth.user.id,
        tenant_key: supportRequest.tenant_key,
        event_type: "SUPPORT_SESSION_START",
        resource_key: null,
        action: null,
        reason: null,
      },
    ]);

    const response = NextResponse.json({ grant: grantRow }, { status: 201 });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}
