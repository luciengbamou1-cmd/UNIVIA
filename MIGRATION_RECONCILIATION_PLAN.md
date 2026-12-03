# UNIVIA — Migration Reconciliation Plan

## Phase 1: Marker Migrations (Low Risk — ~1 hour)

### Purpose
Apply 5 marker `SELECT 1;` migrations to reconcile the Git history with the Production Supabase state. These migrations contain **no DDL operations** — they only record in `supabase migration list` that the corresponding tables/features already exist in Production with the correct structure.

### Marker Migrations to Apply

| # | Migration File | Tables Featured | Purpose |
|---|---------------|-----------------|---------|
| 1 | `20261204000001_marker_classes_v2.sql` | `classes` (niveau, option, departement) | Marks v2 class structure as applied |
| 2 | `20261204000002_marker_fees_payments.sql` | `fees`, `payments` | Marks fee/payment structure as applied |
| 3 | `20261204000003_marker_expenses.sql` | `expenses` | Marks expense table as applied |
| 4 | `20261204000004_marker_student_photos.sql` | `students.photo_url` | Marks photo URL column as applied |
| 5 | `20261204000005_marker_academic_roles.sql` | `app_user_roles`, `audit_logs` + triggers | Marks dev roles + audit as applied |

### Application SQL (execute on Production psql client)

```sql
-- marker 1: classes structure
 supabase/migrations/20261204000001_marker_classes_v2.sql
-- (contains: SELECT 1;)

-- marker 2: fees and payments
 supabase/migrations/20261204000002_marker_fees_payments.sql
-- (contains: SELECT 1;)

-- marker 3: expenses
 supabase/migrations/20261204000003_marker_expenses.sql
-- (contains: SELECT 1;)

-- marker 4: student photos
 supabase/migrations/20261204000004_marker_student_photos.sql
-- (contains: SELECT 1;)

-- marker 5: academic roles + audit
 supabase/migrations/20261204000005_marker_academic_roles.sql
-- (contains: SELECT 1;)
```

### Verification After Application

```bash
# Check all 20+ local migrations are now listed
supabase migration list --remote hdfefhltqyxiqnuruhlp

# Expected: All marker migrations + previously applied migrations visible
# Verification: Tables fees, payments, expenses, classes have correct structure
# with school_id, FK constraints, RLS policies intact
```

### Rollback

**No rollback needed** — these migrations contain only `SELECT 1;` with no DDL or data changes. If accidentally applied, simply note them as "already recorded" and move forward.

### Preconditions

- **Network**: Production Supabase project must be accessible via psql CLI
- **Safety**: These migrations are read-only (`SELECT 1;`) — absolutely no risk of data corruption
- **Authorization**: Per mandate §4.4, marker migrations that perform no DDL require minimal authorization — document in deployment log

---

## Phase 2: Critical Migrations (High Risk — requires authorization plan)

### Purpose
Apply the 13 critical migrations that create tables/RLS/features absent from Production. These require:
- Verified backup of Production database
- Human reviewer authorization
- Rollback/forward-fix document per migration
- Step-by-step execution with validation between each step

### Migration Order and Dependencies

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

### Preconditions for Phase 2

- [ ] **Backup verified**: Production database dump completed and integrity checked
- [ ] **Human authorization**: Maintainer has explicitly authorized each migration step
- [ ] **Rollback plan**: Documented per migration with `DROP TABLE` or reverse SQL
- [ ] **Step-by-step validation**: SQL commands executed one-at-a-time with `supabase migration list` verification between steps
- [ ] **Network access**: Production Supabase reachable via psql CLI (IPv4 required, per current network limitation)

### Execution Protocol

1. **Pre-execution**: Run `supabase migration list --remote <ref>` to document current state
2. **Step 1**: Execute migration #1 in a transaction; verify `supabase migration list` reflects new entry
3. **Validation**: Check critical tables exist with expected columns/constraints
4. **Repeat**: Steps 2-13 one at a time, verifying after each
5. **Post-execution**: Run full test suite; verify all critical features functional
6. **Documentation**: Log each step with timestamp, SQL command, and verification result

### Critical Security Item: Migration #9

**Migration `20261130011800_block_platform_dev_tenant_rls_bypass.sql`** must be applied **before** any LMD or admissions migrations. This migration disables the `is_platform_admin()` bypass that allows Platform DEV role to bypass tenant RLS. **This is a security-critical step** — without it, all subsequent tenant isolation validations are unreliable.

---

## Phase 3: Production Migration Execution (Beyond This Session)

### Preconditions (Must Be Satisfied Before Execution)

- [ ] **Human maintainer authorization** obtained for the full migration scope
- [ ] **Production backup** completed, verified, and stored off-site
- [ ] **Network access** established (IPv4 connection to Production Supabase)
- [ ] **Rollback plans** documented for all 13 migrations
- [ ] **Test suite** passing on current codebase
- [ ] **Rollback test** performed on staging copy (if available)

### Execution Window

- Schedule during maintenance window
- Have rollback plan ready to execute within 15 minutes if issues arise
- Monitor database metrics during and after each migration
- Document each step with timestamp, SQL, and verification result

### Post-Execution Checklist

- [ ] `supabase migration list` shows all 20+ local migrations
- [ ] All critical tables exist with correct columns, FK constraints, RLS policies
- [ ] Critical security tests pass (cross-tenant isolation, RLS policies)
- [ ] Audit logs show expected activity (no unexpected data mutations)
- [ ] Feature functionality verified (admissions, academics, finance per scope)
- [ ] Team lead sign-off on successful completion

---

## Overall Reconciliation Status

| Phase | Status | Next Action |
|-------|--------|-------------|
| Phase 1 — Markers | ⚠️ Documented (network limitation prevents direct CLI execution) | Apply marker SELECT 1; SQL when Production access available |
| Phase 2 — Critical Migrations | ❌ Not started | Requires human authorization + backup plan |
| Phase 3 — Production Execution | ❌ Not started | Requires full authorization & network access |

---

*Plan generated: 2026-12-02. Update after each execution phase. All claims supported by repository state and reconciliation analysis.*