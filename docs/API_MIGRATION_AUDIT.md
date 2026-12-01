# UNIVIA — Audit de migration des API opérationnelles legacy

**Issue :** #159  
**Snapshot du code :** `main` — `6069bec6feb851368522244b615a8be68836098f` — 1 décembre 2026  
**Inventaire complémentaire :** `docs/INVENTORY_API_ROUTES.md`.

> Ce document remplace les anciens nombres « 23 legacy / 35 tenant-scoped » et le taux « 41 % ». Ces mesures mélangeaient route handlers et opérations HTTP, omettaient les routes ajoutées depuis le 30 novembre et ne distinguaient pas les API partagées des API opérationnelles scolaires. Aucun pourcentage global n'est publié : les routes ne sont pas strictement équivalentes une à une.

## 1. État du code versionné

| Groupe | Modules de route | Interprétation |
|---|---:|---|
| Tous les handlers `src/app/api/**/route.ts` | 109 | Fichiers de handlers, pas nombre de verbes HTTP |
| Tenant-scoped `/api/schools/{slug}` | 46 | Résolution explicite d'un membership et filtrage tenant à vérifier handler par handler |
| Plateforme `/api/platform` | 6 | Métadonnées plateforme, séparées des données scolaires |
| API opérationnelles historiques listées ci-dessous | 26 | Routes historiques à migrer, déprécier ou justifier |
| Autres routes partagées/publiques/post-MVP | 31 | Auth, admin, admissions, notifications, entitlements, activité |

Les 46 modules tenant-scoped ne remplacent pas automatiquement les 26 modules opérationnels historiques. Les chemins détail/export/import et les clients appelants doivent être comparés explicitement.

## 2. Correspondance des routes opérationnelles

| Route historique | Cible tenant-scoped | État au snapshot |
|---|---|---|
| `/api/attendance` | `/api/schools/{slug}/attendance` | Partiel : collection tenant-scoped présente ; détail historique à migrer |
| `/api/attendance/{id}` | — | À migrer : pas de handler tenant-scoped par identifiant |
| `/api/attendance/export` | `/api/schools/{slug}/attendance/export` | Présent côté tenant ; comparer filtres et colonnes |
| `/api/cartes/qr` | `/api/schools/{slug}/cards/qr` | Partiel : nouvelle page QR tenant ; dashboard historique encore legacy |
| `/api/comptabilite` | `/api/schools/{slug}/accounting` | Présent côté tenant ; tests et release finance bloqués par #113 |
| `/api/comptabilite/depense` | `/api/schools/{slug}/accounting/expenses` | Présent côté tenant ; revue finance requise |
| `/api/comptabilite/export` | — | À migrer : pas d'export finance tenant identifié |
| `/api/courses` | `/api/schools/{slug}/courses` | Collection tenant présente ; routes item legacy à traiter séparément |
| `/api/courses/{id}` | — | À migrer : pas de handler tenant-scoped item update/delete |
| `/api/dashboard` | `/api/schools/{slug}/overview` | Partiel : overview tenant présent ; DashboardClient historique encore legacy |
| `/api/dashboard/export` | — | À migrer : pas d'équivalent direct identifié |
| `/api/scan/context` | `/api/schools/{slug}/scan/context` | Mapping client présent ; fail-closed dans PR #267, fusionnée |
| `/api/scan` | `/api/schools/{slug}/scan` | Mapping client présent ; fail-closed dans PR #267, fusionnée |
| `/api/scolarite` | `/api/schools/{slug}/school-life` | Présent côté tenant ; mapping fonctionnel à valider |
| `/api/scolarite/frais` | `/api/schools/{slug}/school-life/fees` | Présent côté tenant ; décision finance/scolarité #190 requise |
| `/api/scolarite/reglement` | `/api/schools/{slug}/accounting/payments` | Mapping possible, mais les responsabilités/écritures doivent être validées |
| `/api/scolarite/reglements` | — | À migrer : lecture des règlements distincte non confirmée |
| `/api/scolarite/export` | — | À migrer : export complet scolarité tenant non identifié |
| `/api/students` | `/api/schools/{slug}/students` | Présent côté tenant ; UI principale tenant utilise la route |
| `/api/students/{id}` | — | À migrer : pas de handler tenant-scoped item update/archive |
| `/api/students/import` | `/api/schools/{slug}/students/import` | Endpoint tenant-scoped livré par PR #268 fusionnée (`9ef3679`) ; prévisualisation, reprise et rapport d'erreurs restent à valider (#222) |
| `/api/teachers` | `/api/schools/{slug}/teachers` | Collection tenant présente ; parcours CRUD à compléter |
| `/api/teachers/{id}` | — | À migrer : update item tenant non identifié |
| `/api/teachers/{id}/activities` | `/api/schools/{slug}/teachers/{teacherId}/activities` | Présent côté tenant ; tests par rôle à compléter |
| `/api/teachers/activities/{id}` | `/api/schools/{slug}/teachers/{teacherId}/activities/{activityId}` | Présent côté tenant ; mapping parent/enfant à valider |
| `/api/teachers/payroll` | — | À migrer : aucune route payroll tenant-scoped confirmée |

## 3. Handlers historiques recensés (26)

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

## 4. Handlers tenant-scoped recensés (40)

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
- `/schools/{slug}/members/[userId]/route.ts`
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
- `/schools/{slug}/subscription/invoices/[invoiceId]/route.ts`
- `/schools/{slug}/subscription/invoices/route.ts`
- `/schools/{slug}/subscription/route.ts`
- `/schools/{slug}/subscription/usage/route.ts`
- `/schools/{slug}/support/incidents/[id]/route.ts`
- `/schools/{slug}/support/incidents/route.ts`
- `/schools/{slug}/support/tickets/[id]/route.ts`
- `/schools/{slug}/support/tickets/route.ts`
- `/schools/{slug}/teachers/{teacherId}/activities/{activityId}/route.ts`
- `/schools/{slug}/teachers/{teacherId}/activities/route.ts`
- `/schools/{slug}/teachers/route.ts`
- `/schools/{slug}/ues/route.ts`

## 5. Flux partagés, plateforme et post-MVP

Ces modules ne doivent pas être comptés comme API scolaires legacy à migrer mécaniquement :
- Authentification et contexte de compte : `/api/auth/*`.
- Administration et comptes plateforme : `/api/admin/*`, `/api/platform/*`.
- Admissions candidat : `/api/admissions/*` ; endpoints présents, workflow candidat complet post-MVP selon #144.
- Abonnements et permissions : `/api/entitlements/*`, `/api/platform/plans/*`, `/api/schools/{slug}/subscription/*`.
- Notifications : `/api/notifications/*` et `/api/admissions/candidates/me/notifications`.
- Support tickets/incidents tenant-scoped : `/api/schools/{slug}/support/tickets/*` et `/api/schools/{slug}/support/incidents/*` (PR #282 fusionnée ; UI, pièces jointes et exercice réel non attestés).
- Support et accès temporaires plateforme : `/api/support/requests/*` et `/api/support/grants/*` (5 modules ; UI opérationnelle et exercice réel non attestés).

## 6. Cartographie des clients

| Client | État actuel |
|---|---|
| Dashboard historique | Le composant historique appelle encore plusieurs API non tenant-scoped ; migration progressive requise |
| Espaces `/[slug]` | Les pages étudiants, classes, présences, QR, scolarité et comptabilité utilisent des handlers tenant-scoped, mais les opérations CRUD et droits fins ne sont pas toutes complètes |
| Scanner PWA | Le client résout le contexte via `/api/auth/context` et mappe les appels vers les handlers tenant-scoped ; le refus sans slug est livré par PR #267 fusionnée. Les tests sur appareils et réseau restent à faire (#215, #219) |
| Mobile Expo | Le helper mappe les routes scanner vers le tenant ; le refus sans token/slug est livré par PR #267 fusionnée. Files hors ligne/single identity et essai sur appareil restent à vérifier (#216, #219) |
| Import étudiant | L'ancienne route `/api/students/import` demeure ; l'endpoint tenant `/api/schools/{slug}/students/import` est fusionné dans PR #268. La prévisualisation, les reprises et le rapport d'erreurs restent à valider (#222) |
| Support établissement | Les API tickets/incidents tenant et requêtes/grants plateforme sont présentes après PR #282 ; les écrans de support, pièces jointes et exercice restent à livrer (#237, #243) |

## 7. Plan de migration

### Phase 1 — fermer les écarts de lecture
- Vérifier chaque nouvel espace `/[slug]` utilise les routes tenant-scoped.
- Migrer les vues historiques qui ont un équivalent.
- Ajouter tests positifs et négatifs pour deux memberships synthétiques, y compris changement de slug.

### Phase 2 — migrer les écritures et le cycle de vie
- Ajouter les handlers tenant-scoped manquants par ressource et identifiant.
- Préserver les validations serveur, les contraintes d'unicité et l'idempotence.
- Vérifier que `school_id` et `is_demo` proviennent exclusivement du contexte serveur.
- Couvrir import, archivage, corrections et suppression logique avant toute bascule client.

### Phase 3 — finance et RH
- Finaliser le périmètre produit/finance de #190 avant d'étendre les écritures.
- Ajouter les handlers tenant-scoped payroll seulement après décision RH et tests de calcul.
- Ne pas réactiver la comptabilité Production avant la porte #113.

### Phase 4 — PWA/mobile/QR
- Conserver uniquement les routes tenant-scoped pour les opérations scanner après merge et validation de PR #267.
- Lier chaque élément de file offline au tenant et au compte d'origine ; traiter la quarantaine/changement d'identité dans #216/#219.
- Migrer les écrans QR historiques et valider l'impression (#214).

### Phase 5 — déprécier
- N'ajouter aucun header de dépréciation avant que tous les clients connus soient migrés et testés.
- Ne supprimer aucun handler historique avant preuve d'absence d'appelant, plan de rollback et décision du mainteneur.
- Aucune suppression ou migration distante sur Production sans autorisation explicite, sauvegarde vérifiée, plan d'exécution/retour et revue humaine (#130/#157).

## 8. Critères restant à satisfaire

- [ ] Chaque handler historique a une décision documentée : conserver, migrer ou supprimer.
- [ ] Les chemins détail, export, import et actions RH ont un équivalent tenant-scoped ou une justification documentée.
- [ ] Les clients dashboard, PWA et Expo sont reliés à leurs appels réels ; aucun fallback global sans membership.
- [ ] Les tests couvrent au minimum deux tenants synthétiques, chaque rôle concerné, accès direct et références croisées.
- [ ] Les routes legacy ne sont dépréciées qu'après migration client observée et période de grâce.
- [ ] Les écarts entre migrations versionnées et Production sont résolus par voie autorisée (#157).

**Statut : en cours.** L'audit et la correspondance ont été actualisés ; les migrations de clients, handlers manquants et tests d'isolation restent à terminer.
