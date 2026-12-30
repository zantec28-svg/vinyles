import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { bdPresente, bdUtilisable, requete } from "./bd";
import { ecritureConfiguree as githubConfigure, modifierFichierGitHub } from "./github";

// Collection de vinyles : base Neon (lib/bd.js). Tant que DATABASE_URL n'est pas
// définie, ancien fonctionnement : data/vinyles.json et commits GitHub.
const FICHIER = "data/vinyles.json";
const DISPARU = "Ce vinyle n’existe plus : recharge la page.";

// Une fois la base branchée, un aperçu (Preview) est en lecture seule.
export function ecritureConfiguree() {
  return bdPresente() ? bdUtilisable() : githubConfigure();
}

// Vrai avec la base ; faux avec les commits GitHub (visible après redéploiement).
export const enregistrementImmediat = () => bdUtilisable();

async function lireBase() {
  const { rows } = await requete(
    "SELECT id, artiste, titre, annee, label, genre, notes, pochette, mbid, ajoute FROM vinyles ORDER BY rang"
  );
  return rows;
}

export async function lireVinyles() {
  if (bdUtilisable()) return lireBase();
  return JSON.parse(await readFile(path.join(process.cwd(), FICHIER), "utf8"));
}

// Ancien fonctionnement : applique `modifier(liste)` à la version sur GitHub et commit.
async function modifierListe(modifier, message) {
  let liste;
  await modifierFichierGitHub(FICHIER, (contenu) => {
    liste = JSON.parse(contenu || "[]");
    modifier(liste);
    return JSON.stringify(liste, null, 2) + "\n";
  }, message);
  return liste;
}

const nom = (v) => `${v.artiste} – ${v.titre}`;

// Les trois fonctions suivantes renvoient la liste à jour.
export async function ajouterVinyle(v) {
  if (!bdUtilisable()) return modifierListe((l) => l.push(v), `Vinyles : ajout de ${nom(v)} (depuis le site)`);
  await requete(
    `INSERT INTO vinyles (id, artiste, titre, annee, label, genre, notes, pochette, mbid, ajoute)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [v.id, v.artiste, v.titre, v.annee, v.label, v.genre, v.notes, v.pochette, v.mbid, v.ajoute]
  );
  return lireBase();
}

export async function modifierVinyle(id, v) {
  if (!bdUtilisable()) {
    return modifierListe((l) => {
      const i = l.findIndex((x) => x.id === id);
      if (i < 0) throw new Error(DISPARU);
      l[i] = { ...l[i], ...v, id };
    }, `Vinyles : modification de ${nom(v)} (depuis le site)`);
  }
  const { rowCount } = await requete(
    `UPDATE vinyles SET artiste = $2, titre = $3, annee = $4, label = $5, genre = $6, notes = $7, pochette = $8, mbid = $9
     WHERE id = $1`,
    [id, v.artiste, v.titre, v.annee, v.label, v.genre, v.notes, v.pochette, v.mbid]
  );
  if (!rowCount) throw new Error(DISPARU);
  return lireBase();
}

export async function supprimerVinyle(id) {
  if (!bdUtilisable()) {
    return modifierListe((l) => {
      const i = l.findIndex((x) => x.id === id);
      if (i < 0) throw new Error(DISPARU);
      l.splice(i, 1);
    }, "Vinyles : suppression (depuis le site)");
  }
  const { rowCount } = await requete("DELETE FROM vinyles WHERE id = $1", [id]);
  if (!rowCount) throw new Error(DISPARU);
  return lireBase();
}
