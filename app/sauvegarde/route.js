import { ecritureConfiguree, lireVinyles } from "@/lib/vinyles";

// Collection complète en JSON, copiée chaque semaine par .github/workflows/sauvegarde.yml.
// Rien de plus que ce que la page affiche déjà à tous.
export const dynamic = "force-dynamic";

export async function GET() {
  // Sans base, la liste serait vide : surtout ne pas la faire passer pour une sauvegarde.
  if (!ecritureConfiguree()) return new Response("Base non configurée.", { status: 503 });
  return new Response(JSON.stringify(await lireVinyles(), null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
