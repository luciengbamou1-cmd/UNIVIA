import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE, requestAccessToken, requireAdmin, createServerSupabase, setSessionCookies } from "@/lib/auth";
import { isIsoDate } from "@/lib/dashboard";
import { applyRateLimit } from "@/lib/rate-limit";
import { schoolInstant } from "@/lib/time";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, context: Context) {
  const accessToken = requestAccessToken(request);
  const auth = await requireAdmin(accessToken, request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const rateLimit = applyRateLimit(request, { max: 60, windowMs: 60_000, keyPrefix: "api:teacher-activities" });
  if (!rateLimit.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "identifiant_invalide" }, { status: 400 });
  const includeDemo = auth.user.role === "dev" && request.nextUrl.searchParams.get("demo") === "1";
  const supabase = createServerSupabase(auth.session?.access_token ?? accessToken);
  const { data: teacher, error: teacherError } = await supabase.from("teachers")
    .select("id").eq("id", id).eq("is_demo", includeDemo).maybeSingle();
  if (teacherError) return NextResponse.json({ error: "enseignant_indisponible" }, { status: 500 });
  if (!teacher) return NextResponse.json({ error: "enseignant_introuvable" }, { status: 404 });

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? 1));
  const perPage = Math.max(1, Math.min(100, Number(request.nextUrl.searchParams.get("perPage") ?? 50)));
  if (!Number.isInteger(page) || !Number.isInteger(perPage)) {
    return NextResponse.json({ error: "parametre_invalide" }, { status: 400 });
  }
  const { data, error, count } = await supabase.from("teacher_activities")
    .select("id,teacher_id,activity_date,subject,classe_id,hours,note,validated,validated_at,created_at,classes(nom)", { count: "exact" })
    .eq("teacher_id", id).eq("is_demo", includeDemo)
    .order("activity_date", { ascending: false }).order("created_at", { ascending: false })
    .range((page - 1) * perPage, page * perPage - 1);
  if (error) return NextResponse.json({ error: "historique_activites_indisponible" }, { status: 500 });
  const response = NextResponse.json({ activities: data ?? [], page, perPage, total: count ?? 0 });
  if (auth.session) setSessionCookies(response, auth.session);
  return response;
}

export async function POST(request: NextRequest, context: Context) {
  const accessToken = requestAccessToken(request);
  const auth = await requireAdmin(accessToken, request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const rateLimit = applyRateLimit(request, { max: 60, windowMs: 60_000, keyPrefix: "api:teacher-activities-write" });
  if (!rateLimit.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "identifiant_invalide" }, { status: 400 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "corps_invalide" }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;
  const date = typeof body.activity_date === "string" ? body.activity_date : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const hours = body.hours;
  const note = body.note === undefined || body.note === "" ? null
    : typeof body.note === "string" && body.note.trim().length <= 500 ? body.note.trim() : undefined;
  const classeId = body.classe_id === undefined || body.classe_id === "" ? null
    : typeof body.classe_id === "string" ? body.classe_id : undefined;
  if (!isIsoDate(date) || date > schoolInstant().jour ||
      !subject || subject.length > 120 ||
      typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0 || hours > 24 ||
      Math.abs(hours * 100 - Math.round(hours * 100)) > 1e-8 || note === undefined ||
      (classeId !== null && (classeId === undefined || !UUID.test(classeId)))) {
    return NextResponse.json({ error: "champs_activite_invalides" }, { status: 400 });
  }

  const includeDemo = auth.user.role === "dev" && body.is_demo === true;
  const supabase = createServerSupabase(auth.session?.access_token ?? accessToken);
  const { data: teacher, error: teacherError } = await supabase.from("teachers")
    .select("id,is_demo,archived_at").eq("id", id).eq("is_demo", includeDemo).maybeSingle();
  if (teacherError) return NextResponse.json({ error: "enseignant_indisponible" }, { status: 500 });
  if (!teacher || teacher.archived_at) return NextResponse.json({ error: "enseignant_introuvable" }, { status: 404 });

  if (classeId) {
    const { data: classroom, error: classError } = await supabase.from("classes")
      .select("id,is_demo").eq("id", classeId).eq("is_demo", includeDemo).is("archived_at", null).maybeSingle();
    if (classError) return NextResponse.json({ error: "classe_indisponible" }, { status: 500 });
    if (!classroom) return NextResponse.json({ error: "classe_invalide" }, { status: 400 });
  }

  const monthStart = `${date.slice(0, 7)}-01`;
  const { data: payroll, error: payrollError } = await supabase.from("teacher_payrolls")
    .select("id").eq("teacher_id", id).eq("month_start", monthStart).maybeSingle();
  if (payrollError) return NextResponse.json({ error: "paie_indisponible" }, { status: 500 });
  if (payroll) return NextResponse.json({ error: "paie_deja_finalisee" }, { status: 409 });

  const { data, error } = await supabase.from("teacher_activities").insert({
    teacher_id: id, activity_date: date, subject, classe_id: classeId, hours, note,
    is_demo: includeDemo, created_by: auth.user.id,
  }).select("id,teacher_id,activity_date,subject,classe_id,hours,note,validated,validated_at,created_at").single();
  if (error?.code === "23514") return NextResponse.json({ error: "paie_deja_finalisee" }, { status: 409 });
  if (error) return NextResponse.json({ error: "enregistrement_activite_impossible" }, { status: 500 });
  const response = NextResponse.json({ activity: data }, { status: 201 });
  if (auth.session) setSessionCookies(response, auth.session);
  return response;
}
