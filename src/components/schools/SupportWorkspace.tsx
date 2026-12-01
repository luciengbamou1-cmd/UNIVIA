"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Ticket = {
  id: string;
  reference: string;
  category: "technique" | "produit" | "securite" | "donnees_personnelles" | "finance";
  priority: "P0" | "P1" | "P2" | "P3";
  status: string;
  subject: string;
  description: string;
  created_at: string;
};

type Incident = {
  id: string;
  reference: string;
  severity: "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
  status: string;
  summary: string;
  impact: string | null;
  detected_at: string;
};

type Props = {
  slug: string;
  canManage: boolean;
};

const TICKET_STATUSES = [
  "nouveau",
  "triage",
  "affecte",
  "en_cours",
  "attente_client",
  "resolu",
  "ferme",
  "annule",
] as const;

const INCIDENT_STATUSES = [
  "detecte",
  "confirme",
  "contenu",
  "en_recuperation",
  "resolu",
  "cloture",
] as const;

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error ?? "erreur_support");
  return body as T;
}

export default function SupportWorkspace({ slug, canManage }: Props) {
  const base = `/api/schools/${encodeURIComponent(slug)}/support`;
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [category, setCategory] = useState<Ticket["category"]>("technique");
  const [priority, setPriority] = useState<Ticket["priority"]>("P3");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [incidentSeverity, setIncidentSeverity] = useState<Incident["severity"]>("SEV-4");
  const [incidentSummary, setIncidentSummary] = useState("");
  const [incidentImpact, setIncidentImpact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const ticketResult = await readJson<{ tickets: Ticket[] }>(
        await fetch(`${base}/tickets`, { credentials: "same-origin", cache: "no-store" })
      );
      setTickets(ticketResult.tickets);
      if (canManage) {
        const incidentResult = await readJson<{ incidents: Incident[] }>(
          await fetch(`${base}/incidents`, { credentials: "same-origin", cache: "no-store" })
        );
        setIncidents(incidentResult.incidents);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "support_indisponible");
    }
  }, [base, canManage]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch(`${base}/tickets`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, priority, subject, description }),
      }));
      setSubject("");
      setDescription("");
      setNotice("Demande de support créée.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ticket_non_cree");
    } finally {
      setBusy(false);
    }
  }

  async function updateTicket(ticketId: string, status: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch(`${base}/tickets/${ticketId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }));
      setNotice("Statut du ticket enregistré.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ticket_non_modifie");
    } finally {
      setBusy(false);
    }
  }

  async function createIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch(`${base}/incidents`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          severity: incidentSeverity,
          summary: incidentSummary,
          impact: incidentImpact || null,
        }),
      }));
      setIncidentSummary("");
      setIncidentImpact("");
      setNotice("Incident enregistré.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "incident_non_cree");
    } finally {
      setBusy(false);
    }
  }

  async function updateIncident(incidentId: string, status: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch(`${base}/incidents/${incidentId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }));
      setNotice("Étape de l'incident enregistrée.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "incident_non_modifie");
    } finally {
      setBusy(false);
    }
  }

  const fieldStyle = { display: "grid", gap: 6, color: "#526780", fontSize: 13, fontWeight: 600 } as const;
  const inputStyle = { minHeight: 42, padding: "9px 11px", border: "1px solid #d5dee8", borderRadius: 8, background: "#fff", color: "#172b45", font: "inherit" } as const;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {error ? <p role="alert" style={{ margin: 0, color: "#9c3f32" }}>{error}</p> : null}
      {notice ? <p role="status" style={{ margin: 0, color: "#24634b" }}>{notice}</p> : null}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}>
        <article style={{ padding: 18, border: "1px solid #dce4ed", borderRadius: 10, background: "#fff" }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Créer une demande</h2>
          <form onSubmit={createTicket} style={{ display: "grid", gap: 10 }}>
            <label style={fieldStyle}>Catégorie
              <select style={inputStyle} value={category} onChange={(event) => setCategory(event.target.value as Ticket["category"])}>
                <option value="technique">Technique</option>
                <option value="produit">Produit</option>
                <option value="securite">Sécurité</option>
                <option value="donnees_personnelles">Données personnelles</option>
                <option value="finance">Finance</option>
              </select>
            </label>
            <label style={fieldStyle}>Priorité
              <select style={inputStyle} value={priority} onChange={(event) => setPriority(event.target.value as Ticket["priority"])}>
                <option value="P0">P0 — critique</option>
                <option value="P1">P1 — urgente</option>
                <option value="P2">P2 — normale</option>
                <option value="P3">P3 — faible</option>
              </select>
            </label>
            <label style={fieldStyle}>Sujet
              <input style={inputStyle} required minLength={3} maxLength={160} value={subject} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label style={fieldStyle}>Description
              <textarea style={{ ...inputStyle, minHeight: 110, resize: "vertical" }} required minLength={3} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <button type="submit" disabled={busy} style={{ minHeight: 42, border: 0, borderRadius: 8, background: "#173f70", color: "#fff", fontWeight: 650 }}>
              {busy ? "Enregistrement…" : "Créer la demande"}
            </button>
          </form>
        </article>

        {canManage ? (
          <article style={{ padding: 18, border: "1px solid #dce4ed", borderRadius: 10, background: "#fff" }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Déclarer un incident</h2>
            <form onSubmit={createIncident} style={{ display: "grid", gap: 10 }}>
              <label style={fieldStyle}>Sévérité
                <select style={inputStyle} value={incidentSeverity} onChange={(event) => setIncidentSeverity(event.target.value as Incident["severity"])}>
                  <option value="SEV-1">SEV-1 — critique</option>
                  <option value="SEV-2">SEV-2 — majeure</option>
                  <option value="SEV-3">SEV-3 — significative</option>
                  <option value="SEV-4">SEV-4 — faible</option>
                </select>
              </label>
              <label style={fieldStyle}>Résumé
                <input style={inputStyle} required minLength={3} maxLength={500} value={incidentSummary} onChange={(event) => setIncidentSummary(event.target.value)} />
              </label>
              <label style={fieldStyle}>Impact observé
                <textarea style={{ ...inputStyle, minHeight: 110, resize: "vertical" }} maxLength={2000} value={incidentImpact} onChange={(event) => setIncidentImpact(event.target.value)} />
              </label>
              <button type="submit" disabled={busy} style={{ minHeight: 42, border: 0, borderRadius: 8, background: "#173f70", color: "#fff", fontWeight: 650 }}>
                {busy ? "Enregistrement…" : "Déclarer l'incident"}
              </button>
            </form>
          </article>
        ) : null}
      </section>

      <section style={{ border: "1px solid #dce4ed", borderRadius: 10, background: "#fff", overflowX: "auto" }}>
        <h2 style={{ margin: 0, padding: 18, borderBottom: "1px solid #edf1f5", fontSize: 16 }}>Demandes de support</h2>
        {tickets.length ? (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead><tr>{["Référence", "Catégorie", "Priorité", "Statut", "Sujet"].map((heading) => <th key={heading} style={{ textAlign: "left", padding: 11, background: "#f8fafc" }}>{heading}</th>)}</tr></thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td style={{ padding: 11, borderTop: "1px solid #edf1f5", fontWeight: 700 }}>{ticket.reference}</td>
                  <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>{ticket.category}</td>
                  <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>{ticket.priority}</td>
                  <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>
                    {canManage ? (
                      <select value={ticket.status} disabled={busy} onChange={(event) => void updateTicket(ticket.id, event.target.value)} style={{ ...inputStyle, minHeight: 34, padding: "6px 8px" }}>
                        {TICKET_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    ) : ticket.status}
                  </td>
                  <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>{ticket.subject}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p style={{ margin: 0, padding: 18, color: "#718197" }}>Aucune demande visible pour cet établissement.</p>}
      </section>

      {canManage ? (
        <section style={{ border: "1px solid #dce4ed", borderRadius: 10, background: "#fff", overflowX: "auto" }}>
          <h2 style={{ margin: 0, padding: 18, borderBottom: "1px solid #edf1f5", fontSize: 16 }}>Incidents</h2>
          {incidents.length ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead><tr>{["Référence", "Sévérité", "Statut", "Résumé"].map((heading) => <th key={heading} style={{ textAlign: "left", padding: 11, background: "#f8fafc" }}>{heading}</th>)}</tr></thead>
              <tbody>
                {incidents.map((incident) => (
                  <tr key={incident.id}>
                    <td style={{ padding: 11, borderTop: "1px solid #edf1f5", fontWeight: 700 }}>{incident.reference}</td>
                    <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>{incident.severity}</td>
                    <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>
                      <select value={incident.status} disabled={busy} onChange={(event) => void updateIncident(incident.id, event.target.value)} style={{ ...inputStyle, minHeight: 34, padding: "6px 8px" }}>
                        {INCIDENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: 11, borderTop: "1px solid #edf1f5" }}>{incident.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p style={{ margin: 0, padding: 18, color: "#718197" }}>Aucun incident enregistré.</p>}
        </section>
      ) : null}
    </div>
  );
}
