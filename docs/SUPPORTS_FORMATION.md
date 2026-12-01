# UNIVIA — Supports de formation et de démonstration

**Issue de suivi :** #236  
**Version :** 1.1 — 1 décembre 2026  
**Statut :** scripts pédagogiques préparatoires ; aucune session ni démonstration opérationnelle n'est attestée.

## Prérequis et sécurité

Les documents antérieurs faisaient référence à un tenant de démonstration « Institut Horizon », à des comptes @horizon.test, à des élèves, QR codes et paiements fictifs en Production, et indiquaient que ces données étaient accessibles à tous les comptes. Ces affirmations ne sont pas vérifiées et ne doivent pas être utilisées.

L'issue #228 — audit et sécurisation du tenant de démonstration — reste ouverte. En conséquence :

- Aucun tenant de démonstration, utilisateur de test, mot de passe ou jeu de données en Production n'est présumé disponible.
- Ne créer aucune donnée fictive dans les établissements réels.
- Ne pas partager des identifiants entre participants.
- Les exercices techniques utilisent les fixtures synthétiques et mocks en CI, jamais les vrais dossiers.
- Une démonstration avec un tenant distant ne pourra avoir lieu qu'après audit, autorisation explicite, revue humaine et consignes d'accès/révocation.
- Les modules présentés doivent être vérifiés au moment de la session ; une route API ou une page isolée ne prouve pas un parcours complet.

## Objectif de formation

Former les équipes à comprendre les flux et les responsabilités, sans présenter comme disponible une fonction qui n'a pas été validée dans l'application cible.

Pour chaque session, le formateur renseigne : version du produit, rôle testé, environnement autorisé, prérequis, résultats réels, limites, incidents et décision de validation.

## 1. Direction d'établissement

**Objectif pédagogique :** comprendre la vue de pilotage, les responsabilités de validation et le suivi des opérations.

Scénario documentaire :
1. Vérifier l'identité et le rôle attribué au directeur.
2. Identifier les indicateurs qui sont réellement alimentés par les données du tenant.
3. Examiner un rapport ou export autorisé et contrôler son périmètre.
4. Identifier les opérations qui nécessitent une validation de la scolarité ou de la comptabilité.
5. Tester les refus d'accès à un autre établissement avec comptes de test isolés.

**À vérifier avant une démonstration réelle :** navigation et filtres disponibles, données affichées, export, droits serveur et cloisonnement tenant.

## 2. Scolarité / Registrar

**Objectif pédagogique :** comprendre la gestion des dossiers et les contrôles administratifs.

Scénario documentaire :
1. Vérifier l'accès accordé au rôle registrar.
2. Examiner la création, la modification ou l'archivage d'un dossier lorsqu'un parcours complet est disponible.
3. Vérifier les contrôles de champs et les erreurs.
4. Examiner le parcours d'inscription administrative et le distinguer de l'inscription pédagogique.
5. Vérifier que les exports ne sortent pas du tenant autorisé.

**Limite :** les transitions, pièces requises, règles d'admission et durées de conservation restent propres aux décisions institutionnelles validées.

## 3. Comptabilité

**Objectif pédagogique :** distinguer frais dus par les étudiants, paiements reçus, dépenses et facturation SaaS UNIVIA.

Scénario documentaire :
1. Vérifier que le module est activé et que le rôle possède la permission correspondante.
2. Examiner le détail d'un frais, paiement ou dépense avec des données fictives dans un harness de test.
3. Contrôler les totaux, dates, reçus et exports.
4. Tester les refus pour un utilisateur sans droit financier.
5. Vérifier que les factures SaaS ne sont jamais confondues avec les paiements étudiants.

**Limite :** ne pas réactiver ou présenter les vues financières Production tant que la porte de livraison #113 n'est pas satisfaite et autorisée.

## 4. Enseignants

**Objectif pédagogique :** expliquer les affectations, les séances et la validation des heures.

Scénario documentaire :
1. Vérifier l'affectation réelle et le périmètre de cours.
2. Distinguer heures planifiées, heures effectuées et heures validées.
3. Vérifier la règle de séance annulée, absence ou séance partielle.
4. Contrôler que seuls les éléments validés entrent dans un calcul de rémunération.
5. Comparer le détail du calcul à la règle institutionnelle approuvée.

**Limite :** les règles de paie ne sont pas décidées par UNIVIA. L'issue #265 exige encore des validations et des tests spécifiques.

## 5. Agent de pointage / Scanner PWA

Objectif : expliquer le scan QR, les confirmations serveur, les doublons et les limites du mode hors ligne.

Un scan en attente n'est pas une présence confirmée. La confirmation doit venir du serveur. Ne jamais utiliser une carte ou un QR associé à un étudiant réel pour une démonstration.

Avant toute pratique réelle, vérifier la session, le tenant, les droits de l'agent, la file hors ligne, les retries et la prévention des doublons sur un jeu de test autorisé.

## 6. Étudiant, candidat et parent/tuteur

Présenter uniquement les portails et parcours effectivement livrés et approuvés. Les endpoints API de candidature ne prouvent pas que l'espace candidat, les portails étudiants ou parents sont terminés. Ne pas simuler une admission, un consentement parental ou une publication de résultats comme une décision officielle.

## 7. Super Admin plateforme / DEV

Expliquer la séparation entre identité plateforme et membership scolaire. Le rôle DEV permet l'administration des métadonnées explicitement autorisées ; il ne donne pas un accès transversal aux dossiers des écoles. Le support temporaire et audité reste un chantier distinct (#243).

## 8. Démonstration commerciale

Tant que le tenant de démonstration #228 n'est pas audité et autorisé, privilégier une présentation statique ou une visite de code et de captures construites avec des données synthétiques hors Production. Mentionner clairement ce qui est :
- disponible et testé dans le périmètre indiqué ;
- implémenté uniquement côté API ou en cours d'intégration ;
- planifié ou bloqué par une décision institutionnelle ;
- non vérifié sur Production.

Ne pas promettre une disponibilité, une conformité juridique, une comptabilité générale, des admissions de bout en bout, des résultats LMD publiables ou un SLA sans preuves spécifiques.

## 9. Fiche de session

| Champ | Valeur à renseigner |
|---|---|
| Établissement / contexte | |
| Date et formateur | |
| Version / commit testé | |
| Rôle testé | |
| Environnement autorisé | |
| Scénarios exécutés | |
| Résultats observés | |
| Limites / défauts | |
| Actions de suivi / responsable | |
| Validation du participant | |

## 10. Checklist du formateur

- [ ] L'environnement de formation a été explicitement autorisé et son statut vérifié.
- [ ] Les jeux de données sont synthétiques et ne contiennent aucune donnée réelle.
- [ ] Les comptes sont individuels, à privilèges minimaux et révocables.
- [ ] Les fonctionnalités montrées ont été vérifiées sur la version testée.
- [ ] Les permissions, limites et états d'erreur sont expliqués.
- [ ] Aucun accès transversal ou partage de mot de passe n'est utilisé.
- [ ] Les retours et défauts sont consignés.

**Aucun compte, mot de passe, dataset ou tenant de démonstration n'est fourni par ce document.**
