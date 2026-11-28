import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE, requestAccessToken, requireAdmin, createServerSupabase, setSessionCookies } from "@/lib/auth";
import { applyRateLimit } from "@/lib/rate-limit";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: NextRequest, context: Context) {
  const accessToken = requestAccessToken(request);
  const auth = await requireAdmin(accessToken, request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const rateLimit = applyRateLimit(request, { max: 60, windowMs: 60_000, keyPrefix: "api:teacher-activity-validation" });
  if (!rateLimit.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "identifiant_invalide" }, { status: 400 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "corps_invalide" }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      (payload as { validated?: unknown }).validated !== true) {
    return NextResponse.json({ error: "validation_requise" }, { status: 400 });
  }

  const supabase = createServerSupabase(auth.session?.access_token ?? accessToken);
  const { data: activity, error: activityError } = await supabase.from("teacher_activities")
    .select("id,teacher_id,activity_date,validated").eq("id", id).maybeSingle();
  if (activityError) return NextResponse.json({ error: "activite_indisponible" }, { status: 500 });
  if (!activity) return NextResponse.json({ error: "activite_introuvable" }, { status: 404 });
  if (activity.validated) return NextResponse.json({ error: "activite_deja_validee" }, { status: 409 });

  const { data: payroll, error: payrollError } = await supabase.from("teacher_payrolls")
    .select("id").eq("teacher_id", activity.teacher_id)
    .eq("month_start", `${activity.activity_date.slice(0, 7)}-01`).maybeSingle();
  if (payrollError) return NextResponse.json({ error: "paie_indisponible" }, { status: 500 });
  if (payroll) return NextResponse.json({ error: "paie_deja_finalisee" }, { status: 409 });

  const { data, error } = await supabase.from("teacher_activities").update({
    validated: true, validated_at: new Date().toISOString(), validated_by: auth.user.id,
    updated_at: new Date().toISOString(),
  }).eq("id", id).eq("validated", false)
    .select("id,teacher_id,activity_date,subject,classe_id,hours,note,validated,validated_at,created_at").maybeSingle();
  if (error?.code === "23514") return NextResponse.json({ error: "paie_deja_finalisee" }, { status: 409 });
  if (error) return NextResponse.json({ error: "validation_activite_impossible" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "activite_deja_validee" }, { status: 409 });
  const response = NextResponse.json({ activity: data });
  if (auth.session) setSessionCookies(response, auth.session);
  return response;
}
