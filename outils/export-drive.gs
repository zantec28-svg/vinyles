// Copie de ma collection de vinyles sur mon Google Drive, le 1er de chaque mois.
// À coller sur script.google.com, puis lancer « installer » une seule fois.
const ADRESSE = "https://vinyles.pauwels.ovh/export";
const DOSSIER = "Sauvegarde vinyles";

function installer() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("exporter").timeBased().onMonthDay(1).atHour(6).create();
  exporter(); // première copie tout de suite
}

function exporter() {
  // Si le site ne répond pas, fetch échoue et Google envoie un e-mail.
  const texte = UrlFetchApp.fetch(ADRESSE).getContentText("UTF-8").replace(/^\uFEFF/, "");
  const nombre = (texte.match(/^"[^"]+";/gm) || []).length - 1;
  if (!texte.startsWith('"id";"artiste"') || nombre < 1) {
    throw new Error("Export vide ou illisible : rien n'a été copié.");
  }

  let dossier = null;
  const dossiers = DriveApp.getFoldersByName(DOSSIER);
  while (dossiers.hasNext() && !dossier) {
    const d = dossiers.next();
    if (!d.isTrashed()) dossier = d;
  }
  dossier = dossier || DriveApp.createFolder(DOSSIER);

  const jour = Utilities.formatDate(new Date(), "Europe/Paris", "yyyy-MM-dd");
  const nom = `vinyles-${jour}.csv`;
  const contenu = "\uFEFF" + texte;
  const dejaLa = dossier.getFilesByName(nom);
  let fichier = null;
  while (dejaLa.hasNext() && !fichier) {
    const f = dejaLa.next();
    if (!f.isTrashed()) fichier = f;
  }
  if (fichier) fichier.setContent(contenu); // relancé le même jour : on remplace
  else dossier.createFile(nom, contenu, "text/csv");
  console.log(`${nombre} vinyles copiés dans « ${DOSSIER} / ${nom} ».`);
}
