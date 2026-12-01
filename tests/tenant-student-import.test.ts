import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("src/app/api/schools/[slug]/students/import/route.ts", "utf8");

test("tenant student import resolves membership and checks academic_write", () => {
  assert.match(source, /resolveSchoolAccess/);
  assert.match(source, /roleCanAccess\(access\.role,\s*"academic_write"\)/);
});

test("preview mode validates without inserting", () => {
  assert.match(source, /body\.mode === "preview"/);
  assert.match(source, /preview:\s*true/);
  assert.match(source, /\.insert\(normalized\)/);
});

test("class and existing-student checks are constrained to the authenticated tenant", () => {
  assert.equal((source.match(/\.eq\("school_id", access\.school\.id\)/g) || []).length, 2);
  assert.match(source, /\.eq\("is_demo", access\.school\.is_demo\)/);
});

test("tenant and demo flags are derived from server context, not request fields", () => {
  assert.match(source, /school_id:\s*access\.school\.id/);
  assert.match(source, /is_demo:\s*access\.school\.is_demo/);
  assert.doesNotMatch(source, /body\.(school_id|is_demo|demo)/);
});

test("import has a bounded batch size and rejects duplicate codes before insert", () => {
  assert.match(source, /MAX_ROWS\s*=\s*500/);
  assert.match(source, /doublon_dans_le_fichier/);
  assert.match(source, /matricule_deja_existant/);
});
