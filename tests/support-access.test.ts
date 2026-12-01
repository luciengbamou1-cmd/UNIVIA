import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateSupportGrant, type SupportGrantState } from "../src/lib/support-access.ts";

const now = new Date("2026-12-01T12:00:00Z");

function grant(overrides: Partial<SupportGrantState> = {}): SupportGrantState {
  return {
    id: "grant-1",
    request_id: "request-1",
    support_user_id: "support-user",
    tenant_key: "tenant-a",
    resource_keys: ["students"],
    allowed_actions: ["read"],
    allow_write: false,
    status: "active",
    starts_at: "2026-12-01T11:50:00Z",
    expires_at: "2026-12-01T12:10:00Z",
    revoked_at: null,
    ...overrides,
  };
}

function rejectionReason(result: ReturnType<typeof evaluateSupportGrant>) {
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("Résultat de grant inattendu");
  return result.reason;
}

test("grant actif, tenant, ressource et lecture sont acceptés", () => {
  assert.deepEqual(
    evaluateSupportGrant(grant(), "support-user", "tenant-a", "students", "read", now),
    { ok: true }
  );
});

test("absence et révocation refusent immédiatement", () => {
  assert.equal(evaluateSupportGrant(null, "support-user", "tenant-a", "students", "read", now).ok, false);
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant({ revoked_at: now.toISOString() }), "support-user", "tenant-a", "students", "read", now)),
    "grant_revoque"
  );
});

test("expiration, mauvais tenant, ressource et utilisateur sont refusés", () => {
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant(), "support-user", "tenant-a", "students", "read", new Date("2026-12-01T12:10:00Z"))),
    "grant_expire"
  );
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant(), "support-user", "tenant-b", "students", "read", now)),
    "tenant_invalide"
  );
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant(), "support-user", "tenant-a", "courses", "read", now)),
    "ressource_hors_perimetre"
  );
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant(), "other-user", "tenant-a", "students", "read", now)),
    "grant_invalide"
  );
});

test("aucune écriture sans grant distinct", () => {
  const result = evaluateSupportGrant(grant(), "support-user", "tenant-a", "students", "write", now);
  assert.deepEqual(result, { ok: false, reason: "action_interdite" });
});

test("une écriture explicite doit avoir allow_write et une action autorisée", () => {
  assert.deepEqual(
    evaluateSupportGrant(grant({
      allowed_actions: ["read", "write"],
      allow_write: true,
    }), "support-user", "tenant-a", "students", "write", now),
    { ok: true }
  );
});

test("la durée serveur ne peut pas dépasser vingt minutes", () => {
  assert.equal(
    rejectionReason(evaluateSupportGrant(grant({
      starts_at: "2026-12-01T11:00:00Z",
      expires_at: "2026-12-01T12:10:00Z",
    }), "support-user", "tenant-a", "students", "read", now)),
    "grant_invalide"
  );
});

test("un grant scheduled ou terminé n'autorise pas l'accès", () => {
  assert.equal(rejectionReason(evaluateSupportGrant(grant({ status: "scheduled" }), "support-user", "tenant-a", "students", "read", now)), "grant_invalide");
  assert.equal(rejectionReason(evaluateSupportGrant(grant({ status: "ended" }), "support-user", "tenant-a", "students", "read", now)), "grant_invalide");
});
