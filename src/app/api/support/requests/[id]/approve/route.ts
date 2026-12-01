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
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  const approvalType = (body as { approval_type?: unknown }).approval_type;
  if (approvalType !== "establishment" && approvalType !== "platform_security") {
    return NextResponse.json({ error: "type_approbation_invalide" }, { status: 400 });
  }
  if (approvalType === "establishment" && auth.user.role !== "admin") {
    return NextResponse.json({ error: "approbation_etablissement_requise" }, { status: 403 });
  }
  if (approvalType === "platform_security" && auth.user.role !== "dev") {
    return NextResponse.json({ error: "approbation_securite_requise" }, { status: 403 });
  }

  try {
    const admin = createSupabaseAdmin();
    const { data: supportRequest, error: requestError } = await admin
      .from("support_requests")
      .select("id,requester_id,tenant_key,status")
      .eq("id", id)
      .maybeSingle();
    if (requestError || !supportRequest) {
      return NextResponse.json({ error: "demande_introuvable" }, { status: 404 });
    }
    if (supportRequest.status !== "pending") {
      return NextResponse.json({ error: "transition_support_invalide" }, { status: 409 });
    }
    if (supportRequest.requester_id === auth.user.id) {
      return NextResponse.json({ error: "auto_approbation_interdite" }, { status: 403 });
    }

    if (approvalType === "establishment") {
      const { data: approverRole, error: roleError } = await admin
        .from("app_user_roles")
        .select("tenant_key,is_active")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (
        roleError ||
        !approverRole?.is_active ||
        approverRole.tenant_key !== supportRequest.tenant_key
      ) {
        return NextResponse.json({ error: "approbateur_mauvais_tenant" }, { status: 403 });
      }
    }

    const { error: approvalError } = await admin.from("support_approvals").insert({
      request_id: id,
      approval_type: approvalType,
      approver_id: auth.user.id,
      approver_role: auth.user.role,
      approved_at: new Date().toISOString(),
    });
    if (approvalError) {
      return NextResponse.json({ error: "approbation_impossible" }, { status: 409 });
    }

    const { count } = await admin
      .from("support_approvals")
      .select("id", { count: "exact", head: true })
      .eq("request_id", id);
    if (count === 2) {
      await admin.from("support_requests").update({
        status: "approved",
        updated_at: new Date().toISOString(),
      }).eq("id", id);
    }

    const response = NextResponse.json({ ok: true, approval_type: approvalType });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  } catch {
    return NextResponse.json({ error: "configuration_support_indisponible" }, { status: 503 });
  }
}
