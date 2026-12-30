import "server-only";
import { bdUtilisable, requete } from "./bd";

// Collection de vinyles : base Neon (lib/bd.js). Sans base (développement local sans
// DATABASE_URL, aperçu Vercel), la collection est vide et en lecture seule.
const DISPARU = "Ce vinyle n’existe plus : recharge la page.";

export const ecritureConfiguree = () => bdUtilisable();

export async function lireVinyles() {
  if (!bdUtilisable()) return [];
  const { rows } = await requete(
    "SELECT id, artiste, titre, annee, label, genre, notes, pochette, mbid, ajoute FROM vinyles ORDER BY rang"
  );
  return rows;
}

// Les trois fonctions suivantes renvoient la liste à jour.
export async function ajouterVinyle(v) {
  await requete(
    `INSERT INTO vinyles (id, artiste, titre, annee, label, genre, notes, pochette, mbid, ajoute)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [v.id, v.artiste, v.titre, v.annee, v.label, v.genre, v.notes, v.pochette, v.mbid, v.ajoute]
  );
  return lireVinyles();
}

export async function modifierVinyle(id, v) {
  const { rowCount } = await requete(
    `UPDATE vinyles SET artiste = $2, titre = $3, annee = $4, label = $5, genre = $6, notes = $7, pochette = $8, mbid = $9
     WHERE id = $1`,
    [id, v.artiste, v.titre, v.annee, v.label, v.genre, v.notes, v.pochette, v.mbid]
  );
  if (!rowCount) throw new Error(DISPARU);
  return lireVinyles();
}

export async function supprimerVinyle(id) {
  const { rowCount } = await requete("DELETE FROM vinyles WHERE id = $1", [id]);
  if (!rowCount) throw new Error(DISPARU);
  return lireVinyles();
}
