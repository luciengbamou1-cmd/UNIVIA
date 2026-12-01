import { NextResponse, type NextRequest } from "next/server";
import {
  REFRESH_COOKIE,
  requestAccessToken,
  requireAdmin,
  setSessionCookies,
} from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(
    requestAccessToken(request),
    request.cookies.get(REFRESH_COOKIE)?.value
  );
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const admin = createSupabaseAdmin();
    let query = admin
      .from("support_requests")
      .select("id,tenant_key,reason,resource_keys,requested_actions,status,created_at,updated_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (auth.user.role !== "dev") {
      query = query.eq("requester_id", auth.user.id);
    }
    const { data, error } = await query;
    if (error) return NextResponse.json({ error: "demandes_indisponibles" }, { status: 500 });
    const response = NextResponse.json({ requests: data ?? [] });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}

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
  const value = body as {
    reason?: unknown;
    resource_keys?: unknown;
    requested_actions?: unknown;
  };
  const reason = typeof value.reason === "string" ? value.reason.trim() : "";
  const resourceKeys = Array.isArray(value.resource_keys)
    ? value.resource_keys.filter((item): item is string => typeof item === "string")
      .map((item) => item.trim()).filter(Boolean)
    : [];
  const requestedActions = Array.isArray(value.requested_actions)
    ? value.requested_actions.filter((item): item is string => item === "read" || item === "write")
    : [];
  if (
    reason.length < 3 ||
    reason.length > 500 ||
    resourceKeys.length === 0 ||
    resourceKeys.length > 20 ||
    new Set(resourceKeys).size !== resourceKeys.length ||
    requestedActions.length === 0 ||
    new Set(requestedActions).size !== requestedActions.length
  ) {
    return NextResponse.json({ error: "champs_support_invalides" }, { status: 400 });
  }

  try {
    const admin = createSupabaseAdmin();
    const { data: roleRow, error: roleError } = await admin
      .from("app_user_roles")
      .select("tenant_key,is_active")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (roleError || !roleRow?.is_active || typeof roleRow.tenant_key !== "string" || !roleRow.tenant_key.trim()) {
      return NextResponse.json({ error: "tenant_context_requis" }, { status: 403 });
    }
    const tenantKey = roleRow.tenant_key.trim();

    const { data: requestRow, error: requestError } = await admin
      .from("support_requests")
      .insert({
        requester_id: auth.user.id,
        tenant_key: tenantKey,
        reason,
        resource_keys: resourceKeys,
        requested_actions: requestedActions,
        status: "pending",
      })
      .select("id,tenant_key,reason,resource_keys,requested_actions,status,created_at")
      .single();
    if (requestError || !requestRow) {
      return NextResponse.json({ error: "demande_support_impossible" }, { status: 500 });
    }

    await admin.from("support_audit_events").insert({
      request_id: requestRow.id,
      grant_id: null,
      actor_id: auth.user.id,
      tenant_key: tenantKey,
      event_type: "SUPPORT_REQUESTED",
      resource_key: null,
      action: null,
      reason,
    });

    const response = NextResponse.json({ request: requestRow }, { status: 201 });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}
