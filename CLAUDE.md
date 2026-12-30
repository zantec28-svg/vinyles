# Mes vinyles

Application de suivi de ma collection de vinyles, en **Next.js (App Router, JavaScript)**,
hébergée sur Vercel. Même modèle que les portails du site pauwels.ovh (dépôt `site`).
Répondre à l'utilisateur en français.

- Développement : `npm install` puis `npm run dev` ; vérifier avec `npm run build`.
- Ne jamais mettre de secret dans le dépôt ni dans `public/`.
- Git : l'utilisateur autorise à pousser **directement sur `main`** (sans branche ni
  pull request). Chaque push sur `main` est mis en ligne par Vercel en ~1 min :
  vérifier avec `npm run build` avant de pousser.

## Organisation

- `app/page.jsx` : la collection, **visible par tous** (même modèle que le Pokédex).
- `app/Vinyles.jsx` : interface (liste, recherche, tri, filtres, formulaire). Le
  code-barres est lu **dans le navigateur** (détecteur intégré du téléphone, sinon ZXing).
- `app/vinyles.css` : décor de disquaire des années 70 (mur peint, arche de couleurs,
  platine, étagères en noyer ; lumière baissée en thème sombre). Toucher une pochette
  pose le disque sur la platine (animation seulement, aucun son).
- `app/actions.js` : actions serveur (vérification du code, scan, recherche,
  ajout/modification, suppression). **Chaque action commence par vérifier le code**
  (`refus(code)`) : un visiteur ne peut ni écrire ni solliciter MusicBrainz.
- `lib/code.js` : code d'accès, variable `APP_PIN`, comparé sur le serveur. Bouton
  « Modifier » → saisie du code → gardé dans le navigateur (`localStorage`) et envoyé
  avec chaque modification ; « Verrouiller » l'efface.
- Reconnaissance **gratuite** (ne pas ajouter de service payant), par code-barres ou
  par artiste/titre :
  - `lib/discogs.js` : Discogs, utilisé **en premier** s'il est configuré
    (`DISCOGS_TOKEN`) : la meilleure base pour les codes-barres des pressages vinyles.
    Année = celle de l'album original (« master »). 60 requêtes/min.
  - `lib/musicbrainz.js` : MusicBrainz, sans clé, en secours (pochettes Cover Art
    Archive). ~1 requête/s : les appels sont espacés. Beaucoup de vinyles y sont
    enregistrés sans code-barres.
  - Recherche par nom : expression exacte, puis mots séparés tolérant les fautes.
  - `lib/genres.js` : genres (anglais) des deux bases -> liste en français.
- `lib/vinyles.js` + `lib/bd.js` : collection dans une base Postgres **Neon** (table `vinyles`), pour moi
  seul (pas de comptes). Au premier accès, `lib/bd.js` crée la table et y reprend `data/vinyles.json` ;
  ensuite ce fichier ne sert plus. Les aperçus Vercel (Preview) ne touchent pas à la base.
- `lib/github.js` : ancien enregistrement par commit, utilisé seulement sans `DATABASE_URL`.

## Variables d'environnement (Vercel → Settings → Environment Variables)

- `APP_PIN` : code d'accès pour modifier la collection.
- `DATABASE_URL` : base Neon (ajoutée par l'intégration Neon : Vercel → Storage).
- `GITHUB_TOKEN` (inutile une fois Neon branché) : jeton fine-grained limité au dépôt `vinyles`, Contents: Read and write.
- `DISCOGS_TOKEN` : jeton personnel Discogs (gratuit), fortement conseillé.
- Facultatif : `GITHUB_REPO` (défaut `zantec28-svg/vinyles`), `GITHUB_BRANCH` (défaut `main`).

## Mettre à jour la collection

Depuis l'application : « Modifier » (code), « + Ajouter un vinyle », puis
« 📷 Scanner le code-barres » (photo du dos du vinyle) ou « 🔍 Chercher l'album »
(artiste et/ou titre, puis choix dans la liste). Discogs ou MusicBrainz fournit l'artiste, le titre,
l'année de sortie originale, le label, le genre et la pochette officielle. Les champs
restent modifiables avant d'enregistrer ; « Ma photo comme pochette » remplace la pochette.
L'enregistrement est immédiat (pas de redéploiement).

Ne pas modifier `data/vinyles.json` à la main : sans effet une fois Neon branché. Format d'un vinyle
(mêmes champs dans la table) :

```json
{
  "id": "uuid unique",
  "artiste": "Daft Punk",
  "titre": "Discovery",
  "annee": "2001",
  "label": "Virgin",
  "genre": "Électro",
  "notes": "",
  "pochette": "https://coverartarchive.org/release-group/<mbid>/front-500",
  "mbid": "",
  "ajoute": "2026-11-18"
}
```

- `pochette` : URL Cover Art Archive ou `i.discogs.com`, petite vignette `data:image/jpeg;base64,…`, ou vide.
- `genre` : Rock, Pop, Jazz, Hip-hop, Électro, Chanson française, Soul/Funk, Classique,
  Reggae, Metal, Blues, Folk, Bande originale, Autre (texte libre accepté).
