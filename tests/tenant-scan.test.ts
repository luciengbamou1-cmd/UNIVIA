import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

test("tenant scan endpoints resolve membership from the requested school slug", () => {
  const context = read("src/app/api/schools/[slug]/scan/context/route.ts");
  const scan = read("src/app/api/schools/[slug]/scan/route.ts");
  const dashboard = read("src/app/api/schools/[slug]/scan/dashboard/route.ts");

  for (const source of [context, scan, dashboard]) {
    assert.match(source, /resolveSchoolAccess/);
    assert.match(source, /access\.school\.id/);
    assert.match(source, /access\.school\.is_demo/);
  }
});

test("tenant QR writes include the authenticated school, actor and scan source", () => {
  const scan = read("src/app/api/schools/[slug]/scan/route.ts");
  assert.match(scan, /school_id:\s*access\.school\.id/);
  assert.match(scan, /updated_by:\s*access\.userId/);
  assert.match(scan, /source:\s*"scan"/);
  assert.match(scan, /selectCourse/);
  assert.match(scan, /teacher_id/);
  assert.match(scan, /error:\s*"doublon"/);
});

test("tenant scanner context rejects roles outside academic operations", () => {
  const context = read("src/app/api/schools/[slug]/scan/context/route.ts");
  const scan = read("src/app/api/schools/[slug]/scan/route.ts");
  assert.match(context, /dev.*director.*admin.*registrar.*teacher/);
  assert.match(scan, /ROLES\.has\(access\.role\)/);
  assert.match(scan, /\.eq\("teacher_id", access\.teacherId!\)/);
});

test("PWA scanner resolves account context before tenant operations and fails closed", () => {
  const client = read("public/scanner/lib/api.js");
  assert.match(client, /\/api\/auth\/context/);
  assert.match(client, /\/api\/schools\//);
  assert.match(client, /tenant_context_unavailable/);
  assert.match(client, /if\s*\(!tenantSlug\)\s*return null/);
  assert.doesNotMatch(client, /tenantSlug\s*\?[\s\S]{0,300}:\s*url/);
});

test("mobile queue replay requires an origin tied to the authenticated account and school", () => {
  const api = read("mobile/src/services/api.ts");
  const queue = read("mobile/src/lib/queue.ts");
  const store = read("mobile/src/store/scan.ts");
  assert.match(api, /user\?: \{ id\?: unknown \}/);
  assert.match(api, /school\?: \{ slug\?: unknown \}/);
  assert.match(api, /contextUserId/);
  assert.match(api, /identiteScannerCourante/);
  assert.match(api, /item\.origin\.userId !== identity\.userId/);
  assert.match(api, /item\.origin\.schoolSlug !== identity\.schoolSlug/);
  assert.match(queue, /etat: "quarantaine"/);
  assert.match(queue, /Origine du compte\/établissement inconnue/);
  assert.match(store, /nouvelleEntree\(uid\(\),[\s\S]*?origin\)/);
});

test("PWA scan queue binds each offline entry and quarantines legacy or foreign origins", () => {
  const client = read("public/scanner/lib/api.js");
  assert.match(client, /tenantUserId/);
  assert.match(client, /schoolSlug: tenantSlug/);
  assert.match(client, /userId: tenantUserId/);
  assert.match(client, /item\.schoolSlug !== tenantSlug/);
  assert.match(client, /item\.userId !== tenantUserId/);
  assert.match(client, /state = "quarantined"/);
});
