export type SupportGrantState = {
  id: string;
  request_id: string;
  support_user_id: string;
  tenant_key: string;
  resource_keys: string[];
  allowed_actions: string[];
  allow_write: boolean;
  status: "scheduled" | "active" | "expired" | "revoked" | "ended";
  starts_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
};

export type SupportGrantResult =
  | { ok: true }
  | { ok: false; reason: "grant_absent" | "grant_invalide" | "grant_expire" | "grant_revoque" | "tenant_invalide" | "ressource_hors_perimetre" | "action_interdite" };

export function evaluateSupportGrant(
  grant: SupportGrantState | null,
  userId: string,
  tenantKey: string,
  resourceKey: string,
  action: "read" | "write",
  now: Date = new Date()
): SupportGrantResult {
  if (!grant) return { ok: false, reason: "grant_absent" };
  if (grant.support_user_id !== userId) return { ok: false, reason: "grant_invalide" };
  if (grant.status === "revoked" || grant.revoked_at) {
    return { ok: false, reason: "grant_revoque" };
  }
  if (grant.status !== "active") return { ok: false, reason: "grant_invalide" };
  if (grant.tenant_key !== tenantKey) return { ok: false, reason: "tenant_invalide" };
  if (!grant.resource_keys.includes(resourceKey)) {
    return { ok: false, reason: "ressource_hors_perimetre" };
  }
  if (!grant.allowed_actions.includes(action)) {
    return { ok: false, reason: "action_interdite" };
  }
  if (action === "write" && !grant.allow_write) {
    return { ok: false, reason: "action_interdite" };
  }
  if (!grant.starts_at || !grant.expires_at) return { ok: false, reason: "grant_invalide" };
  const startsAt = new Date(grant.starts_at).getTime();
  const expiresAt = new Date(grant.expires_at).getTime();
  const timestamp = now.getTime();
  if (!Number.isFinite(startsAt) || !Number.isFinite(expiresAt)) {
    return { ok: false, reason: "grant_invalide" };
  }
  if (timestamp < startsAt) return { ok: false, reason: "grant_invalide" };
  if (timestamp >= expiresAt) return { ok: false, reason: "grant_expire" };
  if (expiresAt - startsAt > 20 * 60 * 1000) {
    return { ok: false, reason: "grant_invalide" };
  }
  return { ok: true };
}
