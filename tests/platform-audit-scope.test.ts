import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parsePlatformAuditScope } from "../src/lib/platform-audit-scope.ts";

test("platform audit scope must be explicit and cannot select a school", () => {
  assert.equal(parsePlatformAuditScope(new URLSearchParams("scope=platform")), "platform");
  assert.equal(parsePlatformAuditScope(new URLSearchParams()), null);
  assert.equal(parsePlatformAuditScope(new URLSearchParams("scope=school")), null);
  assert.equal(parsePlatformAuditScope(new URLSearchParams("scope=platform&schoolId=school-a")), null);
  assert.equal(parsePlatformAuditScope(new URLSearchParams("scope=platform&school_id=school-a")), null);
  assert.equal(parsePlatformAuditScope(new URLSearchParams("scope=platform&scope=school")), null);
});

test("platform audit reads only platform-scoped, non-sensitive event fields", () => {
  const route = readFileSync("src/app/api/admin/audit/route.ts", "utf8");
  const getStart = route.indexOf("export async function GET(");
  const postStart = route.indexOf("export async function POST(");
  assert.notEqual(getStart, -1);
  assert.notEqual(postStart, -1);
  const getHandler = route.slice(getStart, postStart);

  assert.match(getHandler, /requirePlatformDev/);
  assert.match(getHandler, /parsePlatformAuditScope\(params\)/);
  assert.match(getHandler, /\.is\("school_id", null\)/);
  assert.match(
    getHandler,
    /\.select\(\s*"id,actor_id,actor_role,action,entity_table,entity_id,created_at"/
  );
  assert.doesNotMatch(
    getHandler,
    /old_data|new_data|reason|ip_address|user_agent|correlation_id/
  );
});

test("platform audit clients request the explicit platform scope", () => {
  const managementView = readFileSync("src/components/dashboard/ManagementViews.tsx", "utf8");
  const activityView = readFileSync("src/components/platform/PlatformActivityManager.tsx", "utf8");

  assert.match(managementView, /scope:\s*"platform"/);
  assert.match(activityView, /scope:\s*"platform"/);
});

test("platform school overview scopes its audit feed to platform events", () => {
  const page = readFileSync("src/app/platform/schools/page.tsx", "utf8");
  const auditQuery = page.slice(page.indexOf('from("audit_logs")'));

  assert.match(auditQuery, /\.is\("school_id", null\)/);
});
