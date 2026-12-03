import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canDecideAdmission,
  canTransitionAdmission,
  getAdmissionTransitions,
  isAdmissionStatus,
} from "../src/lib/admissions-workflow.ts";

test("only the school director can accept or reject an application", () => {
  assert.equal(canDecideAdmission("director"), true);
  for (const role of ["admissions", "admin", "registrar", "dev"]) {
    assert.equal(canDecideAdmission(role), false);
  }
  assert.equal(canTransitionAdmission("under_review", "accepted", false), false);
  assert.equal(canTransitionAdmission("under_review", "rejected", false), false);
  assert.equal(canTransitionAdmission("under_review", "accepted", true), true);
  assert.equal(canTransitionAdmission("under_review", "rejected", true), true);
});

test("admissions staff retain only the non-final transitions for each status", () => {
  assert.deepEqual(
    getAdmissionTransitions("additional_docs_requested", false),
    ["submitted", "under_review", "withdrawn"]
  );
  assert.equal(canTransitionAdmission("submitted", "under_review", false), true);
  assert.equal(canTransitionAdmission("accepted", "withdrawn", true), false);
});

test("unknown application statuses are rejected", () => {
  assert.equal(isAdmissionStatus("under_review"), true);
  assert.equal(isAdmissionStatus("unexpected"), false);
});

test("school admissions APIs require the dedicated capability and director-only decisions", () => {
  const collection = readFileSync("src/app/api/schools/[slug]/admissions/applications/route.ts", "utf8");
  const detail = readFileSync("src/app/api/schools/[slug]/admissions/applications/[id]/route.ts", "utf8");

  assert.match(collection, /roleCanAccess\(access\.role,\s*"admissions_read"\)/);
  assert.match(detail, /authorize\(request,\s*slug,\s*"admissions_read"\)/);
  assert.match(detail, /authorize\(request,\s*slug,\s*"admissions_write"\)/);
  assert.match(detail, /canDecideAdmission\(guard\.access\.role\)/);
  assert.match(detail, /decision_direction_requise/);
});
