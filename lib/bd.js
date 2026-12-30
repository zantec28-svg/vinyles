import "server-only";
import { Pool } from "pg";

// Base Postgres (Neon), variable DATABASE_URL ajoutée par l'intégration Neon de Vercel.
// Les déploiements d'aperçu (Preview) n'y touchent jamais : la base est celle du vrai site.
const APERCU = process.env.VERCEL_ENV === "preview";
export const bdUtilisable = () => Boolean(process.env.DATABASE_URL) && !APERCU;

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

// Crée la table si elle n'existe pas encore (base neuve).
async function preparer() {
  await connexions().query(`CREATE TABLE IF NOT EXISTS vinyles (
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
}

export async function requete(sql, valeurs) {
  preparation ??= preparer().catch((e) => {
    preparation = undefined; // on réessaiera à la prochaine demande
    throw e;
  });
  await preparation;
  return connexions().query(sql, valeurs);
}
