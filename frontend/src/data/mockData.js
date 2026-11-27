// Ukázková data místo databáze. Názvy polí odpovídají entitám ze Spring Bootu.
// Později je nahradí volání REST API (viz services/dataService.js).

// Ukázkoví uživatelé (autoři recenzí). Registrovaní uživatelé jsou v LocalStorage (authService).
export const uzivatele = [
  {
    idUzivatele: 101, prezdivka: 'Jana', email: 'jana@example.com',
    krestniJmeno: 'Jana', prijmeni: 'Nováková', popisProfilu: 'Miluju kavárny a dobrou kávu.',
    mesto: { nazev: 'Pardubice' }, datumRegistrace: '2026-01-15',
  },
  {
    idUzivatele: 102, prezdivka: 'Petr', email: 'petr@example.com',
    krestniJmeno: 'Petr', prijmeni: 'Svoboda', popisProfilu: 'Hledám nejlepší pizzu v republice.',
    mesto: { nazev: 'Praha' }, datumRegistrace: '2026-02-03',
  },
  {
    idUzivatele: 103, prezdivka: 'Eva', email: 'eva@example.com',
    krestniJmeno: 'Eva', prijmeni: 'Dvořáková', popisProfilu: '',
    mesto: { nazev: 'Brno' }, datumRegistrace: '2026-03-21',
  },
]

export const mesta = [
  { idMesta: 1, nazev: 'Praha' },
  { idMesta: 2, nazev: 'Brno' },
  { idMesta: 3, nazev: 'Ostrava' },
  { idMesta: 4, nazev: 'Plzeň' },
  { idMesta: 5, nazev: 'Olomouc' },
  { idMesta: 6, nazev: 'Pardubice' },
]

export const typyPodniku = [
  { idTypuPodniku: 1, nazev: 'Kavárna' },
  { idTypuPodniku: 2, nazev: 'Restaurace' },
  { idTypuPodniku: 4, nazev: 'Bar' },
]

export const stitky = [
  { nazev: 'Dobrá káva' },
  { nazev: 'Zahrádka' },
  { nazev: 'Pet friendly' },
  { nazev: 'Wi-Fi' },
  { nazev: 'Vegetariánské' },
]

export const viditelnosti = [
  { idViditelnosti: 1, nazev: 'Anonymní', ikona: 'visibility_off' },
  { idViditelnosti: 2, nazev: 'Veřejné', ikona: 'public' },
  { idViditelnosti: 3, nazev: 'Pouze přátelé', ikona: 'group' },
  { idViditelnosti: 4, nazev: 'Pouze já', ikona: 'lock' },
]

const typ = (id) => typyPodniku.find((t) => t.idTypuPodniku === id)
const tagy = (...nazvy) => nazvy.map((nazev) => ({ nazev }))

export const podniky = [
  {
    idPodniku: 1,
    nazev: 'Kavárna U Mostu',
    popis: 'Příjemná kavárna u řeky s domácími dezerty.',
    typPodniku: typ(1),
    telefon: '+420 466 123 456',
    urlWebu: 'https://example.com/umostu',
    oteviraciDoba: 'Po–Pá 8:00–18:00, So–Ne 9:00–16:00',
    adresa: { ulice: 'Mostecká', cisloPopisne: '12', mesto: { nazev: 'Pardubice' }, psc: '530 02' },
    stitky: tagy('Dobrá káva', 'Wi-Fi'),
    profilovaFotka: null,
  },
  {
    idPodniku: 2,
    nazev: 'Pizzeria Roma',
    popis: 'Italská kuchyně a pizza z pece na dřevo.',
    typPodniku: typ(2),
    telefon: '+420 222 333 444',
    urlWebu: '',
    oteviraciDoba: 'Denně 11:00–23:00',
    adresa: { ulice: 'Vodičkova', cisloPopisne: '8', mesto: { nazev: 'Praha' }, psc: '110 00' },
    stitky: tagy('Zahrádka', 'Vegetariánské'),
    profilovaFotka: null,
  },
  {
    idPodniku: 3,
    nazev: 'Bar Noir',
    popis: 'Koktejlový bar v centru města.',
    typPodniku: typ(4),
    telefon: '',
    urlWebu: 'https://example.com/noir',
    oteviraciDoba: 'Út–So 18:00–02:00',
    adresa: { ulice: 'Dlouhá', cisloPopisne: '21', mesto: { nazev: 'Brno' }, psc: '602 00' },
    stitky: tagy('Wi-Fi'),
    profilovaFotka: null,
  },
  {
    idPodniku: 4,
    nazev: 'Kavárna Zrno',
    popis: 'Pražírna s výběrovou kávou.',
    typPodniku: typ(1),
    telefon: '+420 777 888 999',
    urlWebu: '',
    oteviraciDoba: '',
    adresa: { ulice: 'Příčná', cisloPopisne: '3', mesto: { nazev: 'Olomouc' }, psc: '779 00' },
    stitky: tagy('Dobrá káva', 'Pet friendly'),
    profilovaFotka: null,
  },
  {
    idPodniku: 5,
    nazev: 'Restaurace U Lípy',
    popis: 'Česká kuchyně v klidném prostředí.',
    typPodniku: typ(2),
    telefon: '+420 555 111 222',
    urlWebu: '',
    oteviraciDoba: 'Po–Ne 10:00–22:00',
    adresa: { ulice: 'Náměstí', cisloPopisne: '1', mesto: { nazev: 'Pardubice' }, psc: '530 02' },
    stitky: tagy('Zahrádka', 'Pet friendly'),
    profilovaFotka: null,
  },
  {
    idPodniku: 6,
    nazev: 'Pivní bar Chmel',
    popis: 'Craft piva z celé republiky.',
    typPodniku: typ(4),
    telefon: '',
    urlWebu: '',
    oteviraciDoba: 'Po–So 16:00–24:00',
    adresa: { ulice: 'Husova', cisloPopisne: '17', mesto: { nazev: 'Plzeň' }, psc: '301 00' },
    stitky: tagy('Pet friendly'),
    profilovaFotka: null,
  },
]

// Výchozí recenze (do LocalStorage se kopírují až při první změně).
export const recenze = [
  {
    idObsahu: 1, idPodniku: 1, idAutora: 101, autorPrezdivka: 'Jana', hodnoceni: 4,
    text: 'Skvělá káva a ještě lepší cheesecake. Obsluha milá, jen byl večer trochu hluk.',
    utrata: 180, datumVytvoreni: '2026-10-02', datumNavstevy: '2026-10-01',
    idViditelnosti: 2, stitky: tagy('Dobrá káva'), fotky: [],
  },
  {
    idObsahu: 2, idPodniku: 2, idAutora: 102, autorPrezdivka: 'Petr', hodnoceni: 5,
    text: 'Nejlepší pizza, kterou jsem tu jedl. Těsto křupavé, suroviny čerstvé.',
    utrata: 350, datumVytvoreni: '2026-10-10', datumNavstevy: '2026-10-09',
    idViditelnosti: 2, stitky: tagy('Zahrádka'), fotky: [],
  },
  {
    idObsahu: 3, idPodniku: 3, idAutora: 102, autorPrezdivka: 'Petr', hodnoceni: 3,
    text: 'Koktejly dobré, ale dlouho se čekalo a bylo narváno. Za mě průměr.',
    utrata: 620, datumVytvoreni: '2026-10-15', datumNavstevy: '2026-10-14',
    idViditelnosti: 2, stitky: tagy('Wi-Fi'), fotky: [],
  },
  {
    idObsahu: 4, idPodniku: 4, idAutora: 103, autorPrezdivka: 'Eva', hodnoceni: 5,
    text: 'Pražírna, která ví, co dělá. Flat white byl perfektní a můžete tu s pejskem.',
    utrata: 140, datumVytvoreni: '2026-10-20', datumNavstevy: '2026-10-19',
    idViditelnosti: 2, stitky: tagy('Dobrá káva', 'Pet friendly'), fotky: [],
  },
  {
    idObsahu: 5, idPodniku: 3, idAutora: 103, autorPrezdivka: 'Eva', hodnoceni: 4,
    text: 'Hezky zařízený bar, příjemná hudba. Anonymně přidávám, že dobré bylo i jídlo.',
    utrata: 480, datumVytvoreni: '2026-10-25', datumNavstevy: '2026-10-24',
    idViditelnosti: 1, stitky: tagy('Wi-Fi'), fotky: [],
  },
  {
    idObsahu: 6, idPodniku: 1, idAutora: 101, autorPrezdivka: 'Jana', hodnoceni: 2,
    text: 'Soukromá poznámka: příště si objednat něco jiného než koláč.',
    utrata: 95, datumVytvoreni: '2026-11-01', datumNavstevy: '2026-10-31',
    idViditelnosti: 4, stitky: [], fotky: [],
  },
]
