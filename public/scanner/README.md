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
