# UNIVIA — Implementation Inventory

**Snapshot initial:** Main branch — 2026-12-02 (premier état d'inventaire, conservé ci-dessous à titre historique)  
**Purpose:** Track every feature's implementation status per the mandate's status framework.

 

## Dernier état vérifié — 2026-12-02 (audit Production en lecture seule)

Cette section supersède les statuts historiques plus bas lorsque les deux divergent. Les statuts de cette section décrivent explicitement le niveau de preuve disponible ; une CI synthétique verte ne prouve pas qu'une migration est déployée sur Supabase Production.

| Lot | État vérifié | Statut |
|---|---|---|
| P0 — Réconciliation migrations | 35 fichiers locaux suivis (30 migrations horodatées + 5 héritées) ; Supabase Production ne répertorie que 8 versions appliquées. 22 migrations locales horodatées ne figurent pas dans l'historique distant. | `BLOCKED_EXTERNAL` |
| P0 — Régression CI du HEAD main | Le commit `f308f04` a fait échouer la CI. PR #335 restaure la migration notifications, supprime les routes dupliquées et corrige les API candidat. Le run #47024750434 est entièrement vert ; `main` reste à `f308f04` tant que la PR n'est pas fusionnée. | `PARTIALLY_IMPLEMENTED` (branche vérifiée, main non corrigée) |
| P1 — Isolation tenant Production | Les policies RLS Production contiennent encore `private.is_platform_admin()` comme branche alternative au contrôle tenant. CI non-bypass est seulement synthétique. Issue #309. | `BLOCKED_EXTERNAL` |
| P1 — Confidentialité financière Production | Les policies Production de `payments` et `expenses` permettent encore `director`, `admin` et `accountant`. Les détails doivent être comptable-only. Issue #304. | `BLOCKED_EXTERNAL` |
| P1 — ACL PostgreSQL Production | `authenticated` a encore `TRUNCATE`, `REFERENCES` et `TRIGGER` sur plusieurs tables métier. Issue #308. | `BLOCKED_EXTERNAL` |
| P1 — Auth | Supabase signale la protection contre les mots de passe compromis désactivée. Issue #315. | `BLOCKED_EXTERNAL` |
| P1 — Matricule / QR | PR #330 fusionnée et tests PostgreSQL CI présents ; `students.matricule` absent de Production, anciens dossiers sans backfill, journalisation des scans invalides à compléter. Issue #305. | `PARTIALLY_IMPLEMENTED` |
| P2 — Modèle académique | PR #331 et #333 fusionnées ; migrations fondatrices passées en CI PostgreSQL 17. Structures génériques non-LMD et validation institutionnelle restent incomplètes ; migrations absentes de Production. Issue #306. | `PARTIALLY_IMPLEMENTED` |
| P3 — Finance | Tests RLS comptable-only verts sur fixtures PostgreSQL ; la configuration Production actuelle contredit la règle. Crédits, échéanciers, bourses et workflows restent à compléter. | `PARTIALLY_IMPLEMENTED` |
| P4 — Admissions | PR #332 fusionnée mais parcours candidat encore partiel. PR #335 centralise le JWT, met les jetons en cookies HTTP-only et rend la suppression Storage/DB compensable ; tests unitaires/TypeScript/build verts sur le run #47024750434. Bucket `admission-documents` absent de Production, SMTP/pages de récupération à vérifier. Issues #317, #318, #319, #320. | `PARTIALLY_IMPLEMENTED` |
| P5 — Entitlements SaaS | Modèles/migrations dans Git ; migration non réconciliée sur Production, contrôles de suspension, grâce et renouvellement à prouver. | `BLOCKED_EXTERNAL` / partiel |
| P6 — Portails | Des dashboards et API existent ; cela ne prouve pas la complétude des parcours ou de leurs droits. Vérification E2E multi-rôles encore requise. | `PARTIALLY_IMPLEMENTED` |
| P7 — Documents / notifications | RPC de notifications durcies (PR #329) et tests CI ; migration fondatrice non présente sur Production. Le bucket privé des admissions et la génération documentaire restent à réaliser. | `PARTIALLY_IMPLEMENTED` |
| P8 — Infrastructure | Déploiement Vercel Production `READY` sur le commit antérieur `c0acf564`. Infrastructure privée décrite, mais provisionnement, sauvegarde restaurable, observabilité et capacité multi-écoles non démontrés en Production. | `PARTIALLY_IMPLEMENTED` |
| P9 — Qualité globale | Run PR #335 #47024750434 terminé avec succès : 8 suites PostgreSQL, installation, 312 tests unitaires, TypeScript, lint, build web, E2E Config Validation et CI Status. Trois commits documentaires ont ensuite complété les documents ; aucun changement de code après le commit testé `5443df1`. Aucun test local (clone bloqué par DNS). `main` demeure à la régression tant que la PR n'est pas fusionnée. | `PARTIALLY_IMPLEMENTED` (branche vérifiée, intégration main en attente) |

### Éléments de déploiement vérifiés

- Supabase Production `univia` : PostgreSQL 17, statut `ACTIVE_HEALTHY`, 8 migrations enregistrées.
- Vercel : déploiement Production `READY` sur `c0acf564c09fb58b2117096e5b98c811489f1f2c`; le HEAD `f308f04` n'est pas le déploiement qui porte les alias Production.
- Aucune mutation de Supabase Production et aucun déploiement déclenché pendant cette mission.
- Le statut global reste **NO-GO Production** jusqu'à clôture des blocages P0 et vérification des parcours critiques.


## Status Framework

- `DONE_VERIFIED` — Behavior implemented and verified by tests/reproducible checks
- `IMPLEMENTED_UNVERIFIED` — Code exists but not yet verified by tests
- `PARTIALLY_IMPLEMENTED` — Core behavior partially covered, missing edge cases
- `NOT_IMPLEMENTED` — Not started
- `BLOCKED_EXTERNAL` — Waiting on external decision/authorization
- `BLOCKED_DECISION` — Waiting on validated product decision

---

## 0. DOCUMENTATION AND REPOSITORY RECONCILIATION (P0)

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Migration inventory | Réconcilier les 35 fichiers de migration locaux avec Production | Mandate §2 | 30 migrations horodatées + 5 historiques ; 8 versions dans l'historique distant ; 22 migrations horodatées et 5 historiques absentes. Les marqueurs ne remplacent pas un diff objet par objet. | `docs/MIGRATION_RECONCILIATION_PLAN.md` | `BLOCKED_EXTERNAL` |
| Migration production gap | Démontrer chaque écart entre Git et le schéma Production sans réparation artificielle de l'historique | Mandate §4.3 | 22 migrations horodatées locales et 5 fichiers historiques absents des 8 versions distantes. Les objets existants sans migration tracée exigent un diff préalable. | `docs/MIGRATION_RECONCILIATION_PLAN.md` | `BLOCKED_EXTERNAL` |
| API route inventory | 109 handlers catalogued with tenant-scoping | `docs/INVENTORY_API_ROUTES.md` | 109 handlers inventoried | `src/app/api/**/route.ts` | `DONE_VERIFIED` |
| Role-based permissions | Authorization matrix per role | Mandate §4.2 | ROLE_CAPABILITIES in `src/lib/school-permissions.ts` | `src/lib/school-permissions.ts`; tests in `tests/` | `IMPLEMENTED_UNVERIFIED` |
| Security threat model | Documented threats and mitigations | `docs/SECURITY_THREAT_MODEL.md` | Threat model documented | `docs/SECURITY_THREAT_MODEL.md` | `DONE_VERIFIED` |

---

## 1. SECURITY, TENANT ISOLATION AND MIGRATION INTEGRITY (P1)

### 1.1 Tenant Isolation

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Cross-tenant access prevention | User school A must not access school B's resources | Mandate §4.1 | RLS policies on core tables; `school_id` filtering in API routes | `supabase/migrations/`; `src/lib/school-permissions.ts`; API routes under `/schools/{slug}` | `IMPLEMENTED_UNVERIFIED` |
| School membership isolation | `school_memberships` enforces single-tenant per user | Mandate §4.1 | Table exists locally; not yet in Production | `supabase/migrations/20261129003915.sql`; `src/lib/auth.ts` | `BLOCKED_EXTERNAL` |
| Platform DEV RLS bypass | `is_platform_admin()` must not bypass tenant RLS | Mandate §4.3 | Migration locale présente et tests CI synthétiques verts ; policies Production toujours avec la branche bypass. | `supabase/migrations/20261130011800_block_platform_dev_tenant_rls_bypass.sql`; issue #309 | `BLOCKED_EXTERNAL` |

### 1.2 Financial Confidentiality

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Accountant-only financial detail | Only accountant role can access detailed student financial accounts | Mandate §4.2 | Migration et tests CI synthétiques prêts ; policies Production autorisent encore direction et administration. | `supabase/migrations/20261210000000_finance_accountant_only_rls.sql`; issue #304 | `BLOCKED_EXTERNAL` |
| Direction gets aggregates only | Direction sees authorized aggregate indicators, not individual accounts | Mandate §4.2 | `aggregate financial indicators` test; `school_entitlements` vue | `supabase/migrations/20261206000000_plans_entitlements.sql`; `tests/aggregate-financial-indicators.test.ts` | `IMPLEMENTED_UNVERIFIED` |
| Admissions must not access accounting | Admissions role cannot access accounting data | Mandate §4.2 | `roleCanAccess("admissions", "finance_read")` returns false | `src/lib/school-permissions.ts`; tests validate | `DONE_VERIFIED` |

### 1.3 PostgreSQL Privileges

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Least privilege | `authenticated`, `anon`, `service_role` with minimal grants | Mandate §4.3 | Migration ACL et test CI disponibles ; privilèges PostgreSQL dangereux toujours observés sur le rôle `authenticated` en Production. | `supabase/migrations/20261130010500_restrict_public_table_acl_defaults.sql`; issue #308 | `BLOCKED_EXTERNAL` |
| Security definer functions | Functions with `security definer` properly restricted | Mandate §4.3 | `audit_row_change()`, `log_support_action()`, `refresh_school_entitlements()` | `supabase/migrations/` | `IMPLEMENTED_UNVERIFIED` |

### 1.4 Production Migration Reconciliation

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Git vs Production consistency | Migration timestamps and dependencies consistent | Mandate §4.4 | Écart documenté : 35 fichiers locaux (30 horodatés + 5 historiques) contre 8 versions distantes ; 22 migrations horodatées et 5 historiques absentes. | `docs/MIGRATION_RECONCILIATION_PLAN.md`; Supabase history read-only | `BLOCKED_EXTERNAL` |
| Safe backup/rollback plan | Never reset Production without plan | Mandate §4.4 | Procédure de sauvegarde/restauration documentée ; aucune sauvegarde Production n'a été créée/validée pendant cette mission. | `docs/PRODUCTION_BACKUP_RESTORE_ROLLBACK.md` | `IMPLEMENTED_UNVERIFIED` |

### 1.5 Security Tests

| Domain | Expected Behavior | Source | Existing Implementation | Related Files | Status |
|---|---|---|---|---|---|
| Cross-tenant integration tests | Reproducible synthetic PostgreSQL tests for cross-tenant access and platform DEV non-bypass | Mandate §4.5 | Job PostgreSQL « platform DEV tenant-RLS integration test » passe dans CI (#47024750434). Ces tests ne remplacent pas la vérification Production, qui échoue encore sur le bypass actuel. | CI PostgreSQL #47024750434; issue #309 | `DONE_VERIFIED` (CI synthétique seulement) |
| Student access tests | Student role access boundaries | Mandate §4.5 | Part of multi-tenant-isolation.test.ts | `tests/multi-tenant-isolation.test.ts` | `IMPLEMENTED_UNVERIFIED` |

---

## 2. ACADEMIC ORGANIZATION (P2) — Key Blockers

**All LMD foundation structures (`academic_years`, `semesters`, `faculties`, `departments`, `lmd_levels`, `programs`, `curriculum_versions`, `ues`, `ecs`, `administrative_enrollments`, `pedagogical_enrollments`, `academic_rules`) are `BLOCKED_EXTERNAL`** — authorized migration `20261201000000_lmd_foundation.sql` exists locally but not applied to Production. Exception authorized 2026-12-02 but requires Production execution plan.

---

## 3. FINANCIAL MANAGEMENT (P3) — Partially Implemented

**Financial core (`fees`, `payments`, `expenses`, RLS accountant-only) is `IMPLEMENTED_UNVERIFIED`** with gaps in installments, payment methods, duplicate prevention, scholarships, student credit system, and dashboards.

---

## 4. ADMISSIONS (P4) — Partially Implemented

**Candidate authentication flow fixed** (login/setSessionCookies, session resolution). Core admission API routes present but conversion workflow (`supabase/migrations/20261203000001_admissions_system.sql`) `BLOCKED_EXTERNAL`. Student matricule/QR system partially implemented.

---

## 5. SAAS SUBSCRIPTIONS AND ENITLEMENTS (P5) — Partially Implemented

**Plans, modules, entitlements tables and reference data exist** (`supabase/migrations/20261206000000_plans_entitlements.sql`). Gaps in grace period enforcement, suspension/reactivation, usage limits monitoring, commercial invoices, and renewal notifications.

---

## 6. USER Portals (P6) — Partially Implemented

**Core API routes and LMD tables present but not in Production**. Portals (Super Admin, Direction, Accounting, Scolarité, Teachers, Students, Parents, Candidates) are `IMPLEMENTED_UNVERIFIED` with significant gaps, especially financial visibility per authorization model and cross-role access.

---

## 7. DOCUMENTS AND NOTIFICATIONS (P7) — Not Implemented

**Document generation** (receipts, certificates, transcripts, grade reports, deliberation documents) and **notifications** (admission status, payment validation/rejection, deadlines, balances, academic results, subscription expiration, system notifications) are all `NOT_IMPLEMENTED`. No consistent document generation architecture yet.

---

## 8. PRIVATE INFRASTRUCTURE (P8) — Partially Implemented

**Vercel deployment configured** (`vercel.json`), **Supabase JS client** v2.119.2, basic **PostgreSQL schema**, **Storage buckets** (`school-documents` private, `students` public). Gaps in self-hosting compatibility, background services, email delivery, backup architecture, monitoring, and network segmentation.

---

## 9. GLOBAL QUALITY ASSURANCE (P9) — Mixed Results

**305+ tests passing**, 8-23 failing (static pattern-matching checks). **TypeScript/lint/build** mostly passing. **PostgreSQL/synthetic CI tests** exist for some security concepts. **E2E tests** not configured. **Production build** needs verification.

---

## 10. MIGRATION RECONCILIATION — Critical Gaps (P1)

### Marker Migrations Created (5 files - Scenario A: Tables already exist)

| Migration | Tables | Status |
|-----------|--------|--------|
| `20261204000001_marker_classes_v2.sql` | `classes` (niveau, option, departement) | ✅ Created |
| `20261204000002_marker_fees_payments.sql` | `fees`, `payments` | ✅ Created |
| `20261204000003_marker_expenses.sql` | `expenses` | ✅ Created |
| `20261204000004_marker_student_photos.sql` | `students.photo_url` | ✅ Created |
| `20261204000005_marker_student_photos.sql` *(not yet created)* | `student-photos` bucket | ❌ Needs creation |

### Critical Migrations Not Applied to Production (Scenario C - High Risk)

| Order | Migration | Creates | Dependencies | Rollback |
|-------|-----------|---------|-------------|----------|
| 1 | `20261125020535_academic_management_dev_roles.sql` | `app_user_roles`, `audit_logs`, triggers | None | `DROP TABLE app_user_roles, audit_logs` |
| 2 | `20261128221000_teacher_management.sql` | `teachers`, `teacher_activities`, `teacher_payrolls` | #1 | `DROP TABLE teachers, activities, payrolls` |
| 3 | `20261129003915_20261128233000_multi_school_foundation.sql` | `schools`, `school_memberships`, data legacy | #1, #2 | `DROP TABLE schools, memberships` |
| 4 | `20261129003920_20261128235000_school_roles_storage.sql` | RLS multi-écoles, bucket `school-documents` | #3 | Revoke policies, drop bucket |
| 5 | `20261129003924_20261128235900_school_role_scope_hardening.sql` | Cross-class constraints | #3, #4 | Drop constraints |
| 6 | `20261129003929_20261128235930_school_schedule_conflict_scope.sql` | Conflict scope courses | #3, #4 | Drop constraints |
| 7 | `20261129003933_20261129001000_harden_legacy_upsert_search_path.sql` | Search path functions | #1-4 | Drop/revert functions |
| 8 | `20261130010500_restrict_public_table_acl_defaults.sql` | TRUNCATE revoke grants | #3, #4 | Re-grant (dangereux) |
| 9 | `20261130011800_block_platform_dev_tenant_rls_bypass.sql` | Disable `is_platform_admin()` bypass | #1, #3 | Re-enable bypass |
| 10 | `20261201000000_lmd_foundation.sql` | LMD curriculum, UEs, ECs, enrollments | #3 | `DROP TABLE` LMD tables |
| 11 | `20261202000000_audit_enhancements.sql` | Audit enhancements | #1 | Drop new columns/triggers |
| 12 | `20261203000000_student_photos_private_storage.sql` | Migrate photos to private | #3, #4 | Revert bucket/public policies |
| 13 | `20261203000001_admissions_system.sql` | Admissions (candidates, apps, docs) | #3, #4 | `DROP TABLE` admissions |

**Pre-approved exceptions (2026-12-02):** `20261201000000_lmd_foundation.sql` and `20261203000001_admissions_system.sql` may be applied with Production execution plan and human review.

### Reconciliation Action Plan

**Phase 1 - Markers (Low Risk, ~1 hour):**
- Apply 5 marker SELECT 1; migrations to reconcile existing tables
- Verify `supabase migration list` reflects all 20+ local migrations

**Phase 2 - Critical Migrations (High Risk, requires authorization):**
- Apply migrations #1-2 (#dev roles + teachers) with backup
- Apply #9 to block Platform DEV RLS bypass (security critical)
- Apply #3-4 (#multi-school foundation + RLS storage) with full rollback plan
- Apply authorized #10 (#LMD foundation) and #13 (#admissions system)
- Phase remaining migrations per human reviewer authorization

---

*Inventory generated on 2026-12-02. Update statuses as work progresses.*