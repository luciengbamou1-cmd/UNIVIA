# UNIVIA — Scanner PWA

Application mobile-first de pointage (agents de salle), servie depuis `/scanner/`.

## Données réelles

- Connexion : `POST /api/auth/login` (cookies httpOnly same-origin).
- Contexte : après résolution de `GET /api/auth/context`, la PWA exige un
  membership actif et appelle `GET /api/schools/{slug}/scan/context`.
- Pointage : `POST /api/schools/{slug}/scan` (validation serveur : élève,
  cours actif, salle et anti-doublon).
- Compteur : `GET /api/schools/{slug}/scan/dashboard` (effectif et présents
  confirmés du cours).
- Si aucun slug d'établissement valide n'est résolu, les appels opérationnels
  échouent sans repli vers les anciennes routes globales.

Aucune donnée simulée. La file hors ligne est persistée en **IndexedDB**
(`vc-scanner`) ; un pointage hors ligne reste **EN ATTENTE** jusqu'à
confirmation du serveur. Un doublon renvoyé par le serveur à la synchronisation
est confirmé, pas une erreur.

## Contexte de pointage

Plusieurs cours peuvent être actifs en même temps. Le serveur **refuse le
pointage ambigu** (`cours_ambigu`) : l'agent choisit le cours (écran de
contexte) et peut préciser la salle du portique.

## Performance / connectivité faible

- **Décodage QR sans téléchargement** : `lib/qr.js` utilise en priorité
  l'API native `BarcodeDetector` (Chrome/Android). La librairie
  `vendor/html5-qrcode.min.js` (≈ 360 Ko) n'est chargée **qu'en repli**, à la
  demande — elle n'est donc plus sur le chemin critique de démarrage.
- **Service worker** : coquille mise en cache individuellement (`allSettled`),
  l'installation réussit même si un fichier échoue ; assets en
  *stale-while-revalidate*.
- **Cache navigateur** : assets statiques `/scanner/*` en `max-age=604800,
  stale-while-revalidate` ; `index.html` et `service-worker.js` revalidés.

## Développement

```bash
npm run dev            # serveur Next.js (API + dashboard)
# scanner : http://localhost:3000/scanner/   (ou derrière le build)
```

L'écran de connexion utilise Supabase Auth, puis le serveur résout le membership actif et le rôle du compte. Un compte sans établissement ou sans rôle autorisé pour le pointage ne peut pas accéder aux opérations du scanner.

## File hors ligne et changement de compte

Chaque nouveau pointage conservé hors ligne est lié à l'identifiant utilisateur et au slug d'établissement obtenus depuis `/api/auth/context`. La file n'est rejouée que si le serveur confirme que le compte et l'établissement courants correspondent à cette origine.

- Une file créée par un autre compte ou un autre établissement passe à l'état **ISOLÉ** et n'est jamais envoyée au tenant courant.
- Les entrées historiques dépourvues de métadonnées d'origine sont également isolées ; leur origine ne peut pas être devinée.
- Une absence de contexte serveur ne déclenche aucun rejeu. Les points restent conservés tant que leur identité n'est pas vérifiable.
- La déconnexion ne supprime pas les pointages locaux. La suppression de la file reste une action explicite, avec confirmation.
- Dans l'application mobile, les éléments isolés apparaissent dans l'historique avec leur statut. Ils ne comptent pas comme des présences confirmées.

Cette protection privilégie la conservation et l'isolation : un pointage d'origine incertaine peut nécessiter une revue manuelle, mais ne doit jamais être imputé automatiquement à un autre établissement.
