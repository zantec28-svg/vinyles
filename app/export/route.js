import { ecritureConfiguree, lireVinyles } from "@/lib/vinyles";

// Collection complète en CSV (Google Sheets, Excel), copiée chaque mois sur mon Drive
// par outils/export-drive.gs. Rien de plus que ce que la page affiche déjà à tous.
export const dynamic = "force-dynamic";

const COLONNES = ["id", "artiste", "titre", "annee", "label", "genre", "notes", "ajoute", "mbid", "pochette"];
const cellule = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  // Sans base, la liste serait vide : ne pas la faire passer pour un export.
  if (!ecritureConfiguree()) return new Response("Base non configurée.", { status: 503 });
  const lignes = [COLONNES, ...(await lireVinyles()).map((v) => COLONNES.map((c) => v[c]))];
  // Marque UTF-8 au début : sans elle, Excel abîme les accents.
  const csv = "\uFEFF" + lignes.map((l) => l.map(cellule).join(";")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="vinyles.csv"',
      "Cache-Control": "no-store",
    },
  });
}
