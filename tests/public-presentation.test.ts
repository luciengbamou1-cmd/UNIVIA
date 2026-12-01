import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = readFileSync("src/app/page.tsx", "utf8");
const landing = readFileSync("src/components/landing/PublicLanding.tsx", "utf8");
const hero = readFileSync("src/components/landing/Hero.tsx", "utf8");
const faq = readFileSync("src/components/landing/FAQ.tsx", "utf8");
const security = readFileSync("src/components/landing/Security.tsx", "utf8");
const cta = readFileSync("src/components/landing/CTA.tsx", "utf8");

test("anonymous visitors see the public presentation and signed-in users keep role routing", () => {
  assert.match(root, /if \(!accessToken && !refreshToken\) return <PublicLanding \/>/);
  assert.match(root, /redirect\(accountHome\(account\)\)/);
  assert.match(root, /robots: \{ index: true, follow: true \}/);
});

test("public landing composes real sections and does not link to removed sections", () => {
  for (const section of ["Header", "Hero", "Features", "HowItWorks", "TargetAudience", "Security", "FAQ", "CTA", "Footer"]) {
    assert.match(landing, new RegExp("<" + section + " \\/>"));
  }
  assert.doesNotMatch(landing, /Applications|VideoSection/);
});

test("hero screenshot is labelled illustrative and contains no student identity", () => {
  assert.match(hero, /APERÇU ILLUSTRATIF · DONNÉES FICTIVES/);
  assert.doesNotMatch(hero, /Mamadou Diallo|@horizon\.test/);
});

test("FAQ and security copy do not promise unverified demo access, universal RLS or legal certification", () => {
  assert.match(faq, /Aucun formulaire de démonstration ni accès public à un tenant de test/);
  assert.doesNotMatch(faq, /RLS\) sur toutes les tables|disponibilité 24\/7|24\/7/);
  assert.match(security, /ne constituent ni une certification ni une attestation/);
  assert.doesNotMatch(security, /RLS activé sur toutes les tables/);
});

test("public CTA does not claim Production readiness or invent a contact method", () => {
  assert.match(cta, /aucun formulaire de\s+démonstration ni contact commercial vérifié n’est configuré/i);
  assert.doesNotMatch(cta, /déployé et opérationnel|mailto:/);
});
