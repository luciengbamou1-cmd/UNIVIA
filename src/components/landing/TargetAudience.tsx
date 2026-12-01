import styles from "./TargetAudience.module.css";

const audiences = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    title: "Direction d’établissement",
    description:
      "Suivre les opérations de présence et consulter les informations disponibles dans le périmètre autorisé de l’établissement.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
    title: "Scolarité et administration",
    description:
      "Consulter les dossiers étudiants, les classes, les cours et les informations de présence accessibles selon les permissions attribuées.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 16c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8z" />
        <path d="M7 12h10M7 16h6" />
      </svg>
    ),
    title: "Agents de pointage",
    description:
      "Utiliser un scanner QR authentifié pour associer un pointage à un établissement et à un contexte de cours autorisés.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 3v18M3 12h18" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
    title: "Équipe technique de l’établissement",
    description:
      "Préparer les comptes et les paramètres institutionnels dans les limites prévues par les rôles et les procédures d’exploitation.",
  },
];

export default function TargetAudience() {
  return (
    <section id="pour-qui" className={styles.section} aria-labelledby="audience-title">
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Publics concernés</p>
          <h2 id="audience-title" className={styles.title}>
            Pour qui est conçu UNIVIA ?
          </h2>
          <p className={styles.subtitle}>
            Les accès et les opérations dépendent du rôle, du membership actif et des modules validés pour le pilote.
          </p>
        </header>

        <div className={styles.grid} role="list">
          {audiences.map((audience, index) => (
            <article key={index} className={styles.card} role="listitem">
              <div className={styles.iconWrapper} aria-hidden="true">
                {audience.icon}
              </div>
              <h3 className={styles.cardTitle}>{audience.title}</h3>
              <p className={styles.cardDescription}>{audience.description}</p>
            </article>
          ))}
        </div>

        <p className={styles.note}>
          <strong>Périmètre actuel :</strong> aucun portail Étudiant ou Parent/Tuteur complet n’est présenté comme disponible.
          Les admissions complètes, la comptabilité générale et les fonctions académiques avancées sont hors du périmètre initial du pilote.
        </p>
      </div>
    </section>
  );
}