"use client";

import { useCallback, useEffect, useState } from "react";
import { formatGnf } from "@/lib/scolarite";
import styles from "./Management.module.css";

type ClassOption = { id: string; nom: string; is_demo?: boolean };
type Props = { demoMode: boolean; classes: ClassOption[]; onChanged?: () => void };
type Course = {
  id: string;
  nom: string;
  classe_id: string;
  salle: string | null;
  jour_semaine: number;
  heure_debut: string;
  heure_fin: string;
  classes?: { nom: string } | null;
};
type Teacher = {
  id: string;
  nom: string;
  prenom: string | null;
  email: string | null;
  telephone: string | null;
  hourly_rate_gnf: number;
  archived_at: string | null;
  courses: Course[];
};
type Activity = {
  id: string;
  activity_date: string;
  subject: string;
  classe_id: string | null;
  hours: number | string;
  note: string | null;
  validated: boolean;
  validated_at: string | null;
  classes?: { nom: string } | null;
};
type PayrollRow = {
  teacher_id: string;
  teacher_name: string;
  total_hours: number | string;
  hourly_rate_gnf: number | string;
  salary_gnf: number | string;
  finalized_at?: string;
};
type ApiBody = { error?: string };

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const TODAY = new Intl.DateTimeFormat("fr-CA", {
  timeZone: "Africa/Conakry",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const CURRENT_MONTH = TODAY.slice(0, 7);

async function responseJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body && typeof body === "object" && "error" in body
      ? String((body as ApiBody).error ?? `http_${response.status}`)
      : `http_${response.status}`;
    throw new Error(error);
  }
  if (!body || typeof body !== "object") throw new Error("reponse_invalide");
  return body as T;
}

function teacherName(teacher: Pick<Teacher, "prenom" | "nom">): string {
  return [teacher.prenom, teacher.nom].filter(Boolean).join(" ");
}

function errorText(error: unknown): string {
  const labels: Record<string, string> = {
    enseignants_indisponibles: "Impossible de charger les enseignants.",
    emploi_du_temps_indisponible: "Impossible de charger les emplois du temps.",
    historique_activites_indisponible: "Impossible de charger l’historique des activités.",
    paie_indisponible: "Impossible de charger le calcul des salaires.",
    email_enseignant_duplique: "Cette adresse e-mail est déjà utilisée par un enseignant actif.",
    creation_enseignant_impossible: "Impossible de créer la fiche enseignant.",
    modification_enseignant_impossible: "Impossible de modifier la fiche enseignant.",
    champs_activite_invalides: "Vérifie la date, la matière, la classe et les heures (maximum 24 h).",
    paie_deja_finalisee: "La paie de ce mois est déjà finalisée ; les activités ne sont plus modifiables.",
    activite_deja_validee: "Cette activité est déjà validée.",
    validation_activite_impossible: "Impossible de valider cette activité.",
    enregistrement_activite_impossible: "Impossible d’enregistrer l’activité.",
    mois_non_clos: "La paie ne peut être finalisée qu’après la fin du mois.",
    aucun_enseignant: "Aucun enseignant actif à inclure dans la paie.",
    finalisation_paie_impossible: "Impossible de finaliser la paie.",
    reponse_invalide: "Réponse serveur invalide.",
  };
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "erreur_inconnue";
  return labels[message] ?? message.replaceAll("_", " ");
}

export function TeachersManager({ demoMode, classes, onChanged }: Props) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherPage, setTeacherPage] = useState(1);
  const [teacherTotal, setTeacherTotal] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [archived, setArchived] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({
    nom: "", prenom: "", email: "", telephone: "", hourly_rate_gnf: "",
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityForm, setActivityForm] = useState({
    activity_date: TODAY, subject: "", classe_id: "", hours: "", note: "",
  });
  const [payroll, setPayroll] = useState<{
    month: string;
    finalized: boolean;
    rows: PayrollRow[];
  } | null>(null);
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTeachers = useCallback(async (targetPage = teacherPage) => {
    setError("");
    setActivityPage(1);
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(targetPage), perPage: "50" });
      if (archived) params.set("archived", "1");
      if (demoMode) params.set("demo", "1");
      const result = await responseJson<{ teachers: Teacher[]; total: number }>(
        await fetch(`/api/teachers?${params}`, { credentials: "same-origin", cache: "no-store" })
      );
      setTeachers(result.teachers);
      setTeacherTotal(result.total);
      setSelectedId((current) => result.teachers.some((teacher) => teacher.id === current)
        ? current : result.teachers[0]?.id ?? "");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [archived, demoMode, teacherPage]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load the teacher roster from the API.
  useEffect(() => { void loadTeachers(); }, [loadTeachers]);

  const loadActivities = useCallback(async () => {
    if (!selectedId) return;
    try {
      const params = new URLSearchParams({ page: String(activityPage), perPage: "50" });
      if (demoMode) params.set("demo", "1");
      const result = await responseJson<{ activities: Activity[]; total: number }>(
        await fetch(`/api/teachers/${selectedId}/activities?${params}`, { credentials: "same-origin", cache: "no-store" })
      );
      setActivities(result.activities);
      setActivityTotal(result.total);
    } catch (err) {
      setError(errorText(err));
    }
  }, [activityPage, demoMode, selectedId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load activity history when the selected teacher changes.
  useEffect(() => { void loadActivities(); }, [loadActivities]);

  const loadPayroll = useCallback(async () => {
    try {
      const params = new URLSearchParams({ month });
      if (demoMode) params.set("demo", "1");
      const result = await responseJson<{ month: string; finalized: boolean; rows: PayrollRow[] }>(
        await fetch(`/api/teachers/payroll?${params}`, { credentials: "same-origin", cache: "no-store" })
      );
      setPayroll(result);
    } catch (err) {
      setError(errorText(err));
      setPayroll(null);
    }
  }, [demoMode, month]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load payroll data when the selected month changes.
  useEffect(() => { void loadPayroll(); }, [loadPayroll]);

  const resetForm = () => {
    setEditingId("");
    setForm({ nom: "", prenom: "", email: "", telephone: "", hourly_rate_gnf: "" });
  };

  const saveTeacher = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        hourly_rate_gnf: Number(form.hourly_rate_gnf),
        is_demo: demoMode,
      };
      const result = await responseJson<{ teacher: Teacher }>(await fetch(
        editingId ? `/api/teachers/${editingId}` : "/api/teachers",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      ));
      setSelectedId(result.teacher.id);
      setNotice(editingId ? "Fiche enseignant mise à jour." : "Enseignant inscrit.");
      resetForm();
      if (!editingId) setTeacherPage(1);
      await loadTeachers(editingId ? teacherPage : 1);
      onChanged?.();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const setArchivedStatus = async (teacher: Teacher) => {
    const nextArchived = !teacher.archived_at;
    if (nextArchived && !window.confirm(`Archiver ${teacherName(teacher)} ? Ses activités et ses paies validées resteront conservées.`)) return;
    setError("");
    try {
      await responseJson(await fetch(`/api/teachers/${teacher.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: nextArchived }),
      }));
      const nextPage = nextArchived && teacherTotal - 1 <= (teacherPage - 1) * 50
        ? Math.max(1, teacherPage - 1) : teacherPage;
      setTeacherPage(nextPage);
      await loadTeachers(nextPage);
      setNotice(nextArchived ? "Enseignant archivé." : "Enseignant réactivé.");
    } catch (err) {
      setError(errorText(err));
    }
  };

  const addActivity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await responseJson(await fetch(`/api/teachers/${selectedId}/activities`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...activityForm,
          hours: Number(activityForm.hours),
          is_demo: demoMode,
        }),
      }));
      setActivityForm((current) => ({ ...current, subject: "", classe_id: "", hours: "", note: "" }));
      setNotice("Activité enregistrée ; elle sera payée après validation.");
      await Promise.all([loadActivities(), loadPayroll()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const validateActivity = async (activity: Activity) => {
    if (!window.confirm(`Valider ${Number(activity.hours)} h de ${activity.subject} le ${activity.activity_date} ?`)) return;
    setError("");
    try {
      await responseJson(await fetch(`/api/teachers/activities/${activity.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ validated: true }),
      }));
      setNotice("Heures validées ; elles sont incluses dans le calcul mensuel.");
      await Promise.all([loadActivities(), loadPayroll()]);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const finalizePayroll = async () => {
    if (month >= CURRENT_MONTH || payroll?.finalized) return;
    if (!window.confirm(`Finaliser définitivement les salaires de ${month} à partir des activités validées ?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await responseJson<{ rows: PayrollRow[] }>(await fetch("/api/teachers/payroll", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, is_demo: demoMode }),
      }));
      setPayroll({ month, finalized: true, rows: result.rows });
      setNotice("Paie mensuelle finalisée et enregistrée. Les activités de ce mois sont maintenant verrouillées.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const selectedTeacher = teachers.find((teacher) => teacher.id === selectedId);
  const filteredClasses = classes.filter((item) => Boolean(item.is_demo) === demoMode);
  const currentPayrollMonth = month === CURRENT_MONTH;

  return (
    <section className={styles.manager}>
      <div className={styles.toolbar}>
        <label className={styles.field} style={{ maxWidth: 220 }}>Enseignants
          <select className={styles.select} value={archived ? "archived" : "active"} onChange={(event) => { setArchived(event.target.value === "archived"); setTeacherPage(1); }}>
            <option value="active">Enseignants actifs</option>
            <option value="archived">Enseignants archivés</option>
          </select>
        </label>
        <button className={styles.buttonSecondary} type="button" onClick={() => void loadTeachers()}>Actualiser</button>
      </div>

      <div className={styles.panel}>
        <h2 className={styles.panelTitle}>{editingId ? "Modifier la fiche enseignant" : "Inscrire un enseignant"}</h2>
        <form onSubmit={saveTeacher}>
          <div className={styles.formGrid}>
            <label className={styles.field}>Nom *
              <input className={styles.input} required maxLength={100} value={form.nom} onChange={(event) => setForm({ ...form, nom: event.target.value })} />
            </label>
            <label className={styles.field}>Prénom
              <input className={styles.input} maxLength={100} value={form.prenom} onChange={(event) => setForm({ ...form, prenom: event.target.value })} />
            </label>
            <label className={styles.field}>E-mail
              <input className={styles.input} type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label className={styles.field}>Téléphone
              <input className={styles.input} type="tel" maxLength={32} value={form.telephone} onChange={(event) => setForm({ ...form, telephone: event.target.value })} />
            </label>
            <label className={styles.field}>Tarif horaire (GNF) *
              <input className={styles.input} type="number" min="0" max="1000000000" step="1" required value={form.hourly_rate_gnf} onChange={(event) => setForm({ ...form, hourly_rate_gnf: event.target.value })} />
            </label>
          </div>
          <div className={styles.actions} style={{ marginTop: 12 }}>
            <button className={styles.button} type="submit" disabled={busy}>{busy ? "Enregistrement…" : editingId ? "Enregistrer" : "Inscrire l’enseignant"}</button>
            {editingId && <button className={styles.buttonSecondary} type="button" onClick={resetForm}>Annuler</button>}
          </div>
        </form>
        <p className={styles.hint}>Les coordonnées sont facultatives. Les matières, classes et créneaux se gèrent dans « Gestion des cours » en liant chaque cours à un enseignant inscrit.</p>
      </div>

      {error && <p className={styles.error} role="alert">{errorText(error)}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Enseignant</th><th>Contact</th><th>Tarif horaire</th><th>Matières / classes</th><th>Actions</th></tr></thead>
          <tbody>
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td className={styles.name}>
                  <button className={styles.buttonSecondary} type="button" aria-pressed={selectedId === teacher.id} onClick={() => { setSelectedId(teacher.id); setActivityPage(1); }}>
                    {teacherName(teacher)}
                  </button>
                </td>
                <td>{teacher.email ?? "—"}<br /><span className={styles.muted}>{teacher.telephone ?? ""}</span></td>
                <td>{formatGnf(Number(teacher.hourly_rate_gnf))} / h</td>
                <td>{teacher.courses.length
                  ? teacher.courses.map((course) => `${course.nom} · ${course.classes?.nom ?? "Classe"} `).join(" | ")
                  : <span className={styles.muted}>Aucun cours affecté</span>}</td>
                <td><div className={styles.actions}>
                  <button className={styles.buttonSecondary} type="button" onClick={() => {
                    setSelectedId(teacher.id);
                    setActivityPage(1);
                    setEditingId(teacher.id);
                    setForm({
                      nom: teacher.nom, prenom: teacher.prenom ?? "", email: teacher.email ?? "",
                      telephone: teacher.telephone ?? "", hourly_rate_gnf: String(teacher.hourly_rate_gnf),
                    });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}>Modifier</button>
                  <button className={styles.buttonSecondary} type="button" onClick={() => void setArchivedStatus(teacher)}>{teacher.archived_at ? "Réactiver" : "Archiver"}</button>
                </div></td>
              </tr>
            ))}
            {!loading && teachers.length === 0 && <tr><td colSpan={5} className={styles.empty}>Aucun enseignant dans cette liste.</td></tr>}
          </tbody>
        </table>
      </div>
      {loading && <p className={styles.hint}>Chargement des enseignants…</p>}
      <div className={styles.pagination}>
        <span>{teacherTotal} enseignant(s) · page {teacherPage}</span>
        <div className={styles.actions}>
          <button className={styles.buttonSecondary} type="button" disabled={teacherPage <= 1 || loading} onClick={() => setTeacherPage((page) => page - 1)}>Précédent</button>
          <button className={styles.buttonSecondary} type="button" disabled={teacherPage * 50 >= teacherTotal || loading} onClick={() => setTeacherPage((page) => page + 1)}>Suivant</button>
        </div>
      </div>

      {selectedTeacher && (
        <>
          <div className={styles.panel}>
            <h2 className={styles.panelTitle}>Emploi du temps — {teacherName(selectedTeacher)}</h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>Jour</th><th>Matière</th><th>Classe</th><th>Horaire</th><th>Salle</th></tr></thead>
                <tbody>
                  {selectedTeacher.courses.map((course) => (
                    <tr key={course.id}>
                      <td>{DAYS[course.jour_semaine] ?? "—"}</td>
                      <td className={styles.name}>{course.nom}</td>
                      <td>{course.classes?.nom ?? "—"}</td>
                      <td>{course.heure_debut.slice(0, 5)}–{course.heure_fin.slice(0, 5)}</td>
                      <td>{course.salle ?? "—"}</td>
                    </tr>
                  ))}
                  {selectedTeacher.courses.length === 0 && <tr><td colSpan={5} className={styles.empty}>Aucun cours affecté. Liez l’enseignant à un cours dans « Gestion des cours ».</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.panel}>
            <h2 className={styles.panelTitle}>Saisir une activité enseignée</h2>
            <form onSubmit={addActivity}>
              <div className={styles.formGrid}>
                <label className={styles.field}>Date *
                  <input className={styles.input} type="date" max={TODAY} required value={activityForm.activity_date} onChange={(event) => setActivityForm({ ...activityForm, activity_date: event.target.value })} />
                </label>
                <label className={styles.field}>Matière *
                  <input className={styles.input} required maxLength={120} value={activityForm.subject} onChange={(event) => setActivityForm({ ...activityForm, subject: event.target.value })} />
                </label>
                <label className={styles.field}>Classe
                  <select className={styles.select} value={activityForm.classe_id} onChange={(event) => setActivityForm({ ...activityForm, classe_id: event.target.value })}>
                    <option value="">Aucune classe liée</option>
                    {filteredClasses.map((classOption) => <option key={classOption.id} value={classOption.id}>{classOption.nom}</option>)}
                  </select>
                </label>
                <label className={styles.field}>Heures réellement enseignées *
                  <input className={styles.input} type="number" min="0.01" max="24" step="0.01" required value={activityForm.hours} onChange={(event) => setActivityForm({ ...activityForm, hours: event.target.value })} />
                </label>
                <label className={styles.field}>Note (facultative)
                  <input className={styles.input} maxLength={500} value={activityForm.note} onChange={(event) => setActivityForm({ ...activityForm, note: event.target.value })} />
                </label>
              </div>
              <div className={styles.actions} style={{ marginTop: 12 }}>
                <button className={styles.button} type="submit" disabled={busy || Boolean(selectedTeacher.archived_at)}>{busy ? "Enregistrement…" : "Enregistrer l’activité"}</button>
              </div>
            </form>
            <p className={styles.hint}>Une activité n’entre dans le salaire qu’après validation. Les heures d’un mois finalisé sont verrouillées.</p>
          </div>

          <div className={styles.panel}>
            <h2 className={styles.panelTitle}>Historique des activités</h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>Date</th><th>Matière</th><th>Classe</th><th>Heures</th><th>Note</th><th>État</th><th>Action</th></tr></thead>
                <tbody>
                  {activities.map((activity) => (
                    <tr key={activity.id}>
                      <td>{activity.activity_date}</td>
                      <td className={styles.name}>{activity.subject}</td>
                      <td>{activity.classes?.nom ?? "—"}</td>
                      <td>{Number(activity.hours).toFixed(2)}</td>
                      <td>{activity.note ?? "—"}</td>
                      <td><span className={activity.validated ? styles.status : styles.statusWarning}>{activity.validated ? "Validée" : "À valider"}</span></td>
                      <td>{activity.validated ? "—" : <button className={styles.buttonSecondary} type="button" onClick={() => void validateActivity(activity)}>Valider les heures</button>}</td>
                    </tr>
                  ))}
                  {activities.length === 0 && <tr><td colSpan={7} className={styles.empty}>Aucune activité enregistrée.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className={styles.pagination}>
              <span>{activityTotal} activités · page {activityPage}</span>
              <div className={styles.actions}>
                <button className={styles.buttonSecondary} type="button" disabled={activityPage <= 1} onClick={() => setActivityPage((page) => page - 1)}>Précédent</button>
                <button className={styles.buttonSecondary} type="button" disabled={activityPage * 50 >= activityTotal} onClick={() => setActivityPage((page) => page + 1)}>Suivant</button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className={styles.panel}>
        <h2 className={styles.panelTitle}>Calcul mensuel des salaires</h2>
        <div className={styles.toolbar}>
          <label className={styles.field} style={{ maxWidth: 220 }}>Mois de paie
            <input className={styles.input} type="month" max={CURRENT_MONTH} value={month} onChange={(event) => setMonth(event.target.value)} />
          </label>
          <button className={styles.buttonSecondary} type="button" onClick={() => void loadPayroll()}>Actualiser le calcul</button>
          <button className={styles.button} type="button" disabled={busy || currentPayrollMonth || !payroll || payroll.finalized} onClick={() => void finalizePayroll()}>
            {payroll?.finalized ? "Paie finalisée" : "Finaliser la paie"}
          </button>
        </div>
        <p className={styles.hint}>Salaire = heures réellement enseignées et validées × tarif horaire. Les activités en attente sont exclues. La finalisation n’est possible qu’après la clôture du mois et rend le relevé immuable.</p>
        {payroll?.finalized && <p className={styles.success} role="status">Relevé finalisé le {payroll.rows[0]?.finalized_at ? new Date(payroll.rows[0].finalized_at).toLocaleDateString("fr-FR") : "—"}.</p>}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>Enseignant</th><th>Heures validées</th><th>Tarif / h</th><th>Salaire {payroll?.finalized ? "final" : "estimé"}</th></tr></thead>
            <tbody>
              {(payroll?.rows ?? []).map((row) => (
                <tr key={row.teacher_id}>
                  <td className={styles.name}>{row.teacher_name}</td>
                  <td>{Number(row.total_hours).toFixed(2)} h</td>
                  <td>{formatGnf(Number(row.hourly_rate_gnf))}</td>
                  <td className={styles.name}>{formatGnf(Number(row.salary_gnf))}</td>
                </tr>
              ))}
              {payroll && payroll.rows.length === 0 && <tr><td colSpan={4} className={styles.empty}>Aucun enseignant actif pour cette période.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
