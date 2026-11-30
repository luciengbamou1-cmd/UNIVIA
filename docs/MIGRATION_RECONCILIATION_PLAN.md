# UNIVIA — Plan de Réconciliation Migrations / Schéma Production

**Issue** : #157 — Réconcilier l'historique des migrations avec le schéma réel Supabase Production  
**Date** : 2026-11-30  
**Prérequis** : Lecture seule autorisée sur projet Supabase Production `univia`

---

## 1. Constat Actuel

### Migrations Locales (15 fichiers dans `supabase/migrations/`)
| # | Fichier | Description | Tables |
|---|---------|-------------|--------|
| 1 | `2026-11-15_classes_niveaux_option_departement.sql` | Schéma v2 classes | classes |
| 2 | `2026-11-16_depenses.sql` | Dépenses | expenses |
| 3 | `2026-11-16_frais_scolarite.sql` | Frais/Paiements | fees, payments |
| 4 | `2026-11-24_student_photo_url.sql` | Colonne photo_url | students |
| 5 | `2026-11-24_student_photos_storage.sql` | Bucket photos | storage |
| 6 | `20261124133350_restore_student_profile_demo_photos.sql` | Photos démo | students |
| 7 | `20261124134547_use_public_student_photo_assets.sql` | Assets publics | students |
| 8 | `20261125020535_academic_management_dev_roles.sql` | Rôles + audit | app_user_roles, audit_logs |
| 9 | `20261128221000_teacher_management.sql` | Enseignants | teachers, activities, payrolls |
| 10 | `20261129003915_20261128233000_multi_school_foundation.sql` | Multi-écoles | schools, memberships + data legacy |
| 11 | `20261129003920_20261128235000_school_roles_storage.sql` | RLS rôles + storage | policies, school-documents |
| 12 | `20261129003924_20261128235900_school_role_scope_hardening.sql` | Cross-class constraints | attendance |
| 13 | `20261129003929_20261128235930_school_schedule_conflict_scope.sql` | Conflict scope | courses |
| 13 | `20261129003933_20261129001000_harden_legacy_upsert_search_path.sql` | Search path | functions |
| 14 | `20261130010500_restrict_public_table_acl_defaults.sql` | TRUNCATE revoke | grants |

### Historique Distant Production (8 entrées selon inventaire #113)
> **À confirmer par lecture seule** : `supabase migration list --project-ref <PROD_REF>`

**Écarts connus** :
- Tables `fees`, `payments`, `expenses` **existent** sur Production mais **absents de l'historique**
- Migrations 1-7 (schéma v1 + photos) probablement appliquées mais sans trace
- Migrations 8-15 (multi-écoles + security) **non appliquées**

---

## 2. Procédure de Réconciliation

### Étape 1 : Inventaire Complet (Lecture Seule)
```bash
# 1. Lister migrations distantes
supabase migration list --project-ref <PROD_REF> > remote_migrations.txt

# 2. Dump schéma complet Production
supabase db dump --schema-only --project-ref <PROD_REF> > prod_schema.sql

# 3. Extraire tables concernées
grep -E "CREATE TABLE (fees|payments|expenses|schools|school_memberships|teachers|app_user_roles|audit_logs)" prod_schema.sql

# 3. Dump données de référence (seulement métadonnées)
supabase db dump --data-only --table="*" --project-ref <PROD_REF> | head -100
```

### Étape 2 : Comparaison Locale vs Distant
```bash
# Comparer migrations locales vs distantes
diff <(cut -d' ' -f1 remote_migrations.txt | sort) <(ls supabase/migrations/*.sql | sed 's|supabase/migrations/||' | sed 's|\.sql||' | sort)

# Identifier :
# - Migrations locales non appliquées (à déployer)
# - Migrations distantes non locales (drift ou appliquées manuellement)
# - Tables existantes sans migration correspondante
```

### Étape 3 : Analyse de Drift Schéma
Pour chaque table critique, vérifier :

| Table | Local (fichier) | Production (dump) | Drift ? | Action |
|-------|-----------------|-------------------|---------|--------|
| `fees` | `2026-11-16_frais_scolarite.sql` | Existe déjà | Probable | Vérifier colonnes, FK, RLS |
| `payments` | `2026-11-16_frais_scolarite.sql` | Existe déjà | Probable | Vérifier colonnes, FK, RLS |
| `expenses` | `2026-11-16_depenses.sql` | Existe déjà | Probable | Vérifier colonnes, FK, RLS |
| `schools` | Migration #10 | ? | ? | Vérifier |
| `school_memberships` | Migration #10 | ? | ? | Vérifier |
| `app_user_roles` | Migration #8 | ? | ? | Vérifier |
| `audit_logs` | Migration #8 + triggers | ? | ? | Vérifier |
| `teachers` + activités | Migration #9 | ? | ? | Vérifier |
| RLS policies | #10, #11 | ? | ? | Vérifier |
| `school-documents` bucket | Migration #11 | ? | ? | Vérifier |

---

## 3. Scénarios de Réconciliation

### Scénario A : Schéma Identique, Historique Manquant
**Symptômes** : Tables existent, colonnes/indexes/FK/RLS identiques, mais `migration list` ne les montre pas.

**Solution** : Créer migration "marker" vide pour marquer comme appliquée
```sql
-- supabase/migrations/20261201000001_reconcile_marker.sql
-- Marker de réconciliation : tables multi-écoles déjà présentes
-- Aucune opération DDL — uniquement marker d'historique
SELECT 1;
```
Puis appliquer sur Production (autorisation requise).

### Scénario B : Drift Mineur (Colonnes/Indexes/RLS Manquants)
**Symptômes** : Tables existent mais différences colonnes, index, FK, RLS.

**Solution** : Créer migration de correction incrémentale
```sql
-- supabase/migrations/20261201000002_fix_drift_fees.sql
-- Correction drift table fees
ALTER TABLE public.fees ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id);
-- ... autres corrections DDL
```

### Scénario C : Drift Majeur (Structure Différente)
**Symptômes** : Tables manquantes, colonnes critiques absentes, RLS absent, structure divergente.

**Solution** :
1. Documenter précisément les différences
2. Créer migration de "rattrapage" complète
3. Test intensif en local + CI
4. Plan de rollback détaillé
5. **Revue humaine obligatoire** + autorisation renforcée

---

## 4. Matrice de Décision par Table

| Table | État Probable | Action Recommandée | Risque | Revu |
|-------|---------------|-------------------|--------|------|
| `fees` | Existe, drift probable | Vérifier + fix RLS/FK | Moyen | ⬜ |
| `payments` | Existe, drift probable | Vérifier + fix RLS/FK | Moyen | ⬜ |
| `expenses` | Existe, drift probable | Vérifier + fix RLS/FK | Moyen | ⬜ |
| `schools` | Absente | Appliquer migration #10 | Haut | ⬜ |
| `school_memberships` | Absente | Appliquer migration #10 | Haut | ⬜ |
| `app_user_roles` | Absente | Appliquer migration #8 | Haut | ⬜ |
| `audit_logs` | Partielle | Appliquer #8 + triggers | Haut | ⬜ |
| `teachers` + activités | Absente | Appliquer migration #9 | Haut | ⬜ |
| RLS multi-écoles | Absente | Appliquer #10 + #11 | Critique | ⬜ |
| `school-documents` bucket | Absent | Créer bucket + policies | Haut | ⬜ |

---

## 5. Checklist Validation Post-Réconciliation

Après application migrations sur Production :

- [ ] `supabase migration list` affiche toutes les 15+ migrations
- [ ] Toutes tables critiques existent avec colonnes exactes
- [ ] FK constraints valides (pas d'orphelins)
- [ ] RLS activé sur toutes tables tenant
- [ ] Policies RLS correspondent au code (`resolveSchoolAccess`, `roleCanAccess`)
- [ ] Index composites `(school_id, id)` présents
- [ ] Triggers audit fonctionnels sur tables critiques
- [ ] Bucket `school-documents` créé + policies
- [ ] Bucket `student-photos` privé + policies
- [ ] Données démo (is_demo=true) accessibles
- [ ] Test isolation : user school A ne peut pas lire school B
- [ ] API `/api/schools/[slug]/*` fonctionnelles
- [ ] Dashboard `scolarite` + `comptabilite` fonctionnelles

---

## 6. Commandes de Validation Post-Déploiement

```bash
# 1. Vérifier migrations appliquées
supabase migration list --project-ref <PROD_REF>

# 2. Vérifier tables critiques
supabase db dump --schema-only --project-ref <PROD_REF> \
  | grep -E "(CREATE TABLE|CREATE POLICY|CREATE INDEX|REFERENCES)" \
  | grep -E "(fees|payments|expenses|schools|school_memberships|teachers|app_user_roles|audit_logs)"

# 3. Vérifier RLS
supabase db dump --schema-only --project-ref <PROD_REF> \
  | grep -A2 -B2 "ROW LEVEL SECURITY" \
  | grep -E "(fees|payments|expenses|schools|school_memberships|teachers)"

# 4. Test API isolation (avec token valide)
curl -H "Authorization: Bearer <TOKEN_SCHOOL_A>" \
  https://<PROD_URL>/api/schools/school-a/students

curl -H "Authorization: Bearer <TOKEN_SCHOOL_B>" \
  https://<PROD_URL>/api/schools/school-a/students
# Doit retourner 403

# 5. Test finances
curl -H "Authorization: Bearer <TOKEN_ADMIN>" \
  https://<PROD_URL>/api/scolarite
# Doit retourner données (pas 500)

curl -H "Authorization: Bearer <TOKEN_ADMIN>" \
  https://<PROD_URL>/api/comptabilite
# Doit retourner grand livre
```

---

## 7. Document de Traçabilité

Ce document doit être mis à jour après chaque étape :
- Date/heure lecture seule
- Résultats diff
- Décisions prises (A/B/C par table)
- Migrations créées/appliquées
- Résultats validation post-déploiement
- Approbation mainteneur

---

**Prochaine étape** : Exécuter lecture seule Production → Compléter tableau Section 4 → Définir plan exact.