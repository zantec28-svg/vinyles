import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

// Base Postgres (Neon), variable DATABASE_URL ajoutée par l'intégration Neon de Vercel.
// Les déploiements d'aperçu (Preview) n'y touchent jamais : la base est celle du vrai site.
const APERCU = process.env.VERCEL_ENV === "preview";
export const bdPresente = () => Boolean(process.env.DATABASE_URL);
export const bdUtilisable = () => bdPresente() && !APERCU;

let pool;
let preparation;

function connexions() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10_000 });
    // Neon coupe les connexions au repos : sans cet écouteur, le serveur s'arrêterait.
    pool.on("error", (e) => console.error("Connexion Neon perdue :", e.message));
  }
  return pool;
}

// Première utilisation : crée la table et y reprend data/vinyles.json, en une seule
// transaction. Table déjà là -> rien n'est repris (un vinyle supprimé ne revient pas).
async function preparer() {
  const c = await connexions().connect();
  try {
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(hashtext('vinyles-preparation'))");
    const { rows } = await c.query("SELECT to_regclass('vinyles') IS NOT NULL AS existe");
    if (!rows[0].existe) {
      await c.query(`CREATE TABLE vinyles (
        rang bigint GENERATED ALWAYS AS IDENTITY,
        id text PRIMARY KEY,
        artiste text NOT NULL,
        titre text NOT NULL,
        annee text NOT NULL DEFAULT '',
        label text NOT NULL DEFAULT '',
        genre text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        pochette text NOT NULL DEFAULT '',
        mbid text NOT NULL DEFAULT '',
        ajoute text NOT NULL DEFAULT ''
      )`);
      const liste = JSON.parse(await readFile(path.join(process.cwd(), "data/vinyles.json"), "utf8"));
      for (const v of liste) {
        await c.query(
          `INSERT INTO vinyles (id, artiste, titre, annee, label, genre, notes, pochette, mbid, ajoute)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [v.id, v.artiste, v.titre, ...["annee", "label", "genre", "notes", "pochette", "mbid", "ajoute"].map((k) => v[k] ?? "")]
        );
      }
    }
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function requete(sql, valeurs) {
  preparation ??= preparer().catch((e) => {
    preparation = undefined; // on réessaiera à la prochaine demande
    throw e;
  });
  await preparation;
  return connexions().query(sql, valeurs);
}
