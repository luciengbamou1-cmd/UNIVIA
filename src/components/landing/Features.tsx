import styles from "./Features.module.css";

const featureGroups = [
  {
    category: "Présences et pointage QR",
    features: [
      { title: "Cartes QR", description: "Un identifiant QR associé à un dossier étudiant. Le QR facilite le pointage, mais ne remplace pas une vérification d’identité." },
      { title: "Contexte du cours", description: "Le scanner utilise le contexte de l’établissement et les cours disponibles pour la classe." },
      { title: "Validation côté serveur", description: "Le serveur vérifie le dossier, le contexte du cours et les doublons avant de confirmer une présence." },
      { title: "État de synchronisation", description: "Un pointage qui n’a pas reçu de confirmation serveur reste en attente et ne doit pas être compté comme validé." },
    ],
  },
  {
    category: "Suivi opérationnel",
    features: [
      { title: "Gestion des dossiers", description: "Les espaces établissement proposent la consultation et certaines opérations sur les étudiants, les classes et les cours." },
      { title: "Consultation des présences", description: "Les vues disponibles permettent de consulter des présences selon le périmètre et les autorisations du compte." },
      { title: "Filtres et exports ciblés", description: "Des rapports de présence et exports CSV existent ; leurs filtres et périmètres doivent être vérifiés selon la version utilisée." },
      { title: "Cartes imprimables", description: "Un espace dédié permet de préparer des cartes QR ; la migration de toutes les anciennes vues et les tests d’impression restent en cours." },
    ],
  },
  {
    category: "Cadre du pilote",
    features: [
      { title: "Établissement et année académique", description: "Le socle versionné prend en charge les structures d’établissement et les référentiels académiques nécessaires au périmètre pilote." },
      { title: "Accès par établissement", description: "Les nouveaux espaces établissement résolvent le membership côté serveur et séparent les rôles plateforme des rôles scolaires." },
      { title: "Périmètre limité", description: "Le pilote vise les opérations essentielles ; il ne constitue pas un ERP universitaire complet ni une certification de conformité." },
      { title: "Fonctions conditionnelles", description: "Les modules financiers et les migrations Production restent soumis à des validations métier, techniques et opérationnelles." },
    ],
  },
];

export default function Features() {
  return (
    <section id="fonctionnalites" className={styles.section} aria-labelledby="features-title">
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Fonctionnalités</p>
          <h2 id="features-title" className={styles.title}>
            Ce que UNIVIA fait pour votre établissement
          </h2>
          <p className={styles.subtitle}>
            Des outils concrets pour le pointage, le suivi, la gestion académique et financière.
          </p>
        </header>

        <div className={styles.groups} role="list">
          {featureGroups.map((group, groupIndex) => (
            <article key={groupIndex} className={styles.group} role="listitem">
              <header className={styles.groupHeader}>
                <h3 className={styles.groupTitle}>{group.category}</h3>
              </header>
              <ul className={styles.featureList}>
                {group.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className={styles.featureItem}>
                    <div className={styles.featureIcon} aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </div>
                    <div className={styles.featureContent}>
                      <h4 className={styles.featureTitle}>{feature.title}</h4>
                      <p className={styles.featureDescription}>{feature.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}