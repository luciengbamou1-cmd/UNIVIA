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

test("grant actif, tenant, ressource et lecture sont acceptés", () => {
  assert.deepEqual(
    evaluateSupportGrant(grant(), "support-user", "tenant-a", "students", "read", now),
    { ok: true }
  );
});

test("absence et révocation refusent immédiatement", () => {
  assert.equal(evaluateSupportGrant(null, "support-user", "tenant-a", "students", "read", now).ok, false);
  assert.equal(evaluateSupportGrant(grant({ revoked_at: now.toISOString() }), "support-user", "tenant-a", "students", "read", now).reason, "grant_revoque");
});

test("expiration, mauvais tenant, ressource et utilisateur sont refusés", () => {
  assert.equal(evaluateSupportGrant(grant(), "support-user", "tenant-a", "students", "read", new Date("2026-12-01T12:10:00Z")).reason, "grant_expire");
  assert.equal(evaluateSupportGrant(grant(), "support-user", "tenant-b", "students", "read", now).reason, "tenant_invalide");
  assert.equal(evaluateSupportGrant(grant(), "support-user", "tenant-a", "courses", "read", now).reason, "ressource_hors_perimetre");
  assert.equal(evaluateSupportGrant(grant(), "other-user", "tenant-a", "students", "read", now).reason, "grant_invalide");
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
  const result = evaluateSupportGrant(grant({
    starts_at: "2026-12-01T11:00:00Z",
    expires_at: "2026-12-01T12:10:00Z",
  }), "support-user", "tenant-a", "students", "read", now);
  assert.deepEqual(result, { ok: false, reason: "grant_invalide" });
});

test("un grant scheduled ou terminé n'autorise pas l'accès", () => {
  assert.equal(evaluateSupportGrant(grant({ status: "scheduled" }), "support-user", "tenant-a", "students", "read", now).reason, "grant_invalide");
  assert.equal(evaluateSupportGrant(grant({ status: "ended" }), "support-user", "tenant-a", "students", "read", now).reason, "grant_invalide");
});
