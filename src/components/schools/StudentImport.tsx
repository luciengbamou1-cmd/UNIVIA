"use client";

import { useState, type ChangeEvent } from "react";

type ClassItem = { id: string; nom: string };
type ImportRow = {
  nom: string;
  prenom: string | null;
  code_qr: string;
  classe_id: string;
  email: string | null;
  telephone: string | null;
};
type ImportError = { row: number; error: string };

function parseCsv(source: string): string[][] {
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const separator = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === '"' && quoted && source[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === separator && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some((value) => value !== "")) rows.push(row);
  return rows;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function csvCell(value: string): string {
  return '"' + value.replaceAll('"', '""') + '"';
}

function downloadReport(filename: string, rows: string[][]) {
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function errorText(code: string): string {
  const labels: Record<string, string> = {
    corps_invalide: "Le contenu du fichier est invalide.",
    limite_import_500: "L’import accepte de 1 à 500 lignes de données.",
    nom_invalide: "Nom manquant ou trop long.",
    prenom_invalide: "Prénom invalide.",
    matricule_invalide: "Matricule QR manquant ou trop long.",
    classe_invalide: "Classe inconnue.",
    email_invalide: "Adresse e-mail invalide.",
    telephone_invalide: "Numéro de téléphone trop long.",
    doublon_dans_le_fichier: "Matricule présent plusieurs fois dans le fichier.",
    classe_inconnue_ou_incompatible: "La classe n’appartient pas à cet établissement.",
    matricule_deja_existant: "Ce matricule existe déjà dans cet établissement.",
  };
  return labels[code] ?? code.replaceAll("_", " ");
}

export default function StudentImport({ slug, classes }: { slug: string; classes: ClassItem[] }) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [busy, setBusy] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function validateFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setRows([]);
    setErrors([]);
    setPreviewReady(false);
    setNotice("");
    setError("");
    setFileName("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".csv")) {
      setError("Sélectionne un fichier CSV de moins de 5 Mo.");
      return;
    }

    const parsed = parseCsv((await file.text()).replace(/^\uFEFF/, ""));
    if (parsed.length < 2) {
      setError("Le CSV doit contenir une ligne d’en-tête et au moins une ligne de données.");
      return;
    }
    if (parsed.length - 1 > 500) {
      setError("Le fichier dépasse la limite de 500 lignes.");
      return;
    }

    const headers = parsed[0].map(normalizeHeader);
    const index = (aliases: string[]) => headers.findIndex((header) => aliases.includes(header));
    const columns = {
      nom: index(["nom", "name"]),
      prenom: index(["prenom", "first_name", "firstname"]),
      code: index(["code_qr", "matricule", "code", "student_id"]),
      classe: index(["classe", "classe_id", "class"]),
      email: index(["email", "e-mail"]),
      telephone: index(["telephone", "phone", "tel"]),
    };
    const classById = new Map(classes.map((item) => [item.id, item.id]));
    const classByName = new Map(classes.map((item) => [normalizeHeader(item.nom), item.id]));
    const value = (cells: string[], position: number) => position >= 0 ? cells[position] ?? "" : "";
    const mapped = parsed.slice(1).map((cells) => {
      const classValue = value(cells, columns.classe);
      const classId = classById.get(classValue) ?? classByName.get(normalizeHeader(classValue)) ?? "";
      return {
        nom: value(cells, columns.nom),
        prenom: value(cells, columns.prenom) || null,
        code_qr: value(cells, columns.code),
        classe_id: classId,
        email: value(cells, columns.email) || null,
        telephone: value(cells, columns.telephone) || null,
      };
    });

    setBusy(true);
    setFileName(file.name);
    try {
      const response = await fetch("/api/schools/" + encodeURIComponent(slug) + "/students/import", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mapped, mode: "preview" }),
      });
      const body = await response.json().catch(() => ({})) as {
        total?: number;
        validRows?: number;
        errors?: ImportError[];
        error?: string;
      };
      setRows(mapped);
      if (!response.ok) {
        setErrors(body.errors ?? []);
        setError(body.error ? errorText(body.error) : "La prévisualisation a échoué.");
        return;
      }
      setPreviewReady(true);
      setNotice(String(body.validRows ?? mapped.length) + " ligne(s) validée(s) côté serveur. Aucune donnée n’a encore été importée.");
    } catch {
      setError("Le serveur n’a pas pu valider le fichier.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!previewReady || !rows.length || errors.length || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/schools/" + encodeURIComponent(slug) + "/students/import", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const body = await response.json().catch(() => ({})) as {
        imported?: number;
        errors?: ImportError[];
        error?: string;
      };
      if (!response.ok) {
        setErrors(body.errors ?? []);
        setPreviewReady(false);
        setError(body.error ? errorText(body.error) : "L’import a échoué. Le fichier doit être revalidé.");
        return;
      }

      const imported = body.imported ?? rows.length;
      downloadReport("rapport-import-eleves.csv", [
        ["ligne_source", "code_qr", "statut"],
        ...rows.map((row, index) => [String(index + 2), row.code_qr, "importe"]),
      ]);
      setNotice(String(imported) + " ligne(s) importée(s). Le rapport CSV a été téléchargé.");
      setRows([]);
      setErrors([]);
      setPreviewReady(false);
      setFileName("");
      window.location.reload();
    } catch {
      setError("Le serveur n’a pas pu terminer l’import.");
    } finally {
      setBusy(false);
    }
  }

  function exportErrors() {
    if (!errors.length) return;
    downloadReport("rapport-erreurs-import-eleves.csv", [
      ["ligne_source", "erreur"],
      ...errors.map((item) => [String(item.row), errorText(item.error)]),
    ]);
  }

  return (
    <section aria-labelledby="student-import-title" style={{ marginTop: 20, padding: 20, border: "1px solid #dce4ed", borderRadius: 14, background: "#fff" }}>
      <h2 id="student-import-title" style={{ margin: "0 0 6px", fontSize: 18 }}>Importer des élèves (CSV)</h2>
      <p style={{ margin: "0 0 14px", color: "#718197", fontSize: 13 }}>
        Colonnes reconnues : nom, prenom, code_qr ou matricule, classe ou classe_id, email, telephone.
        La prévisualisation est vérifiée par le serveur avant toute écriture.
      </p>
      <label style={{ display: "grid", gap: 6, maxWidth: 440, color: "#526780", fontSize: 13, fontWeight: 600 }}>
        Fichier CSV (5 Mo maximum, 500 lignes)
        <input type="file" accept=".csv,text/csv" onChange={(event) => void validateFile(event)} disabled={busy} />
      </label>
      {fileName ? <p style={{ color: "#526780", fontSize: 13 }}>Fichier : {fileName}</p> : null}
      {notice ? <p role="status" style={{ color: "#24634b", fontSize: 13 }}>{notice}</p> : null}
      {error ? <p role="alert" style={{ color: "#9c3f32", fontSize: 13 }}>{error}</p> : null}
      {errors.length ? (
        <div style={{ marginTop: 12 }}>
          <p style={{ color: "#9c3f32", fontSize: 13 }}>{errors.length} erreur(s) détectée(s). Aucune ligne n’a été importée.</p>
          <ul style={{ margin: "8px 0", paddingLeft: 20, color: "#7f3029", fontSize: 13 }}>
            {errors.slice(0, 20).map((item, index) => <li key={String(item.row) + "-" + item.error + "-" + index}>Ligne {item.row} : {errorText(item.error)}</li>)}
          </ul>
          <button type="button" onClick={exportErrors} style={{ border: "1px solid #b94a42", borderRadius: 8, background: "#fff", color: "#963b34", padding: "8px 12px" }}>Télécharger le rapport d’erreurs</button>
        </div>
      ) : null}
      {previewReady ? (
        <div style={{ marginTop: 14 }}>
          <p style={{ color: "#24634b", fontSize: 13 }}>{rows.length} ligne(s) prêtes à être importées dans cet établissement.</p>
          <div style={{ overflowX: "auto", marginBottom: 14 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr>{["Ligne", "Élève", "Matricule QR", "Classe", "E-mail"].map((label) => <th key={label} style={{ padding: 8, textAlign: "left", borderBottom: "1px solid #dce4ed" }}>{label}</th>)}</tr></thead>
              <tbody>
                {rows.slice(0, 20).map((row, index) => (
                  <tr key={String(index)}>
                    <td style={{ padding: 8, borderBottom: "1px solid #edf1f5" }}>{index + 2}</td>
                    <td style={{ padding: 8, borderBottom: "1px solid #edf1f5" }}>{[row.prenom, row.nom].filter(Boolean).join(" ")}</td>
                    <td style={{ padding: 8, borderBottom: "1px solid #edf1f5" }}>{row.code_qr}</td>
                    <td style={{ padding: 8, borderBottom: "1px solid #edf1f5" }}>{classes.find((item) => item.id === row.classe_id)?.nom ?? "—"}</td>
                    <td style={{ padding: 8, borderBottom: "1px solid #edf1f5" }}>{row.email ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 20 ? <p style={{ color: "#718197", fontSize: 12 }}>Affichage des 20 premières lignes sur {rows.length}. Le fichier complet sera importé après confirmation.</p> : null}
          </div>
          <button type="button" onClick={() => void confirmImport()} disabled={busy} style={{ minHeight: 40, padding: "0 14px", border: 0, borderRadius: 8, background: "#173f70", color: "#fff", fontWeight: 650 }}>
            {busy ? "Import en cours…" : "Confirmer l’import"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
