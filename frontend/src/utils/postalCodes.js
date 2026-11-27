// Vazba město <-> PSČ pro formulář "Přidat podnik".
// psc: hlavní PSČ ve středu města (5 číslic bez mezery), prefixes: začátky PSČ, která k městu patří.
// Je to pomůcka: okolní obce mají často stejný začátek PSČ, takže uživatel může město i PSČ vždy přepsat.
const CITIES = [
  { nazev: 'Praha', psc: '11000', prefixes: ['1'] },
  { nazev: 'Brno', psc: '60200', prefixes: ['600', '601', '602', '603', '604', '605', '606', '607', '608', '609', '61', '62', '63'] },
  { nazev: 'Ostrava', psc: '70200', prefixes: ['700', '701', '702', '703', '704', '705', '706', '707', '708', '709', '71', '72'] },
  { nazev: 'Plzeň', psc: '30100', prefixes: ['30', '31', '320', '321', '322', '323', '324', '325', '326'] },
  { nazev: 'Liberec', psc: '46001', prefixes: ['460', '461', '462', '463'] },
  { nazev: 'Olomouc', psc: '77900', prefixes: ['772', '779'] },
  { nazev: 'České Budějovice', psc: '37001', prefixes: ['370', '371', '372', '373'] },
  { nazev: 'Hradec Králové', psc: '50002', prefixes: ['500', '501', '502', '503'] },
  { nazev: 'Pardubice', psc: '53002', prefixes: ['530', '531', '532', '533'] },
  { nazev: 'Ústí nad Labem', psc: '40001', prefixes: ['400', '401', '402', '403'] },
  { nazev: 'Zlín', psc: '76001', prefixes: ['760', '761', '762', '763'] },
  { nazev: 'Havířov', psc: '73601', prefixes: ['736'] },
  { nazev: 'Kladno', psc: '27201', prefixes: ['272'] },
  { nazev: 'Most', psc: '43401', prefixes: ['434'] },
  { nazev: 'Opava', psc: '74601', prefixes: ['746'] },
  { nazev: 'Jihlava', psc: '58601', prefixes: ['586'] },
  { nazev: 'Karlovy Vary', psc: '36001', prefixes: ['360'] },
  { nazev: 'Cheb', psc: '35002', prefixes: ['350'] },
  { nazev: 'Chrudim', psc: '53701', prefixes: ['537'] },
  { nazev: 'Jablonec nad Nisou', psc: '46601', prefixes: ['466'] },
  { nazev: 'Klatovy', psc: '33901', prefixes: ['339'] },
  { nazev: 'Mladá Boleslav', psc: '29301', prefixes: ['293'] },
  { nazev: 'Přerov', psc: '75002', prefixes: ['750'] },
  { nazev: 'Tábor', psc: '39001', prefixes: ['390'] },
  { nazev: 'Trutnov', psc: '54101', prefixes: ['541'] },
  { nazev: 'Třebíč', psc: '67401', prefixes: ['674'] },
  { nazev: 'Znojmo', psc: '66902', prefixes: ['669'] },
  { nazev: 'Břeclav', psc: '69002', prefixes: ['690'] },
  { nazev: 'Benešov', psc: '25601', prefixes: ['256'] },
  { nazev: 'Písek', psc: '39701', prefixes: ['397'] },
  { nazev: 'Kroměříž', psc: '76701', prefixes: ['767'] },
]

const digitsOnly = (psc) => String(psc ?? '').replace(/\D/g, '')

const byName = (nazev) => CITIES.find((c) => c.nazev === nazev)

// Patří toto PSČ k danému městu? (zadané PSČ se pak při výběru města nepřepisuje)
export function pscBelongsToCity(psc, nazev) {
  const city = byName(nazev)
  const digits = digitsOnly(psc)
  return Boolean(city) && digits.length >= 3 && city.prefixes.some((p) => digits.startsWith(p))
}

// PSČ pro vybrané město. knownPsc jsou PSČ, která už se u města používají v databázi (nejčastější první).
// Z nich se vezme první, které k městu opravdu patří (v databázi jsou i testovací hodnoty jako 12345
// nebo 54101 u Mostu), jinak hlavní PSČ z tabulky. Neznámé město vrátí null.
export function pscForCity(nazev, knownPsc = []) {
  const fromDatabase = knownPsc.find((psc) => pscBelongsToCity(psc, nazev))
  if (fromDatabase) return digitsOnly(fromDatabase)
  return byName(nazev)?.psc ?? null
}

// Název města podle PSČ (stačí první tři číslice), nebo null. Vyhrává nejdelší shodný začátek.
export function cityForPsc(psc) {
  const digits = digitsOnly(psc)
  if (digits.length < 3) return null

  let best = null
  let bestLength = 0
  for (const city of CITIES) {
    for (const prefix of city.prefixes) {
      if (digits.startsWith(prefix) && prefix.length > bestLength) {
        best = city.nazev
        bestLength = prefix.length
      }
    }
  }
  return best
}
