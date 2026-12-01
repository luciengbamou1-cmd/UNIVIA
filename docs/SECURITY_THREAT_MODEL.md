# UNIVIA — Modèle de menaces et revue de sécurité préliminaire

**Issue de suivi :** #226  
**Version :** 1.1 — 1 décembre 2026  
**Statut :** analyse documentaire et code préliminaire ; revue humaine et validation Production non attestées.

> Ce document ne constitue pas une certification de sécurité ni une preuve que toutes les migrations, policies RLS, buckets ou contrôles sont déployés sur Production.

## 1. Périmètre et limites de preuve

Le dépôt comprend une application web Next.js, une PWA scanner, une application Expo, des routes API, des migrations Supabase et des tests automatisés. Le contenu de ces fichiers prouve la présence de code versionné, pas son déploiement ni son comportement dans le projet Production.

La CI GitHub Actions du 1 décembre 2026, run #46572850627, a réussi sur le commit ba02cfd850a5cf585adaece2cbc3f5551eb26e8f pour l'installation/validation des dépendances, lint, tests unitaires, typecheck et build web. Ce résultat ne vérifie pas les policies PostgreSQL réelles, les comptes Auth, les objets Storage ou les données Production.

Le rapport de réconciliation #157 signale des écarts entre migrations versionnées et historique distant au moment de son inspection. Il doit être revalidé avant toute opération. Le présent document ne déclare pas que RLS est actif sur toutes les tables Production ni que les migrations récentes y ont été appliquées.

## 2. Principes d'architecture à préserver

- Le compte scolaire appartient à un seul établissement (single).
- Le rôle plateforme DEV est distinct des rôles scolaires et n'accorde pas d'accès transversal implicite.
- L'accès scolaire dépend d'un membership actif, du rôle/capacité, du contexte tenant et, lorsque requis, de l'entitlement.
- Les contrôles doivent exister côté serveur et, pour les tables concernées, dans les policies RLS.
- Les fichiers privés nécessitent contrôle d'accès à la ressource et URL signée de durée limitée.
- Les tests et exemples utilisent des fixtures synthétiques et ne touchent pas aux dossiers clients.

La matrice de rôle actuelle est documentée dans docs/ADMIN_ROLES.md et docs/architecture/permissions-matrix.md. Les écarts entre routes historiques et routes tenant-scoped restent à suivre dans #159.

## 3. Menaces à examiner

| Domaine | Menace | Contrôle attendu | Preuve nécessaire |
|---|---|---|---|
| Auth / sessions | Vol, rejeu ou fixation de session | Cookies sûrs, rotation, invalidation et validation serveur | Tests d'intégration et revue configuration |
| Autorisation | Confusion DEV / rôle scolaire | Garde plateforme séparé, pas de membership implicite | Tests positifs/négatifs et revue humaine |
| Tenant | IDOR ou référence d'une autre école | Tenant dérivé du membership et vérifié côté serveur | Tests entre deux tenants et vérification RLS |
| API historiques | Contournement du tenant par endpoint ancien | Migration ou dépréciation contrôlée des endpoints legacy | Inventaire clients, tests et plan de retrait (#159) |
| Abonnement | Module accessible malgré absence d'entitlement | Vérifier tenant actif + permission + entitlement côté serveur | Tests sur chaque point d'entrée pertinent (#209) |
| Storage | URL publique ou accès à un fichier d'un autre tenant | Bucket privé, ownership et URL signée | Policies et objets observés en Production |
| Import / export | Fuite, injection ou export trop large | Validation, limites, pagination et autorisation tenant | Tests négatifs et vérification de contenu |
| Scan hors ligne | Double présence ou mauvais contexte | Idempotence, queue persistante et revalidation côté serveur | Tests perte réseau, reprise, doublons et session expirée |
| Données personnelles | Collecte ou conservation excessive | Minimisation, accès restreint et politique validée | Revue juridique et inventaire des flux |
| Audit / support | Accès non tracé ou données trop visibles | Audit append-only, accès minimal, support limité | Tests et revue humaine |

## 4. État des composants versionnés

Les éléments suivants existent dans le dépôt et disposent de tests ou d'une documentation associée : garde d'accès plateforme, matrice de permissions scolaires, routes tenant-scoped, journalisation d'audit, helper d'URL de photo, règles de rate limiting et tests synthétiques d'isolation.

Ils ne sont pas déclarés déployés ou validés sur Production par cette seule constatation. En particulier :
- l'existence d'une migration de bucket privé ne prouve pas que le bucket Production est privé ni que tous les objets historiques ont été déplacés ;
- l'existence de policies RLS dans un fichier SQL ne prouve pas qu'elles sont installées sur Production ;
- les tests Node avec mocks/fixtures ne remplacent pas un test réel PostgreSQL/RLS ;
- la présence de routes tenant-scoped ne prouve pas que tous les clients ont cessé d'utiliser les endpoints legacy ;
- le code d'entitlements ne prouve pas que chaque page, API, export, tâche et client mobile l'applique.

## 5. État des risques et portes de sortie

| Risque | État de traitement | Porte de sortie |
|---|---|---|
| Rôles plateforme et scolaires confondus | Correctif et tests versionnés dans les commits récents | Revue Auth/RLS et contrôle Production |
| Accès legacy hors tenant | Audit documenté, endpoints legacy encore signalés dans #159 | Migrer les clients, tester, déprécier après validation |
| Migrations Production en écart | Écarts documentés dans #157 | Réconciliation relue, sauvegarde et autorisation avant application |
| Photos et documents privés | Helpers et migrations présents dans le dépôt | Vérifier policies, bucket, objets et accès réels |
| Contrôle d'entitlements incomplet | Service et tables en cours de développement | Couverture de tous les points d'entrée et tests par état/rôle |
| Support plateforme | Aucun accès transversal implicite selon docs/ADMIN_ROLES.md | Toute exception nécessite le flux audité #243 |
| Confidentialité et conservation | Inventaire préliminaire, validations compétentes à obtenir | Clôturer les actions de #227 |
| Incident / restauration | Procédures documentées, exercice réel non attesté | Revue à blanc et test de restauration autorisés |

## 6. Revue humaine requise

Les éléments suivants ne sont pas considérés comme approuvés tant qu'une preuve datée n'est pas ajoutée :

| Point | Relecteur attendu | État |
|---|---|---|
| Migrations et policies RLS Production | Mainteneur / relecteur technique autorisé | À réaliser |
| Auth, rôles et service role | Mainteneur / relecteur sécurité | À réaliser |
| Storage, photos et documents | Mainteneur / relecteur sécurité | À réaliser |
| Threat model et risques résiduels | Mainteneur | À valider |
| Confidentialité et conservation | Conseil compétent / responsable données | À valider séparément dans #227 |

## 7. Procédure de vérification

1. Lire AGENTS.md, CONTRIBUTING.md et les instructions locales applicables.
2. Examiner le diff et les migrations sur une branche dédiée.
3. Exécuter les tests de la CI avec données synthétiques et mocks.
4. Vérifier chaque endpoint concerné, y compris les appels directs et les refus.
5. Faire relire les changements Auth/RLS/Storage/SQL avant merge.
6. Pour Production : inventaire strictement en lecture seule d'abord. Toute mutation exige autorisation écrite explicite, sauvegarde vérifiée, plan d'exécution/retour et revue humaine.
7. Documenter séparément les preuves CI, les observations Production et les points non vérifiés.

## 8. Conclusion

La présence de protections dans le code est une base de travail, pas une attestation de sécurité opérationnelle. À la date de cette version, le rapport est préliminaire ; les vérifications Production, les revues humaines et plusieurs portes de sortie restent ouvertes. Ne pas qualifier la posture générale de « sécurisée » ou « certifiée » avant obtention de ces preuves.
