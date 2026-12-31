// Region names in the languages of src/i18n/more/, where the Wikidata label is missing or awkward for a visitor
// ("Periferia de Creta", "Eparchía Lárnakas"). One line per region, in the order of ORDER; an empty cell keeps the label.
const ORDER = ['es', 'pt', 'nl', 'pl', 'cs', 'sk', 'hu', 'ro', 'hr', 'bg', 'el', 'sv', 'da', 'no', 'fi'];
const TABLE = `
espagne/iles-baleares|Islas Baleares|Ilhas Baleares|Balearen|Baleary|Baleáry|Baleáry|Baleár-szigetek|Insulele Baleare|Baleari|Балеарски острови|Βαλεαρίδες Νήσοι|Balearerna|Balearerne|Balearene|Baleaarit
espagne/canaries|Islas Canarias|Canárias|Canarische Eilanden|Wyspy Kanaryjskie|Kanárské ostrovy|Kanárske ostrovy|Kanári-szigetek|Insulele Canare|Kanarski otoci|Канарски острови|Κανάριες Νήσοι|Kanarieöarna|De Kanariske Øer|Kanariøyene|Kanariansaaret
espagne/pays-basque|País Vasco|País Basco|Baskenland|Kraj Basków|Baskicko|Baskicko|Baszkföld|Țara Bascilor|Baskija|Страна на баските|Χώρα των Βάσκων|Baskien|Baskerlandet|Baskerland|Baskimaa
espagne/communaute-valencienne|Comunidad Valenciana|Comunidade Valenciana|Valencia|Walencja|Valencie|Valencia|Valencia|Valencia|Valencija|Валенсия|Βαλένθια|Valencia|Valencia|Valencia|Valencia
espagne/murcie|Murcia|Múrcia|Murcia|Murcja|Murcia|Murcia|Murcia|Murcia|Murcia|Мурсия|Μούρθια|Murcia|Murcia|Murcia|Murcia
france/corse|Córcega|Córsega|Corsica|Korsyka|Korsika|Korzika|Korzika|Corsica|Korzika|Корсика|Κορσική|Korsika|Korsika|Korsika|Korsika
grece/crete|Creta|Creta|Kreta|Kreta|Kréta|Kréta|Kréta|Creta|Kreta|Крит|Κρήτη|Kreta|Kreta|Kreta|Kreeta
grece/iles-ioniennes|Islas Jónicas|Ilhas Jónicas|Ionische Eilanden|Wyspy Jońskie|Jónské ostrovy|Iónske ostrovy|Jón-szigetek|Insulele Ionice|Jonski otoci|Йонийски острови|Ιόνια Νησιά|Joniska öarna|De Joniske Øer|De joniske øyer|Joniansaaret
grece/attique|Ática|Ática|Attica|Attyka|Attika|Attika|Attika|Attica|Atika|Атика|Αττική|Attika|Attika|Attika|Attika
grece/egee-meridionale|Egeo Meridional|Egeu Meridional|Zuid-Egeïsche Eilanden|Wyspy Egejskie Południowe|Jižní Egeis|Južné Egejské ostrovy|Dél-égei-szigetek|Egeea de Sud|Južni Egej|Южен Егей|Νότιο Αιγαίο|Sydegeiska öarna|Sydægæiske Øer|De sørlige egeiske øyer|Etelä-Egean saaret
grece/egee-septentrionale|Egeo Septentrional|Egeu Setentrional|Noord-Egeïsche Eilanden|Wyspy Egejskie Północne|Severní Egeis|Severné Egejské ostrovy|Észak-égei-szigetek|Egeea de Nord|Sjeverni Egej|Северен Егей|Βόρειο Αιγαίο|Nordegeiska öarna|Nordægæiske Øer|De nordlige egeiske øyer|Pohjois-Egean saaret
grece/peloponnese|Peloponeso|Peloponeso|Peloponnesos|Peloponez|Peloponés|Peloponéz|Peloponnészosz|Peloponez|Peloponez|Пелопонес|Πελοπόννησος|Peloponnesos|Peloponnes|Peloponnes|Peloponnesos
grece/grece-centrale|Grecia Central|Grécia Central|Centraal-Griekenland|Grecja Środkowa|Střední Řecko|Stredné Grécko|Közép-Görögország|Grecia Centrală|Središnja Grčka|Централна Гърция|Στερεά Ελλάδα|Centrala Grekland|Centralgrækenland|Sentral-Hellas|Keski-Kreikka
grece/macedoine-centrale|Macedonia Central|Macedónia Central|||||||||Κεντρική Μακεδονία||||
grece/macedoine-orientale-et-thrace|Macedonia Oriental y Tracia|Macedónia Oriental e Trácia|||||||||Ανατολική Μακεδονία και Θράκη||||
grece/grece-occidentale|||||||||||Δυτική Ελλάδα||||
grece/epire|||||||||||Ήπειρος||||
portugal/madere|Madeira|Madeira|Madeira|Madera|Madeira|Madeira|Madeira|Madeira|Madeira|Мадейра|Μαδέρα|Madeira|Madeira|Madeira|Madeira
portugal/acores|Azores|Açores|Azoren|Azory|Azory|Azory|Azori-szigetek|Azore|Azori|Азорски острови|Αζόρες|Azorerna|Azorerne|Azorene|Azorit
portugal/faro|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Алгарве (Фаро)|Αλγκάρβε (Φάρο)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)|Algarve (Faro)
croatie/istrie|Istria|Ístria|Istrië|Istria|Istrie|Istria|Isztria|Istria|Istarska županija|Истрия|Ίστρια|Istrien|Istrien|Istria|Istria
allemagne/ville-libre-hanseatique-de-breme|Bremen|Bremen|Bremen|Brema|Brémy|Brémy|Bréma|Bremen|Bremen|Бремен|Βρέμη|Bremen|Bremen|Bremen|Bremen
danemark/hovedstaden|Región Capital|Região da Capital|Hovedstaden|Region Stołeczny|Hovedstaden|Hovedstaden|Hovedstaden|Hovedstaden|Hovedstaden|Столична област|Περιοχή Κοπεγχάγης|Huvudstadsregionen|Hovedstaden|Hovedstaden|Kööpenhaminan seutu
chypre/larnaca|Lárnaca|Lárnaca|Larnaca|Larnaka|Larnaka|Larnaka|Lárnaka|Larnaca|Larnaka|Ларнака|Λάρνακα|Larnaca|Larnaca|Larnaca|Larnaka
chypre/limassol|Limasol|Limassol|Limasol|Limassol|Limassol|Limassol|Limassol|Limassol|Limassol|Лимасол|Λεμεσός|Limassol|Limassol|Limassol|Limassol
chypre/nicosie|Nicosia|Nicósia|Nicosia|Nikozja|Nikósie|Nikózia|Nicosia|Nicosia|Nikozija|Никозия|Λευκωσία|Nicosia|Nicosia|Nicosia|Nikosia
chypre/paphos|Pafos|Pafos|Paphos|Pafos|Pafos|Pafos|Páfosz|Paphos|Pafos|Пафос|Πάφος|Paphos|Paphos|Pafos|Pafos
chypre/famagouste|Famagusta|Famagusta|Famagusta|Famagusta|Famagusta|Famagusta|Famagusta|Famagusta|Famagusta|Фамагуста|Αμμόχωστος|Famagusta|Famagusta|Famagusta|Famagusta
chypre/kyrenia|Kyrenia|Kyrenia|Kyrenia|Kirenia|Kyrenia|Kyrenia|Kyrenia|Kyrenia|Kyrenia|Кирения|Κερύνεια|Kyrenia|Kyrenia|Kyrenia|Kyrenia
finlande/finlande-du-sud-ouest|||||||||||Egentliga Finland|Egentliga Finland|Egentliga Finland|Varsinais-Suomi
finlande/uusimaa||||||||||||||Uusimaa
finlande/laponie|Laponia|Lapónia|Lapland|Laponia|Laponsko|Laponsko|Lappföld|Laponia|Laponija|Лапландия|Λαπωνία|Lappland|Lapland|Lappland|Lappi
finlande/satakunta|||||||Satakunta|Satakunta|Satakunta|||||Satakunta
finlande/ostrobotnie|||||||||||||Österbotten|Österbotten|Pohjanmaa
finlande/ostrobotnie-du-nord||||||||||||Norra Österbotten|Norra Österbotten|Norra Österbotten|Pohjois-Pohjanmaa
finlande/ostrobotnie-centrale|||||||||||||||Keski-Pohjanmaa
albanie/vlore|Vlorë|Vlorë|Vlorë|Wlora|Vlora|Vlora|Vlora|Vlorë|Valona|Вльора|Αυλώνα|Vlorë|Vlorë|Vlorë|Vlorë
albanie/durres|Durrës|Durrës|Durrës|Durrës|Drač|Drač|Durrës|Durrës|Drač|Дуръс|Δυρράχιο|Durrës|Durrës|Durrës|Durrës
lituanie/klaipeda|Klaipėda|Klaipėda|Klaipėda|Kłajpeda|Klaipėda|Klaipėda|Klaipėda|Klaipėda|Klaipėda|Клайпеда|Κλάιπεντα|Klaipėda|Klaipėda|Klaipėda|Klaipėda
france/pays-de-la-loire||||Kraj Loary|||||Pays de la Loire||||||
irlande/connacht|||||||||Connacht||||||
irlande/leinster|||||||||Leinster||||||
irlande/munster|||||||||Munster||||||
irlande/ulster|||||||||Ulster||||||
portugal/lisbonne|||||||||Lisabon||||||
portugal/porto|Oporto|Porto|Porto|Porto|Porto|Porto|Porto|Porto|Porto|Порто|Πόρτο|Porto|Porto|Porto|Porto
malte/saint-paul-s-bay|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar||San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar|San Pawl il-Baħar
`;
export const MORE_REGIONS: Record<string, Record<string, string>> = Object.fromEntries(TABLE.trim().split('\n').map((l) => {
  const [key, ...cells] = l.split('|');
  return [key, Object.fromEntries(ORDER.map((c, i) => [c, cells[i]?.trim()]).filter(([, v]) => v))];
}));

// Administrative words around a name ("Condado de Harju", "Blekinge megye", "Region Hovedstaden"): dropped when what is left
// is a name by itself. Adjectives stay with their noun ("Okręg Wschodni", "Keleti régió", "Zadarska županija").
const PREFIX = /^(periferia|condado|distrito|municipio|municipalidad|provincia|región|voivodato|município|municipalidade|província|região|voivodia|comunidade autónoma|gemeente|district|provincie|obwód|dystrykt|region|gmina miejska|gmina|distrikt|kraj|okres|městská občina|občina|obec|regiunea|districtul|cantonul|comitatul|municipalitatea|comuna urbană|comuna|provincia|voievodatul|županija|periferija|okrug|oblast|općina|gradska općina|regija|regionen|област)\s+(de los |de las |de la |do |da |de |del |a |al )?(?=\p{Lu})/iu;
const SUFFIX = /\s+(megye|régió|kerület|tartomány|község|városi község|distrito|municipality|county|district|distrikt|præfektur|prefektur|fylke|kommune|kommun|kunta|sýsla|syssel|novads|region|\(.*\))$/iu;
const ADJECTIVE = /(ski|cki|ny|ni|ký|ní)$/u; // Polish, Czech
export function cleanRegion(s: string): string {
  const pre = s.replace(PREFIX, '');
  if (!ADJECTIVE.test(pre)) s = pre;
  const suf = s.replace(SUFFIX, '');
  // Hungarian adjectives end in -i ("Keleti régió"), Finnish genitives in -n ("Budvan kunta").
  if (!(/ (régió|tartomány)$/.test(s) && suf.endsWith('i')) && !/kunta$/.test(s)) s = suf;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Local name of the regions Wikidata has in few languages: better than an English one in a Hungarian page. */
export const LOCAL_REGIONS: Record<string, string> = {
  'islande/est': 'Austurland', 'islande/fjords-de-l-ouest': 'Vestfirðir', 'islande/la-capitale': 'Höfuðborgarsvæðið', 'islande/nord-est': 'Norðurland eystra',
  'islande/nord-ouest': 'Norðurland vestra', 'islande/ouest': 'Vesturland', 'islande/peninsule-meridionale': 'Suðurnes', 'islande/sud': 'Suðurland',
  'finlande/finlande-du-sud-ouest': 'Varsinais-Suomi', 'finlande/ostrobotnie-centrale': 'Keski-Pohjanmaa', 'finlande/ostrobotnie-du-nord': 'Pohjois-Pohjanmaa', 'finlande/ostrobotnie': 'Pohjanmaa',
  'lettonie/commune-de-courlande-du-sud': 'Dienvidkurzeme', 'lettonie/talsu-novads': 'Talsi', 'france/occitanie': 'Occitanie',
};
