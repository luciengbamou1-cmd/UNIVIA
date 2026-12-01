import "server-only";

import { createServerSupabase } from "@/lib/auth";
import { accountHomePath } from "@/lib/redirect";
import { resolveSchoolMembership } from "@/lib/school-membership-policy";

export type SignedInRole = "admin" | "dev" | "director" | "accountant" | "registrar" | "teacher";
export type SignedInAccount = {
  user: { id: string; email: string | null };
  role: SignedInRole;
  school: { id: string; name: string; slug: string } | null;
  teacherId: string | null;
  session?: { access_token: string; refresh_token: string };
};

export async function resolveSignedInAccount(
  accessToken: string,
  refreshToken?: string | null
): Promise<SignedInAccount | null> {
  let effectiveToken = accessToken;
  let session: SignedInAccount["session"];
  let supabase = createServerSupabase(effectiveToken);
  const initialAuth = await supabase.auth.getUser(effectiveToken);
  let user = initialAuth.data?.user ?? null;
  let authError = initialAuth.error;

  if ((authError || !user) && refreshToken) {
    const refreshed = await supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (!refreshed.error && refreshed.data.session && refreshed.data.user) {
      session = {
        access_token: refreshed.data.session.access_token,
        refresh_token: refreshed.data.session.refresh_token,
      };
      effectiveToken = session.access_token;
      supabase = createServerSupabase(effectiveToken);
      user = refreshed.data.user;
      authError = null;
    }
  }
  if (authError || !user) return null;

  // These independent authorization reads can run concurrently after the
  // Auth identity has been verified. Keep both results fail-closed below.
  const [platformRoleResult, membershipResult] = await Promise.all([
    supabase
      .from("app_user_roles")
      .select("role,is_active")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("school_memberships")
      .select("school_id,role,status,teacher_id")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  const { data: platformRole, error: platformRoleError } = platformRoleResult;
  const { data: membershipData, error: membershipError } = membershipResult;
  if (platformRoleError) return null;

  const resolution = resolveSchoolMembership({
    platformRole: platformRole?.role ?? null,
    platformRoleActive: platformRole?.is_active === true,
    membership: membershipData ?? null,
    membershipErrorCode: membershipError?.code ?? null,
  });

  // DEV remains a platform principal and never receives a school membership.
  if (resolution.kind === "platform_dev") {
    return {
      user: { id: user.id, email: user.email ?? null },
      role: "dev",
      school: null,
      teacherId: null,
      session,
    };
  }

  // Legacy ADMIN access is allowed only while the membership table is absent.
  if (resolution.kind === "legacy_admin") {
    return {
      user: { id: user.id, email: user.email ?? null },
      role: "admin",
      school: null,
      teacherId: null,
      session,
    };
  }

  if (resolution.kind !== "school_member") return null;
  const membership = resolution.membership;

  const { data: school, error: schoolError } = await supabase.from("schools")
    .select("id,name,slug")
    .eq("id", membership.school_id)
    .eq("status", "active")
    .maybeSingle();
  if (schoolError || !school) return null;

  return {
    user: { id: user.id, email: user.email ?? null },
    role: membership.role as SignedInRole,
    school,
    teacherId: membership.teacher_id ?? null,
    session,
  };
}

export function accountHome(account: SignedInAccount): string {
  return accountHomePath(account.role, account.school?.slug ?? null);
}
