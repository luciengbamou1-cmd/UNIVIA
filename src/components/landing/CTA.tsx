import Link from "next/link";
import styles from "./CTA.module.css";

export default function CTA() {
  return (
    <section id="contact" className={styles.section} aria-labelledby="cta-title">
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.textContent}>
            <p className={styles.eyebrow}>Accès et prochaines étapes</p>
            <h2 id="cta-title" className={styles.title}>
              Un périmètre pilote centré sur les opérations essentielles
            </h2>
            <p className={styles.subtitle}>
              Le périmètre fonctionnel et l’état de préparation sont à confirmer avant
              toute utilisation par un nouvel établissement. Aucun formulaire de
              démonstration ni contact commercial vérifié n’est configuré sur ce site.
            </p>
          </div>
          <div className={styles.actions}>
            <Link href="/login" className={`${styles.btn} ${styles.btnPrimary}`}>
              Connexion des utilisateurs autorisés
            </Link>
            <Link href="#fonctionnalites" className={`${styles.btn} ${styles.btnSecondary}`}>
              Explorer les fonctionnalités
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}