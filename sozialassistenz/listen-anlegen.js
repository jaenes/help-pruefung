/* Legt die SharePoint-Listen PT4_… für das Prüfungstool HBF Sozialassistenz an.
   Einmal ausführen: Seite „HBF Sozialassistenz Prüfungen“ in Edge oder Chrome öffnen, F12, Konsole, alles einfügen, Enter.
   Nötig sind Besitzerrechte auf der Seite. Die alten Listen werden nur gelesen, nie geändert.
   Mehrfach ausführen ist unschädlich: Vorhandenes bleibt, nur Fehlendes wird ergänzt. */
(async () => {
const WEB = '/sites/HBFSozialassistenzPrfungen', FASSUNG = '2026/27';
const ALT_NOTEN = '6b66b163-e4d9-468f-a677-ecd3605283ad', ALT_PRUEF = '3a5dbc88-3310-407b-9fec-0ac2a94cfa02';
if (!location.pathname.toLowerCase().startsWith(WEB.toLowerCase())) throw new Error('Bitte zuerst die Seite „HBF Sozialassistenz Prüfungen“ öffnen.');
const sag = (...x) => console.log('%cPrüfungstool', 'color:#c90f62;font-weight:bold', ...x);
const KOPF = { Accept: 'application/json;odata=nometadata' };
let digest = '';
async function api(pfad, json) {
  const r = await fetch(/^https:/.test(pfad) ? pfad : WEB + '/_api/' + pfad, json === undefined ? { headers: KOPF } :
    { method: 'POST', headers: { ...KOPF, 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': digest }, body: JSON.stringify(json) });
  if (!r.ok) { let t = await r.text(); try { const j = JSON.parse(t); t = (j['odata.error'] || j.error).message.value || t; } catch { } throw Object.assign(new Error(`SharePoint (${r.status}): ${t}`), { status: r.status }); }
  return r.status == 204 ? null : r.json();
}
async function alle(pfad) { let r = await api(pfad), v = r.value; while (r['odata.nextLink']) { r = await api(r['odata.nextLink']); v = v.concat(r.value); } return v; }

/* 1. Erst alles lesen. Fehlt etwas, bricht es hier ab, bevor etwas angelegt ist. */
sag('Bisherige Listen werden gelesen …');
const ich = await api('web/currentuser?$select=Id,Title');
const lernfelder = (await api(`web/lists(guid'${ALT_PRUEF}')/fields/getbyinternalnameortitle('Lernfeld')`)).Choices || [];
if (!lernfelder.length) throw new Error('In der bisherigen Prüfungsliste stehen keine Lernfelder zur Auswahl.');
const zahl = x => parseFloat(String(x ?? '').replace('%', '').replace(',', '.'));
const spiegel = (await alle(`web/lists(guid'${ALT_NOTEN}')/items?$select=Title,field_1&$top=2000`)).map(x => ({ p: zahl(x.Title), n: zahl(x.field_1) })).filter(x => !isNaN(x.p) && !isNaN(x.n)).sort((a, b) => b.p - a.p);
/* Aus dem Notenspiegel (je Prozentwert eine Note) werden Grenzen: ab wie viel Prozent gilt welche Note */
const noten = [];
for (const x of spiegel) {
  const l = noten.at(-1);
  if (l && l.n == x.n) l.ab = x.p;
  else if (l && x.n < l.n) throw new Error(`Notenspiegel: Bei ${x.p} % steht eine bessere Note als bei ${l.ab} %. Bitte erst prüfen.`);
  else noten.push({ ab: x.p, n: x.n });
}
const prozente = new Set(spiegel.map(x => x.p)), luecken = [...Array(101).keys()].filter(p => !prozente.has(p));
if (luecken.length) throw new Error('Im Notenspiegel fehlen Prozentwerte: ' + luecken.join(', '));
console.table(noten.map(x => ({ 'ab Prozent': x.ab, Note: x.n })));
const F_ALT = 'Fachpr_x00fc_fer_x0028_in_x0029_Id';
const pruef = await alle(`web/lists(guid'${ALT_PRUEF}')/items?$select=Id,ThemadeszuplanendenAngebotes,Lernfeld,Klasse,${F_ALT}&$top=2000`);
const themen = new Map();
for (const x of pruef.sort((a, b) => b.Id - a.Id)) {
  const t = String(x.ThemadeszuplanendenAngebotes || '').trim(), k = t.toLowerCase().replace(/\s+/g, ' ');
  if (!t) continue;
  if (!themen.has(k)) themen.set(k, { t, lf: x.Lernfeld || null, lk: x[F_ALT] || null, kl: new Set() });
  const m = themen.get(k); m.lf ??= x.Lernfeld || null; m.lk ??= x[F_ALT] || null; if (x.Klasse) m.kl.add(x.Klasse);
}
const mitThemen = themen.size > 0 && confirm(`${themen.size} verschiedene Themen aus der bisherigen App in die neue Themendatenbank übernehmen?\n\nÜbernommen werden Thema, Lernfeld, Lehrkraft und Klasse, keine Schülernamen.`);
if (!confirm(`Jetzt die Listen PT4_… auf dieser Seite anlegen?\n\n${noten.length} Notengrenzen und ${lernfelder.length} Lernfelder werden aus den bisherigen Listen übernommen. Einstellungen ändern darf danach: ${ich.Title}.`)) return sag('Abgebrochen, nichts angelegt.');

/* 2. Listen und Spalten. Lookups zeigen immer auf eine Liste weiter oben. */
const T = 'Text', N = 'Note', Z = 'Number', D = 'Datum', DZ = 'Zeit', B = 'Boolean', P = 'User', L = x => 'PT4_' + x;
const LISTEN = {
  Durchgaenge: { Pruefungsjahr: T, Klasse: T, BearbeitungAb: D, AbgabeAusarbeitung: D, Blockarbeitstag1: D, Blockarbeitstag2: D, AbgabeUhrzeit: T, AbgabeOrt: T, AbgabePraesentation: D, Pruefungstag1: D, Pruefungstag2: D, Pruefungstag3: D, Pruefungstag4: D, AuslosungAbgeschlossen: DZ, AnteilPraesentation: Z, Fassung: T, DauerPraesentation: Z, DauerKolloquium: Z },
  Themendatenbank: { Thema: N, Lernfeld: lernfelder, Betreuung: P, ThemaStatus: T, KlasseFrueher: T },
  Prueflinge: { Durchgang: L('Durchgaenge'), Zugelassen: B },
  Lose: { Losnummer: Z, Durchgang: L('Durchgaenge'), Thema: L('Themendatenbank'), Pruefling: L('Prueflinge'), GezogenAm: DZ },
  Pruefungen: { Pruefling: L('Prueflinge'), Fachpruefer: P, Protokollant: P, Vorsitz: P, AbgegebenAm: DZ, AbgabeGedruckt: B, VorschlagAusarbeitung: Z, NoteAusarbeitung: Z, VorschlagPraesentation: Z, NotePraesentation: Z, VorschlagKolloquium: Z, NoteKolloquium: Z, GesamtErrechnet: Z, VorschlagEndnote: Z, Endnote: Z, Ergebnis: T, BemerkungUrteil: N, UrteilAm: DZ, AktuelleFrage: Z, PraesZeitende: DZ, PraesRestzeit: Z, KollZeitende: DZ, KollRestzeit: Z, Pruefungsfaehig: T, PruefungsfaehigAm: DZ },
  Zwischenstaende: { Pruefling: L('Prueflinge'), Datum: D, Stand: T, GespraechMit: P, Notiz: N },
  Pruefpunkte: { Fassung: T, Teil: T, BereichNr: Z, Bereich: T, AnteilBereich: Z, Reihenfolge: Z, Hinweis: N, Gewicht: Z },
  Bewertungen: { Pruefling: L('Prueflinge'), Pruefpunkt: L('Pruefpunkte'), Punkte: Z, Bemerkung: N },
  Fragen: { Pruefling: L('Prueflinge'), Reihenfolge: Z, Frage: N, Erwartungshorizont: N, Gewicht: Z, Spontan: B, Antwort: N, Punkte: Z },
  Notenschluessel: { AbProzent: Z, Note: Z },
  Aenderungen: { Bereich: T, Fassung: T, Vorher: N, Nachher: N, Begruendung: N },
  Einstellungsrechte: { Person: P, Ansprechpartner: B },
  Fachpruefer: { Durchgang: L('Durchgaenge'), Person: P, ThemenSoll: Z },
};
const X = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), id = {};
function xml(n, a) {
  const k = `Name="${n}" StaticName="${n}" DisplayName="${n}"`;
  if (Array.isArray(a)) return `<Field Type="Choice" ${k} Format="Dropdown" FillInChoice="FALSE"><CHOICES>${a.map(x => `<CHOICE>${X(x)}</CHOICE>`).join('')}</CHOICES></Field>`;
  if (a.startsWith('PT4_')) return `<Field Type="Lookup" ${k} List="{${id[a]}}" ShowField="Title" Indexed="TRUE"/>`;
  if (a == P) return `<Field Type="User" ${k} List="UserInfo" ShowField="ImnName" UserSelectionMode="PeopleOnly" UserSelectionScope="0"/>`;
  if (a == N) return `<Field Type="Note" ${k} NumLines="6" RichText="FALSE"/>`;
  if (a == D || a == DZ) return `<Field Type="DateTime" ${k} Format="${a == D ? 'DateOnly' : 'DateTime'}"/>`;
  if (a == B) return `<Field Type="Boolean" ${k}><Default>0</Default></Field>`;
  return `<Field Type="${a}" ${k}${a == T ? ' MaxLength="255"' : ''}/>`;
}
const neuDigest = async () => { const r = await fetch(WEB + '/_api/contextinfo', { method: 'POST', headers: KOPF }); if (!r.ok) throw new Error('SharePoint hat die Freigabe zum Schreiben verweigert.'); digest = (await r.json()).FormDigestValue; };
const da = new Map((await alle('web/lists?$select=Id,Title&$top=500')).map(l => [l.Title, l.Id]));
for (const [n, spalten] of Object.entries(LISTEN)) {
  await neuDigest();
  const t = L(n);
  id[t] = da.get(t) || (await api('web/lists', { Title: t, BaseTemplate: 100, EnableVersioning: true, OnQuickLaunch: false, Description: 'Prüfungstool HBF Sozialassistenz' })).Id;
  const vorhanden = new Set((await alle(`web/lists(guid'${id[t]}')/fields?$select=InternalName&$top=500`)).map(f => f.InternalName));
  for (const [s, a] of Object.entries(spalten)) if (!vorhanden.has(s)) await api(`web/lists(guid'${id[t]}')/fields/createfieldasxml`, { parameters: { SchemaXml: xml(s, a), Options: 24 } });
  sag(t, da.has(t) ? 'war schon da' : 'angelegt');
}

/* Bibliothek für Dateien an Zwischenständen */
if (!da.has('PT4_Anhaenge')) { await neuDigest(); await api('web/lists', { Title: 'PT4_Anhaenge', BaseTemplate: 101, EnableVersioning: true, OnQuickLaunch: false, Description: 'Prüfungstool HBF Sozialassistenz' }); sag('PT4_Anhaenge angelegt'); }

/* 3. Startwerte, nur in leere Listen */
const KRITERIEN = {
  Ausarbeitung: [
    ['Gliederung und formale Kriterien', 15, ['Deckblatt', 'Inhaltsverzeichnis', 'Literaturverzeichnis', 'Anhang', 'Textkörper Layout', 'Seitenzahl', 'Rechtschreibung', 'Grammatik', 'Zitierweise']],
    ['Informationssammlung', 25, ['Vorstellung der Einrichtung', 'Beschreibung meiner Gruppe und Ideenfindung', 'Beschreibung der Teilnehmenden', 'Theoretischer Bezug zu dem Thema und der Ideenfindung']],
    ['Kompetenz des Angebotes', 10, ['Kompetenz des Angebotes']],
    ['Tabellarischer Ablaufplan des Angebotes', 5, ['Tabellarischer Ablaufplan des Angebotes']],
    ['Begründung der Planung des Angebotes', 20, ['Begründung der Planung des Angebotes']],
    ['Reflexion und Durchführung (2 Seiten)', 25, ['Methodisch didaktischer Verlauf', 'Kompetenzen', 'Die eigene Rolle']],
  ],
  'Präsentation': [
    ['Struktur', 10, ['Gliederung', 'Zusammenfassung', 'Schluss', 'Rechtschreibung']],
    ['Inhalt und fachliche Fundierung', 50, ['Beschreibung der Zielgruppe', 'Inhaltliche und fachliche Substanz', 'Fachbegriffe', 'Lösungsansatz', 'Zusammenhänge']],
    ['Visualisierung', 15, ['Methoden- und Medieneinsatz', 'Zusätzliche Materialien', 'Visualisierung fachlicher Inhalte']],
    ['Sprache und Auftreten', 15, ['Aktivierung', 'Sprachliche Klarheit', 'Freies Sprechen']],
    ['Zeitansatz', 10, ['Zeitansatz']],
  ],
};
const punkte = Object.entries(KRITERIEN).flatMap(([teil, X]) => { let r = 0; return X.flatMap(([b, z, k], i) => k.map(x => ({ Title: x, Fassung: FASSUNG, Teil: teil, BereichNr: i + 1, Bereich: b, AnteilBereich: z, Reihenfolge: ++r, Gewicht: 1 }))); });
const kurz = x => { x = x.replace(/\s+/g, ' '); return x.length > 110 ? x.slice(0, 110).replace(/\s+\S*$/, '') + ' …' : x; };
async function fuelle(n, zeilen, schluessel) {
  await neuDigest();
  const pfad = `web/lists(guid'${id[L(n)]}')/items`, alt = await alle(`${pfad}?$select=${schluessel.join(',')}&$top=2000`), k = x => schluessel.map(s => String(x[s] ?? '').replace(/\s+/g, ' ').trim()).join('|'), schon = new Set(alt.map(k));
  /* Nach einem Abbruch sind genau die ersten Zeilen da, dann geht es dort weiter. Sonst hat jemand die Liste schon bearbeitet: nicht anfassen. */
  if (alt.length && (alt.length >= zeilen.length || !zeilen.slice(0, alt.length).every(z => schon.has(k(z))))) return sag(L(n), 'ist schon gefüllt, bleibt unverändert');
  const fehlt = zeilen.filter(z => !schon.has(k(z)));
  for (const [i, z] of fehlt.entries()) { if (i && i % 200 == 0) await neuDigest(); await api(pfad, z); }
  sag(L(n), fehlt.length + ' Einträge ergänzt');
}
await fuelle('Notenschluessel', noten.map(x => ({ Title: String(x.n).replace('.', ','), AbProzent: x.ab, Note: x.n })), ['AbProzent']);
await fuelle('Pruefpunkte', punkte, ['Fassung', 'Teil', 'BereichNr', 'Title']);
await fuelle('Einstellungsrechte', [{ Title: ich.Title, PersonId: ich.Id, Ansprechpartner: true }], ['PersonId']);
if (mitThemen) await fuelle('Themendatenbank', [...themen.values()].map(x => ({ Title: kurz(x.t), Thema: x.t, Lernfeld: x.lf, BetreuungId: x.lk, ThemaStatus: 'Archiv', KlasseFrueher: [...x.kl].join(', ').slice(0, 255) })), ['Thema']);
sag('Fertig. Das Prüfungstool HBF Sozialassistenz kann jetzt geöffnet werden.');
alert('Fertig. Alle Listen sind angelegt.');
})().catch(e => { console.error(e); alert('Abgebrochen: ' + e.message + '\n\nDu kannst das Skript nach der Korrektur einfach noch einmal ausführen.'); });
