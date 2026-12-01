import styles from "./Security.module.css";

const securityFeatures = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M16 21h-8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2z" />
      </svg>
    ),
    title: "Sessions authentifiées",
    description:
      "L’application web utilise des cookies de session côté serveur. Les routes API doivent effectuer leurs propres contrôles d’authentification et d’autorisation.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: "Rôles distincts",
    description:
      "Les identités plateforme et scolaires sont séparées. Un compte scolaire doit disposer d’un membership actif dans l’établissement concerné.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    ),
    title: "Contrôles côté serveur",
    description:
      "Les nouveaux handlers tenant-scoped résolvent le contexte d’établissement et vérifient les capacités requises avant les opérations scolaires.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: "Séparation des établissements",
    description:
      "Le modèle versionné utilise des memberships et des identifiants d’établissement. La couverture des API historiques et l’application effective des policies sur Production restent à vérifier.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        <path d="M12 22v-4" />
      </svg>
    ),
    title: "Données de test séparées",
    description:
      "Les tests automatisés doivent utiliser des fixtures synthétiques. Le tenant de démonstration distant n’est pas considéré comme prêt tant que son isolation et ses données n’ont pas été auditées.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    title: "Déploiement contrôlé",
    description:
      "Les changements de schéma et de permissions suivent une procédure de revue. La présence de code ou de migrations dans le dépôt ne prouve pas leur déploiement sur l’environnement Production.",
  },
];

export default function Security() {
  return (
    <section id="securite" className={styles.section} aria-labelledby="security-title">
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M16 21h-8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2z" />
              <line x1="8" y1="7" x2="16" y2="7" />
            </svg>
          </div>
          <p className={styles.eyebrow}>Sécurité</p>
          <h2 id="security-title" className={styles.title}>
            Conception des contrôles d’accès
          </h2>
          <p className={styles.subtitle}>
            Les contrôles décrits reflètent le code versionné. Ils ne constituent ni une certification ni une attestation de la configuration Production.
          </p>
        </header>

        <div className={styles.grid} role="list">
          {securityFeatures.map((feature, index) => (
            <article key={index} className={styles.card} role="listitem">
              <div className={styles.iconWrapper} aria-hidden="true">
                {feature.icon}
              </div>
              <h3 className={styles.cardTitle}>{feature.title}</h3>
              <p className={styles.cardDescription}>{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}