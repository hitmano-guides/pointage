/* Fabrique les fichiers d'export : PDF (petit générateur maison, aucune bibliothèque) et CSV pour Excel.
   Reçoit un « rapport » déjà calculé par l'appli ; rien n'est recalculé ici, rien ne part sur Internet. */
"use strict";

/* ---------- Excel (CSV) ---------- */
/* Un texte qui commence par = + - @ serait lu comme une formule : une apostrophe devant l'en empêche. */
const texteCSV = t => '"' + (/^\s*[=+\-@＝＋－＠]/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"';
const nombreCSV = n => String(Math.round(n * 10000) / 10000).replace('.', ',');
const argentCSV = centimes => (centimes / 100).toFixed(2).replace('.', ',');

function fabriquerCSV(r) {
  const lignes = [['Chantier', 'Date', 'Début', 'Fin', 'Pause', 'Durée', 'Durée (heures)', 'Tarif (€/h)', 'Montant (€)', 'Note', 'Mention'].map(texteCSV)];
  r.groupes.forEach(g => g.lignes.forEach(l => lignes.push([
    texteCSV(g.nom), l.date, l.debut, texteCSV(l.fin), texteCSV(l.pause), texteCSV(l.duree), nombreCSV(l.min / 60),
    argentCSV(l.tarif), argentCSV(l.centimes), texteCSV(l.note), texteCSV(l.marque)])));
  if (r.enCours) lignes.push([], [texteCSV(r.enCours)]);
  return '﻿' + lignes.map(l => l.join(';')).join('\r\n') + '\r\n';   // la marque du début donne les accents justes
}

/* ---------- Rappel de 19 h pour l'agenda (.ics) ---------- */
/* Un événement de 5 minutes du lundi au samedi à 19:00, heure de Bruxelles, avec une alarme. Rien d'autre.
   L'identifiant est toujours le même : l'ajouter deux fois ne fait pas deux rappels. SEQUENCE:1 : il remplace
   l'ancien rappel « tous les jours » dans un agenda qui l'avait déjà. */
function fabriquerICS(maintenant) {
  const d2 = n => String(n).padStart(2, '0');
  const premier = new Date(maintenant);
  if (premier.getHours() >= 19) premier.setDate(premier.getDate() + 1);
  if (premier.getDay() === 0) premier.setDate(premier.getDate() + 1);      // jamais un dimanche
  const jour = premier.getFullYear() + d2(premier.getMonth() + 1) + d2(premier.getDate());
  const horodatage = new Date(maintenant).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const titre = 'Pointage : as-tu terminé ta journée ?';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xperium//Pointage//FR', 'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE', 'TZID:Europe/Brussels',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT', 'UID:rappel-19h@xperium-pointage', 'DTSTAMP:' + horodatage,
    'SEQUENCE:1', 'DTSTART;TZID=Europe/Brussels:' + jour + 'T190000', 'DURATION:PT5M', 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA', 'SUMMARY:' + titre,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + titre, 'TRIGGER:PT0S', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

/* ---------- PDF ---------- */
/* Caractères de la police standard (codage « WinAnsi ») en dehors du latin ordinaire. */
const WINANSI = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142,
  '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
function octets(texte) {
  const sortie = [];
  for (const c of String(texte).normalize('NFC')) {
    const n = c.codePointAt(0);
    if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) sortie.push(n);
    else if (WINANSI[c]) sortie.push(WINANSI[c]);
    else if (/\s/.test(c)) sortie.push(32);
    else { const sans = c.normalize('NFD')[0]; sortie.push(sans.codePointAt(0) < 127 ? sans.codePointAt(0) : 63); }   // 63 = « ? »
  }
  return sortie;
}
/* Largeurs d'Helvetica (millièmes) pour les codes 32 à 126, normal et gras. */
const LARGEURS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const GRASSES = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const SPECIAUX = { 128: 556, 133: 1000, 145: 222, 146: 222, 147: 333, 148: 333, 149: 350, 150: 556, 151: 1000, 160: 278, 171: 556, 176: 400, 183: 278, 187: 556, 140: 1000, 156: 944 };
function largeur(texte, taille, gras) {
  const table = gras ? GRASSES : LARGEURS;
  return octets(texte).reduce((s, n) => {
    if (SPECIAUX[n]) return s + SPECIAUX[n];
    if (n > 126) n = String.fromCharCode(n).normalize('NFD').charCodeAt(0);
    return s + (table[n - 32] || 611);
  }, 0) * taille / 1000;
}
/* Coupe un texte en lignes qui tiennent dans la largeur ; un mot trop long est coupé. */
function enLignes(texte, max, taille, gras) {
  const lignes = [];
  let ligne = '';
  for (let mot of String(texte).replace(/\s+/g, ' ').trim().split(' ')) {
    const essai = ligne ? ligne + ' ' + mot : mot;
    if (largeur(essai, taille, gras) <= max) { ligne = essai; continue; }
    if (ligne) lignes.push(ligne);
    ligne = '';
    for (const c of mot) {
      if (largeur(ligne + c, taille, gras) > max && ligne) { lignes.push(ligne); ligne = ''; }
      ligne += c;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes.length ? lignes : [''];
}
const chaine = texte => '(' + octets(texte).map(n => n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n > 126 ? '\\' + n.toString(8) : String.fromCharCode(n)).join('') + ')';

const PAGE = { l: 842, h: 595, marge: 32 };       // A4 couché
const COLONNES = [
  { titre: 'Date', champ: 'jour', l: 70 }, { titre: 'Début', champ: 'debut', l: 38 }, { titre: 'Fin', champ: 'fin', l: 56 },
  { titre: 'Pause', champ: 'pause', l: 48 }, { titre: 'Durée', champ: 'duree', l: 52, droite: true }, { titre: 'Tarif / h', champ: 'tarifTexte', l: 66, droite: true },
  { titre: 'Montant', champ: 'montantTexte', l: 80, droite: true }, { titre: 'Note', champ: 'note', l: 288 }, { titre: 'Mention', champ: 'marque', l: 80 }];
const TABLE = COLONNES.reduce((s, c) => s + c.l, 0);
const X = COLONNES.map((c, i) => PAGE.marge + COLONNES.slice(0, i).reduce((s, d) => s + d.l, 0));

function fabriquerPDF(r) {
  const pages = [];
  let ops, y, suite = '';      // le chantier dont les lignes sont en train de s'écrire
  const nb = v => Math.round(v * 100) / 100;
  const ecrire = (x, haut, texte, taille = 9, gras = false) => ops.push(`BT /F${gras ? 2 : 1} ${nb(taille)} Tf ${nb(x)} ${nb(PAGE.h - haut)} Td ${chaine(texte)} Tj ET`);
  const fond = (haut, hauteur, gris) => ops.push(`${gris} g ${PAGE.marge} ${nb(PAGE.h - haut - hauteur)} ${TABLE} ${nb(hauteur)} re f 0 g`);
  const trait = haut => ops.push(`0.8 G 0.5 w ${PAGE.marge} ${nb(PAGE.h - haut)} m ${PAGE.marge + TABLE} ${nb(PAGE.h - haut)} l S`);
  /* Une valeur trop large rapetisse au lieu de déborder. */
  const cellule = (i, haut, texte, gras) => {
    const c = COLONNES[i], l = largeur(texte, 9, gras), taille = l > c.l - 8 ? 9 * (c.l - 8) / l : 9;
    ecrire(c.droite ? X[i] + c.l - 4 - largeur(texte, taille, gras) : X[i] + 4, haut, texte, taille, gras);
  };
  const enTete = () => {
    fond(y, 18, 0.92);
    COLONNES.forEach((c, i) => cellule(i, y + 12.5, c.titre, true));
    y += 18;
  };
  const nouvellePage = () => {
    ops = []; pages.push(ops); y = PAGE.marge;
    if (pages.length > 1) { enLignes('Xperium Pointage · ' + r.titre + ' (suite)', TABLE, 9, true).forEach(l => { ecrire(PAGE.marge, y + 9, l, 9, true); y += 12; }); y += 6; enTete(); if (suite) titreGroupe(suite + ' (suite)'); }
  };
  const titreGroupe = nom => {
    const noms = enLignes(nom, TABLE - 8, 9.5, true), hauteur = 6 + noms.length * 11;
    fond(y, hauteur, 0.96);
    noms.forEach((l, n) => ecrire(PAGE.marge + 4, y + 12 + n * 11, l, 9.5, true));
    y += hauteur;
  };
  const place = hauteur => { if (y + hauteur > PAGE.h - PAGE.marge - 14) nouvellePage(); };
  const bloc = (texte, taille, gras, pas) => enLignes(texte, TABLE, taille, gras).forEach(l => { ecrire(PAGE.marge, y + taille, l, taille, gras); y += pas; });
  const largeurLibelle = X[4] - PAGE.marge - 8;
  const ligneTotal = (libelle, s, gris) => {
    const noms = enLignes(libelle, largeurLibelle, 9, true), hauteur = 7 + noms.length * 11;
    place(hauteur);
    fond(y, hauteur, gris);
    noms.forEach((nom, n) => ecrire(PAGE.marge + 4, y + 12.5 + n * 11, nom, 9, true));
    cellule(4, y + 12.5, s.duree, true);
    cellule(6, y + 12.5, s.montantTexte, true);
    y += hauteur;
  };

  nouvellePage();
  bloc('Xperium Pointage', 18, true, 26);
  bloc(r.titre, 12, true, 17);
  bloc(r.periode, 10, false, 14);
  bloc(r.exporteLe, 10, false, 14);
  if (r.enCours) bloc(r.enCours, 10, true, 14);
  y += 8;
  enTete();
  r.groupes.forEach(g => {
    /* La note et la mention passent à la ligne ; la hauteur suit la plus longue des deux. */
    const prepares = g.lignes.map(l => {
      const note = enLignes(l.note, COLONNES[7].l - 8, 9), marque = enLignes(l.marque, COLONNES[8].l - 8, 9);
      return { l, note, marque, rangs: Math.max(note.length, marque.length) };
    });
    if (r.parMois) {
      suite = '';
      const hauteur = 6 + enLignes(g.nom, TABLE - 8, 9.5, true).length * 11;
      place(hauteur + 7 + prepares[0].rangs * 11);     // le nom du chantier ne reste jamais seul en bas
      titreGroupe(g.nom);
      suite = g.nom;
    }
    prepares.forEach(({ l, note, marque, rangs }) => {
      const hauteur = rangs * 11 + 7;
      place(hauteur);
      COLONNES.forEach((c, i) => { if (c.champ !== 'note' && c.champ !== 'marque') cellule(i, y + 12, l[c.champ]); });
      note.forEach((texte, n) => ecrire(X[7] + 4, y + 12 + n * 11, texte));
      marque.forEach((texte, n) => ecrire(X[8] + 4, y + 12 + n * 11, texte));
      y += hauteur;
      trait(y);
    });
    if (r.parMois) ligneTotal('Sous-total ' + g.nom, g, 0.96);
  });
  suite = '';
  y += 2;
  place(18 + 14);            // le total et sa petite ligne restent ensemble
  ligneTotal('TOTAL', r, 0.86);
  ops.push('0.4 g');
  ecrire(PAGE.marge + 4, y + 11, 'Total = temps total × tarif. Chaque ligne est arrondie au centime : leur somme peut différer de quelques centimes.', 8);
  ops.push('0 g');

  pages.forEach((p, i) => { ops = p; const t = 'Page ' + (i + 1) + ' / ' + pages.length; ecrire(PAGE.l - PAGE.marge - largeur(t, 8), PAGE.h - 20, t, 8); });

  /* Assemblage du fichier : la liste des objets, puis la table de leurs positions. */
  const objets = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((p, i) => (5 + i * 2) + ' 0 R').join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  pages.forEach((p, i) => {
    const contenu = p.join('\n');
    objets.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.l} ${PAGE.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${contenu.length} >>\nstream\n${contenu}\nendstream`);
  });
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const positions = objets.map((o, i) => { const ici = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return ici; });
  const table = pdf.length;
  pdf += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n` + positions.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')
    + `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return Uint8Array.from(pdf, c => c.charCodeAt(0));
}
