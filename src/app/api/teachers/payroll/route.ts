import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE, requestAccessToken, requireAdmin, createServerSupabase, setSessionCookies } from "@/lib/auth";
import { calculateTeacherPayroll, isPayrollMonth } from "@/lib/teacher-payroll";
import { applyRateLimit } from "@/lib/rate-limit";
import { schoolInstant } from "@/lib/time";

function payrollMonth(request: NextRequest): string {
  return request.nextUrl.searchParams.get("month") ?? schoolInstant().jour.slice(0, 7);
}

export async function GET(request: NextRequest) {
  const accessToken = requestAccessToken(request);
  const auth = await requireAdmin(accessToken, request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const rateLimit = applyRateLimit(request, { max: 60, windowMs: 60_000, keyPrefix: "api:teacher-payroll" });
  if (!rateLimit.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  const month = payrollMonth(request);
  const currentMonth = schoolInstant().jour.slice(0, 7);
  if (!isPayrollMonth(month) || month > currentMonth) {
    return NextResponse.json({ error: "mois_invalide" }, { status: 400 });
  }
  const includeDemo = auth.user.role === "dev" && request.nextUrl.searchParams.get("demo") === "1";
  const monthStart = `${month}-01`;
  const nextMonth = new Date(`${monthStart}T00:00:00.000Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const supabase = createServerSupabase(auth.session?.access_token ?? accessToken);

  const { data: finalizedRows, error: finalizedError } = await supabase.from("teacher_payrolls")
    .select("teacher_id,teacher_name,total_hours,hourly_rate_gnf,salary_gnf,finalized_at")
    .eq("month_start", monthStart).eq("is_demo", includeDemo)
    .order("teacher_name");
  if (finalizedError) return NextResponse.json({ error: "paie_indisponible" }, { status: 500 });
  if (finalizedRows?.length) {
    const response = NextResponse.json({ month, finalized: true, rows: finalizedRows });
    if (auth.session) setSessionCookies(response, auth.session);
    return response;
  }

  const [{ data: teachers, error: teachersError }, { data: activities, error: activitiesError }] = await Promise.all([
    supabase.from("teachers")
      .select("id,nom,prenom,hourly_rate_gnf")
      .eq("is_demo", includeDemo).order("nom"),
    supabase.from("teacher_activities")
      .select("teacher_id,activity_date,hours,validated")
      .eq("is_demo", includeDemo).eq("validated", true)
      .gte("activity_date", monthStart).lt("activity_date", nextMonth.toISOString().slice(0, 10)),
  ]);
  if (teachersError || activitiesError) return NextResponse.json({ error: "paie_indisponible" }, { status: 500 });
  const rows = calculateTeacherPayroll(teachers ?? [], activities ?? [], month);
  const response = NextResponse.json({ month, finalized: false, rows });
  if (auth.session) setSessionCookies(response, auth.session);
  return response;
}

export async function POST(request: NextRequest) {
  const accessToken = requestAccessToken(request);
  const auth = await requireAdmin(accessToken, request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const rateLimit = applyRateLimit(request, { max: 10, windowMs: 60_000, keyPrefix: "api:teacher-payroll-finalize" });
  if (!rateLimit.allowed) return NextResponse.json({ error: "trop_de_requetes" }, { status: 429 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "corps_invalide" }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      typeof (payload as { month?: unknown }).month !== "string") {
    return NextResponse.json({ error: "corps_invalide" }, { status: 400 });
  }
  const month = (payload as { month: string }).month;
  const currentMonth = schoolInstant().jour.slice(0, 7);
  if (!isPayrollMonth(month) || month >= currentMonth) {
    return NextResponse.json({ error: "mois_non_clos" }, { status: 400 });
  }
  const includeDemo = auth.user.role === "dev" && (payload as { is_demo?: unknown }).is_demo === true;
  const monthStart = `${month}-01`;
  const nextMonth = new Date(`${monthStart}T00:00:00.000Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const supabase = createServerSupabase(auth.session?.access_token ?? accessToken);
  const [{ data: teachers, error: teachersError }, { data: activities, error: activitiesError }] = await Promise.all([
    supabase.from("teachers")
      .select("id,nom,prenom,hourly_rate_gnf")
      .eq("is_demo", includeDemo).order("nom"),
    supabase.from("teacher_activities")
      .select("teacher_id,activity_date,hours,validated")
      .eq("is_demo", includeDemo).eq("validated", true)
      .gte("activity_date", monthStart).lt("activity_date", nextMonth.toISOString().slice(0, 10)),
  ]);
  if (teachersError || activitiesError) return NextResponse.json({ error: "paie_indisponible" }, { status: 500 });
  if (!teachers?.length) return NextResponse.json({ error: "aucun_enseignant" }, { status: 409 });

  const rows = calculateTeacherPayroll(teachers, activities ?? [], month);
  const { data, error } = await supabase.from("teacher_payrolls").insert(rows.map((row) => ({
    teacher_id: row.teacher_id,
    teacher_name: row.teacher_name,
    month_start: monthStart,
    total_hours: row.total_hours,
    hourly_rate_gnf: row.hourly_rate_gnf,
    salary_gnf: row.salary_gnf,
    is_demo: includeDemo,
    finalized_by: auth.user.id,
  }))).select("teacher_id,teacher_name,total_hours,hourly_rate_gnf,salary_gnf,finalized_at");
  if (error) {
    const alreadyFinalized = error.code === "23505";
    return NextResponse.json({ error: alreadyFinalized ? "paie_deja_finalisee" : "finalisation_paie_impossible" }, { status: alreadyFinalized ? 409 : 500 });
  }
  const response = NextResponse.json({ month, finalized: true, rows: data ?? [] }, { status: 201 });
  if (auth.session) setSessionCookies(response, auth.session);
  return response;
}
