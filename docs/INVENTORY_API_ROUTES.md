# UNIVIA — Inventaire des routes API et pages web

**Issue :** #154  
**Snapshot du code :** `main` — `6069bec6feb851368522244b615a8be68836098f` — 1 décembre 2026 (arbre vérifié avant cette mise à jour documentaire)  
**Méthode :** parcours récursif de l'arbre GitHub `main`, comptage des fichiers `src/app/api/**/route.ts` et `src/app/**/page.tsx`.

> Les chiffres comptent les modules Route Handler, pas les verbes HTTP : un seul `route.ts` peut exposer GET, POST, PATCH ou DELETE. La présence d'un fichier ne prouve ni son appel depuis l'interface, ni sa couverture de tests, ni son déploiement Production.

## Résumé

| Surface | Fichiers | Observation |
|---|---:|---|
| Route handlers API | 109 | Snapshot des handlers versionnés |
| API tenant-scoped `/api/schools/{slug}` | 46 | Résolution membership/tenant à contrôler dans chaque handler |
| API plateforme `/api/platform` | 6 | Métadonnées plateforme ; ne pas exposer les dossiers scolaires |
| API opérationnelles historiques | 26 | Endpoints non tenant-scoped à migrer ou déprécier après preuve de compatibilité |
| API partagées, authentification, admissions, support et notifications | 31 | Mélange d'API partagées, publiques, internes et post-MVP |
| Pages App Router | 19 | Fichiers `page.tsx`, pas des parcours fonctionnels validés |

Le total 109 est un nombre de fichiers, et non un nombre exact d'opérations HTTP. Les modules non tenant-scoped ne sont pas tous des API scolaires legacy : authentification, notifications, admissions candidat et entitlements ont des contrats différents.

## API tenant-scoped (46 modules)

- `/schools/{slug}/academic-rules/route.ts`
- `/schools/{slug}/academic-years/route.ts`
- `/schools/{slug}/accounting/expenses/route.ts`
- `/schools/{slug}/accounting/lookup/route.ts`
- `/schools/{slug}/accounting/payments/route.ts`
- `/schools/{slug}/accounting/route.ts`
- `/schools/{slug}/administrative-enrollments/route.ts`
- `/schools/{slug}/admissions/applications/{id}/route.ts`
- `/schools/{slug}/admissions/applications/route.ts`
- `/schools/{slug}/attendance/export/route.ts`
- `/schools/{slug}/attendance/route.ts`
- `/schools/{slug}/cards/qr/route.ts`
- `/schools/{slug}/classes/route.ts`
- `/schools/{slug}/courses/route.ts`
- `/schools/{slug}/curriculum-versions/route.ts`
- `/schools/{slug}/departments/route.ts`
- `/schools/{slug}/ecs/route.ts`
- `/schools/{slug}/faculties/route.ts`
- `/schools/{slug}/lmd-levels/route.ts`
- `/schools/{slug}/members/{userId}/route.ts`
- `/schools/{slug}/members/link/route.ts`
- `/schools/{slug}/members/route.ts`
- `/schools/{slug}/overview/route.ts`
- `/schools/{slug}/pedagogical-enrollments/route.ts`
- `/schools/{slug}/programs/route.ts`
- `/schools/{slug}/scan/context/route.ts`
- `/schools/{slug}/scan/dashboard/route.ts`
- `/schools/{slug}/scan/route.ts`
- `/schools/{slug}/school-life/fees/route.ts`
- `/schools/{slug}/school-life/route.ts`
- `/schools/{slug}/semesters/route.ts`
- `/schools/{slug}/settings/route.ts`
- `/schools/{slug}/students/import/route.ts`
- `/schools/{slug}/students/route.ts`
- `/schools/{slug}/subscription/invoices/{invoiceId}/route.ts`
- `/schools/{slug}/subscription/invoices/route.ts`
- `/schools/{slug}/subscription/route.ts`
- `/schools/{slug}/subscription/usage/route.ts`
- `/schools/{slug}/support/incidents/[id]/route.ts`
- `/schools/{slug}/support/incidents/route.ts`
- `/schools/{slug}/support/tickets/[id]/route.ts`
- `/schools/{slug}/support/tickets/route.ts`
- `/schools/{slug}/teachers/[teacherId]/activities/[activityId]/route.ts`
- `/schools/{slug}/teachers/[teacherId]/activities/route.ts`
- `/schools/{slug}/teachers/route.ts`
- `/schools/{slug}/ues/route.ts`

## API plateforme (6 modules)

- `/platform/accounts/{userId}/route.ts`
- `/platform/accounts/route.ts`
- `/platform/plans/{planId}/modules/route.ts`
- `/platform/plans/{planId}/route.ts`
- `/platform/plans/route.ts`
- `/platform/schools/route.ts`

## API opérationnelles historiques à migrer ou déprécier (26 modules)

- `/attendance/{id}/route.ts`
- `/attendance/export/route.ts`
- `/attendance/route.ts`
- `/cartes/qr/route.ts`
- `/comptabilite/depense/route.ts`
- `/comptabilite/export/route.ts`
- `/comptabilite/route.ts`
- `/courses/{id}/route.ts`
- `/courses/route.ts`
- `/dashboard/export/route.ts`
- `/dashboard/route.ts`
- `/scan/context/route.ts`
- `/scan/route.ts`
- `/scolarite/export/route.ts`
- `/scolarite/frais/route.ts`
- `/scolarite/reglement/route.ts`
- `/scolarite/reglements/route.ts`
- `/scolarite/route.ts`
- `/students/{id}/route.ts`
- `/students/import/route.ts`
- `/students/route.ts`
- `/teachers/{id}/activities/route.ts`
- `/teachers/{id}/route.ts`
- `/teachers/activities/{id}/route.ts`
- `/teachers/payroll/route.ts`
- `/teachers/route.ts`

## API partagées / publiques / post-MVP (31 modules)

- `/activity/route.ts`
- `/admin/audit/route.ts`
- `/admin/system/route.ts`
- `/admin/users/{id}/reset/route.ts`
- `/admin/users/{id}/route.ts`
- `/admin/users/route.ts`
- `/admissions/candidates/auth/login/route.ts`
- `/admissions/candidates/auth/logout/route.ts`
- `/admissions/candidates/auth/password/route.ts`
- `/admissions/candidates/auth/register/route.ts`
- `/admissions/candidates/auth/session/route.ts`
- `/admissions/candidates/me/applications/{id}/route.ts`
- `/admissions/candidates/me/applications/route.ts`
- `/admissions/candidates/me/documents/{id}/route.ts`
- `/admissions/candidates/me/documents/route.ts`
- `/admissions/candidates/me/notifications/route.ts`
- `/admissions/programs/route.ts`
- `/auth/complete/route.ts`
- `/auth/context/route.ts`
- `/auth/login/route.ts`
- `/auth/logout/route.ts`
- `/auth/password/route.ts`
- `/auth/session/route.ts`
- `/entitlements/check/route.ts`
- `/notifications/preferences/route.ts`
- `/notifications/route.ts`
- `/support/grants/[id]/revoke/route.ts`
- `/support/grants/[id]/validate/route.ts`
- `/support/grants/route.ts`
- `/support/requests/[id]/approve/route.ts`
- `/support/requests/route.ts`

## Pages web App Router (19)

- `/{slug}/accounting` — `src/app/[slug]/accounting/page.tsx`
- `/{slug}/attendance` — `src/app/[slug]/attendance/page.tsx`
- `/{slug}/classes` — `src/app/[slug]/classes/page.tsx`
- `/{slug}/dashboard` — `src/app/[slug]/dashboard/page.tsx`
- `/{slug}` — `src/app/[slug]/page.tsx`
- `/{slug}/qr-cards` — `src/app/[slug]/qr-cards/page.tsx`
- `/{slug}/reports` — `src/app/[slug]/reports/page.tsx`
- `/{slug}/school-life` — `src/app/[slug]/school-life/page.tsx`
- `/{slug}/settings` — `src/app/[slug]/settings/page.tsx`
- `/{slug}/students` — `src/app/[slug]/students/page.tsx`
- `/{slug}/team` — `src/app/[slug]/team/page.tsx`
- `/auth/complete` — `src/app/auth/complete/page.tsx`
- `/dashboard` — `src/app/dashboard/page.tsx`
- `/login` — `src/app/login/page.tsx`
- `/` — `src/app/page.tsx`
- `/platform/accounts` — `src/app/platform/accounts/page.tsx`
- `/platform/activity` — `src/app/platform/activity/page.tsx`
- `/platform/establishments` — `src/app/platform/establishments/page.tsx`
- `/platform/schools` — `src/app/platform/schools/page.tsx`

## Cartographie connue des clients

| Client | Chemins utilisés | État / issue |
|---|---|---|
| Dashboard historique | Plusieurs `/api/*` opérationnelles | Migration incomplète ; conserver la compatibilité jusqu'à migration client contrôlée (#159) |
| Espaces établissement | `/api/schools/{slug}/*` | Base tenant présente ; les permissions fines et les parcours restent suivis dans #163 et les issues métiers |
| Scanner PWA | Résout le membership via `/api/auth/context`, puis utilise les routes scanner tenant | PR #267 fusionnée (commit `51ce6cd`) ; vérification sur appareils et scénarios réseau reste à faire (#215, #219) |
| Application Expo | Utilitaire de mapping vers les routes scanner tenant | PR #267 fusionnée (commit `51ce6cd`) ; identité single, purge et liaison des files hors ligne restent à vérifier (#216, #219) |
| Import d'élèves | `POST /api/students/import`, `POST /api/schools/{slug}/students/import` | L'ancienne route reste historique ; l'endpoint tenant-scoped est livré par PR #268 fusionnée (`9ef3679`). Prévisualisation, reprise idempotente et rapport d'erreurs restent à valider (#222) |
| Admissions candidat | API d'authentification, candidature, documents et notifications | Endpoints présents ; workflow UI complet post-MVP selon le cadrage produit (#144, #174–#181) |
| Support établissement | `/api/schools/{slug}/support/tickets/*`, `/api/schools/{slug}/support/incidents/*`, `/api/support/requests/*` et `/api/support/grants/*` | API tickets/incidents tenant-scoped livrées par PR #282 ; UI, pièces jointes, notifications et exercice réel non démontrés (#237, #243) |

## Risques et limites

1. **Aucune clôture sur présence d'une route.** Vérifier le client, le membership, le rôle/capacité, le tenant, le comportement d'erreur, les cas limites et les tests.
2. **Routes historiques.** Plusieurs handlers anciens s'appuient sur `requireAdmin`, un `is_demo` ou des contrats de session hérités. Ils ne doivent pas être réutilisés par une nouvelle page tenant.
3. **RLS / Production.** Les fichiers SQL et les tests mockés ne prouvent pas que les policies et migrations sont appliquées dans le projet Supabase Production. L'état reste lié aux issues #113, #130 et #157.
4. **Admissions.** La présence d'endpoints n'est pas un portail candidat. Le cadrage MVP pilote garde l'instruction des admissions hors UNIVIA.
5. **Entitlements.** La présence de `requireModuleAccess` ne suffit pas : vérifier les appels sur chaque route, écran et tâche (#208, #209).
6. **Données personnelles.** Aucun export RGPD complet n'est inventorié dans les routes API ; son implémentation et sa validation restent suivies dans #223 et #227.
7. **Support.** Aucun workflow temporaire inter-tenant ne doit être déduit du rôle DEV ; #243 reste ouvert.

## Procédure de mise à jour reproductible

Depuis la racine du dépôt :

```bash
git ls-files 'src/app/api/**/route.ts' | sort
git ls-files 'src/app/**/page.tsx' | sort
```

Les changements de chemins doivent être reclassés en tenant-scoped, plateforme, partagé/public ou legacy. Documenter aussi les clients qui les appellent ; un simple inventaire de fichiers ne clôt pas #154.

## Définition de clôture de l'issue #154

- [ ] Chaque route est classée selon son contrat réel, ses verbes HTTP, l'authentification, le rôle, le tenant et le client appelant.
- [ ] Chaque route historique est marquée conserver / migrer / supprimer avec une dépendance et un plan.
- [ ] Les flux web, PWA et mobile sont reliés aux endpoints effectivement utilisés.
- [ ] Les routes sans tests et les points non vérifiés Production sont clairement signalés.
- [ ] L'inventaire est regénérable à partir du commit de référence et relu avant déploiement.

**Conclusion :** snapshot actualisé des modules API et pages du code versionné. Ce fichier n'affirme pas que les 98 handlers sont tous complets ou opérationnels en Production.
