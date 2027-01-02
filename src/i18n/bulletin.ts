// Text of the weekly bulletin (src/views/BulletinPages.astro) in each language.
// Sentences only say what the figures show: a change or a gap under 0.2° is written as "no change" / "normal".
// Writing rules: .claude/skills/ecriture-humaine/SKILL.md.
import type { Lang } from './langs';
import { MORE_LANGS, type MoreLang } from './more/defs';
import { more } from './more';

type N = (v: number) => string; // a number with one decimal, in the language's format
export type BulletinText = {
  name: string;
  indexTitle: string; indexDescription: string; indexH1: string; indexLead: string;
  title: (date: string) => string;
  description: (date: string, avg: string) => string;
  stamp: (published: string, measured: string, before: string) => string;
  lead: (avg: string, places: string, d7: number | null, anom: number | null, n: N) => string;
  warmest: string; inEurope: string; coldest: string;
  moved: string; up: string; down: string; calm: (threshold: string) => string;
  normal: string; cols: { sea: string; avg: string; d7: string; anom: string };
  biggestGap: (name: string, gap: number, n: N) => string;
  swim: string; noSuit: string; suit: string; none20: string;
  source: (period: string) => string;
  all: string; previous: string; next: string;
  item: (date: string) => string;
  itemSub: (avg: string, d7: string) => string;
  feedTitle: string; homeTitle: string;
};

const fr: BulletinText = {
  name: 'Bulletin',
  indexTitle: 'Température de la mer : le bulletin de la semaine',
  indexDescription: "Chaque semaine, le point sur la température de la mer en Europe : les eaux les plus chaudes, les hausses et les baisses en sept jours, l'écart à la normale.",
  indexH1: 'Le bulletin de la semaine',
  indexLead: 'Un point par semaine, publié le jeudi, à partir des mesures satellite.',
  title: (d) => `Température de la mer : le point du ${d}`,
  description: (d, avg) => `Mer en Europe au ${d} : ${avg}° en moyenne. Les eaux les plus chaudes, ce qui a bougé en sept jours et l'écart à la normale, mer par mer.`,
  stamp: (p, m, b) => `Publié le ${p}. Mesures du ${m}, comparées à celles du ${b}.`,
  lead: (avg, places, d7, anom, n) =>
    `L'eau est à ${avg}° en moyenne sur les ${places} plages et ports suivis en Europe.`
    + (d7 == null ? '' : Math.abs(d7) < 0.2 ? " Elle n'a presque pas bougé en sept jours" : ` C'est ${n(Math.abs(d7))}° de ${d7 < 0 ? 'moins' : 'plus'} qu'il y a sept jours`)
    + (anom == null ? '.' : Math.abs(anom) < 0.2 ? `${d7 == null ? ' Elle est' : ', et elle est'} dans la normale de saison.` : `${d7 == null ? " C'est" : ', et'} ${n(Math.abs(anom))}° ${anom < 0 ? 'sous' : 'au-dessus de'} la normale de saison.`),
  warmest: "Où l'eau est la plus chaude", inEurope: 'En Europe', coldest: 'Le plus froid',
  moved: 'Ce qui a bougé en sept jours', up: 'En hausse', down: 'En baisse',
  calm: (th) => `Semaine calme : aucune région n'a bougé de plus de ${th}°.`,
  normal: 'Par rapport à la normale', cols: { sea: 'Mer', avg: 'Moyenne', d7: '7 jours', anom: 'Écart' },
  biggestGap: (name, gap, n) => `Le plus gros écart : ${name}, ${n(Math.abs(gap))}° ${gap < 0 ? 'sous' : 'au-dessus de'} la normale.`,
  swim: 'Où nager cette semaine', noSuit: 'Sans combinaison (20° et plus)', suit: 'Avec une combinaison (14° à 20°)',
  none20: "Aucune région n'atteint 20° en moyenne cette semaine.",
  source: (period) => `Mesures : satellite NOAA Coral Reef Watch, une valeur par jour et par plage. Normale : moyenne ${period} à la même date.`,
  all: 'Tous les bulletins', previous: 'Semaine précédente', next: 'Semaine suivante',
  item: (d) => `Le point du ${d}`,
  itemSub: (avg, d7) => `Europe ${avg}°, ${d7} en sept jours`,
  feedTitle: 'SeaTemp : le bulletin de la semaine', homeTitle: 'Le point de la semaine',
};

const en: BulletinText = {
  name: 'Weekly report',
  indexTitle: 'Sea temperature in Europe: the weekly report',
  indexDescription: 'Every week, where European sea temperatures stand: the warmest water, the rises and falls over seven days, and the gap to normal.',
  indexH1: 'The weekly report',
  indexLead: 'One report a week, published on Thursdays, from satellite measurements.',
  title: (d) => `Sea temperature report, ${d}`,
  description: (d, avg) => `European seas on ${d}: ${avg}° on average. The warmest water, what moved in seven days and the gap to normal, sea by sea.`,
  stamp: (p, m, b) => `Published ${p}. Measurements from ${m}, compared with ${b}.`,
  lead: (avg, places, d7, anom, n) =>
    `The water averages ${avg}° across the ${places} beaches and harbours we track in Europe.`
    + (d7 == null ? '' : Math.abs(d7) < 0.2 ? ' It has barely moved in seven days' : ` That is ${n(Math.abs(d7))}° ${d7 < 0 ? 'colder' : 'warmer'} than seven days ago`)
    + (anom == null ? '.' : Math.abs(anom) < 0.2 ? `${d7 == null ? ' It is' : ', and it is'} right on the seasonal normal.` : `${d7 == null ? ' That is' : ', and'} ${n(Math.abs(anom))}° ${anom < 0 ? 'below' : 'above'} the seasonal normal.`),
  warmest: 'Where the water is warmest', inEurope: 'In Europe', coldest: 'Coldest',
  moved: 'What moved in seven days', up: 'Rising', down: 'Falling',
  calm: (th) => `A quiet week: no region moved by more than ${th}°.`,
  normal: 'Against the normal', cols: { sea: 'Sea', avg: 'Average', d7: '7 days', anom: 'Gap' },
  biggestGap: (name, gap, n) => `The widest gap: ${name}, ${n(Math.abs(gap))}° ${gap < 0 ? 'below' : 'above'} normal.`,
  swim: 'Where to swim this week', noSuit: 'Without a wetsuit (20° and above)', suit: 'With a wetsuit (14° to 20°)',
  none20: 'No region averages 20° this week.',
  source: (period) => `Measurements: NOAA Coral Reef Watch satellite, one value a day for each place. Normal: ${period} average for the same date.`,
  all: 'All reports', previous: 'Previous week', next: 'Next week',
  item: (d) => `Report of ${d}`,
  itemSub: (avg, d7) => `Europe ${avg}°, ${d7} in seven days`,
  feedTitle: 'SeaTemp: the weekly report', homeTitle: "This week's report",
};

const de: BulletinText = {
  name: 'Wochenbericht',
  indexTitle: 'Wassertemperaturen in Europa: der Wochenbericht',
  indexDescription: 'Jede Woche der Stand der Wassertemperaturen in Europa: die wärmsten Orte, Anstiege und Rückgänge in sieben Tagen, die Abweichung vom Mittel.',
  indexH1: 'Der Wochenbericht',
  indexLead: 'Ein Bericht pro Woche, jeden Donnerstag, auf Basis von Satellitenmessungen.',
  title: (d) => `Wassertemperaturen in Europa: Stand vom ${d}`,
  description: (d, avg) => `Europas Meere am ${d}: im Schnitt ${avg}°. Die wärmsten Orte, die Veränderung in sieben Tagen und die Abweichung vom Mittel je Meer.`,
  stamp: (p, m, b) => `Veröffentlicht am ${p}. Messwerte vom ${m}, verglichen mit dem ${b}.`,
  lead: (avg, places, d7, anom, n) =>
    `Im Schnitt hat das Wasser ${avg}° an den ${places} Stränden und Häfen, die wir in Europa verfolgen.`
    + (d7 == null ? '' : Math.abs(d7) < 0.2 ? ' In sieben Tagen hat es sich kaum verändert' : ` Das sind ${n(Math.abs(d7))}° ${d7 < 0 ? 'weniger' : 'mehr'} als vor sieben Tagen`)
    + (anom == null ? '.' : Math.abs(anom) < 0.2 ? `${d7 == null ? ' Das entspricht' : ' und entspricht'} dem langjährigen Mittel für die Jahreszeit.` : `${d7 == null ? ' Das sind' : ' und'} ${n(Math.abs(anom))}° ${anom < 0 ? 'unter' : 'über'} dem langjährigen Mittel für die Jahreszeit.`),
  warmest: 'Wo das Wasser am wärmsten ist', inEurope: 'In Europa', coldest: 'Am kältesten',
  moved: 'Was sich in sieben Tagen verändert hat', up: 'Wärmer', down: 'Kälter',
  calm: (th) => `Eine ruhige Woche: Keine Region hat sich um mehr als ${th}° verändert.`,
  normal: 'Im Vergleich zum Mittel', cols: { sea: 'Meer', avg: 'Mittel', d7: '7 Tage', anom: 'Abweichung' },
  biggestGap: (name, gap, n) => `Die größte Abweichung: ${name}, ${n(Math.abs(gap))}° ${gap < 0 ? 'unter' : 'über'} dem Mittel.`,
  swim: 'Wo man diese Woche schwimmen kann', noSuit: 'Ohne Neoprenanzug (ab 20°)', suit: 'Mit Neoprenanzug (14° bis 20°)',
  none20: 'Keine Region erreicht diese Woche im Schnitt 20°.',
  source: (period) => `Messwerte: Satellit NOAA Coral Reef Watch, ein Wert pro Tag und Ort. Mittel: Durchschnitt ${period} für dasselbe Datum.`,
  all: 'Alle Berichte', previous: 'Vorwoche', next: 'Folgewoche',
  item: (d) => `Stand vom ${d}`,
  itemSub: (avg, d7) => `Europa ${avg}°, ${d7} in sieben Tagen`,
  feedTitle: 'SeaTemp: der Wochenbericht', homeTitle: 'Der Wochenbericht',
};

const it: BulletinText = {
  name: 'Bollettino',
  indexTitle: 'Temperatura del mare in Europa: il bollettino settimanale',
  indexDescription: 'Ogni settimana il punto sulla temperatura del mare in Europa: le acque più calde, i rialzi e i cali in sette giorni, lo scarto dalla norma.',
  indexH1: 'Il bollettino settimanale',
  indexLead: 'Un bollettino a settimana, pubblicato il giovedì, a partire dalle misure satellitari.',
  title: (d) => `Temperatura del mare, ${d}: il punto della settimana`,
  description: (d, avg) => `I mari d'Europa, ${d}: ${avg}° in media. Le acque più calde, cosa è cambiato in sette giorni e lo scarto dalla norma, mare per mare.`,
  stamp: (p, m, b) => `Pubblicato: ${p}. Misure: ${m} (confronto: ${b}).`,
  lead: (avg, places, d7, anom, n) =>
    `L'acqua è a ${avg}° in media sulle ${places} spiagge e località che seguiamo in Europa.`
    + (d7 == null ? '' : Math.abs(d7) < 0.2 ? ' In sette giorni non si è quasi mossa' : ` Sono ${n(Math.abs(d7))}° in ${d7 < 0 ? 'meno' : 'più'} rispetto a sette giorni fa`)
    + (anom == null ? '.' : Math.abs(anom) < 0.2 ? `${d7 == null ? ' È' : ', ed è'} nella norma per la stagione.` : `${d7 == null ? ' Sono' : ', e'} ${n(Math.abs(anom))}° ${anom < 0 ? 'sotto' : 'sopra'} la norma stagionale.`),
  warmest: "Dove l'acqua è più calda", inEurope: 'In Europa', coldest: 'La più fredda',
  moved: 'Cosa è cambiato in sette giorni', up: 'In rialzo', down: 'In calo',
  calm: (th) => `Settimana tranquilla: nessuna regione si è mossa di più di ${th}°.`,
  normal: 'Rispetto alla norma', cols: { sea: 'Mare', avg: 'Media', d7: '7 giorni', anom: 'Scarto' },
  biggestGap: (name, gap, n) => `Lo scarto più ampio: ${name}, ${n(Math.abs(gap))}° ${gap < 0 ? 'sotto' : 'sopra'} la norma.`,
  swim: 'Dove nuotare questa settimana', noSuit: 'Senza muta (20° e oltre)', suit: 'Con la muta (da 14° a 20°)',
  none20: 'Nessuna regione arriva a 20° di media questa settimana.',
  source: (period) => `Misure: satellite NOAA Coral Reef Watch, un valore al giorno per ogni località. Norma: media ${period} alla stessa data.`,
  all: 'Tutti i bollettini', previous: 'Settimana precedente', next: 'Settimana successiva',
  item: (d) => `Il punto, ${d}`,
  itemSub: (avg, d7) => `Europa ${avg}°, ${d7} in sette giorni`,
  feedTitle: 'SeaTemp: il bollettino settimanale', homeTitle: 'Il punto della settimana',
};

export const BULLETIN_TEXT: Record<Lang, BulletinText> = { fr, en, de, it, ...Object.fromEntries(MORE_LANGS.map((l) => [l, more[l].bulletin])) as Record<MoreLang, BulletinText> };

/** The daily page (/fr/bulletin/): its name, its <title> (always the same, no date) and the heading that differs from the weekly one. */
export const DAILY_TEXT: Record<Lang, { name: string; title: string; swim: string }> = {
  fr: { name: "Le bulletin du jour", title: "Le bulletin du jour : températures de la mer en Europe", swim: "Où nager aujourd'hui" },
  en: { name: "Today's report", title: "Today's report: sea temperatures in Europe", swim: "Where to swim today" },
  de: { name: "Der Tagesbericht", title: "Der Tagesbericht: Wassertemperaturen in Europa", swim: "Wo man heute schwimmen kann" },
  it: { name: "Il bollettino del giorno", title: "Il bollettino del giorno: temperature del mare in Europa", swim: "Dove nuotare oggi" },
  es: { name: "Boletín del día", title: "Boletín del día: temperatura del mar en Europa", swim: "Dónde nadar hoy" },
  pt: { name: "Boletim do dia", title: "Boletim do dia: temperatura do mar na Europa", swim: "Onde nadar hoje" },
  nl: { name: "Dagbericht", title: "Dagbericht: zeewatertemperatuur in Europa", swim: "Waar je vandaag kunt zwemmen" },
  pl: { name: "Raport dnia", title: "Raport dnia: temperatura morza w Europie", swim: "Gdzie dziś popływać" },
  cs: { name: "Denní zpráva", title: "Denní zpráva: teplota moře v Evropě", swim: "Kde si dnes zaplavat" },
  sk: { name: "Denná správa", title: "Denná správa: teplota mora v Európe", swim: "Kde si dnes zaplávať" },
  hu: { name: "Napi jelentés", title: "Napi jelentés: tengervíz-hőmérséklet Európában", swim: "Hol érdemes ma úszni" },
  ro: { name: "Raportul zilei", title: "Raportul zilei: temperatura mării în Europa", swim: "Unde poți înota azi" },
  hr: { name: "Dnevni izvještaj", title: "Dnevni izvještaj: temperatura mora u Europi", swim: "Gdje plivati danas" },
  bg: { name: "Дневен бюлетин", title: "Дневен бюлетин: температура на морето в Европа", swim: "Къде да плуваме днес" },
  el: { name: "Ημερήσιο δελτίο", title: "Ημερήσιο δελτίο: θερμοκρασία θάλασσας στην Ευρώπη", swim: "Πού να κολυμπήσετε σήμερα" },
  sv: { name: "Dagsrapport", title: "Dagsrapport: havstemperaturer i Europa", swim: "Var man kan simma i dag" },
  da: { name: "Dagsrapport", title: "Dagsrapport: havtemperaturer i Europa", swim: "Hvor man kan svømme i dag" },
  no: { name: "Dagsrapport", title: "Dagsrapport: sjøtemperaturer i Europa", swim: "Hvor du kan svømme i dag" },
  fi: { name: "Päiväraportti", title: "Päiväraportti: meriveden lämpötila Euroopassa", swim: "Missä uida tänään" },
};
