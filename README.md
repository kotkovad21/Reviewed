# reviewed

Komunitní webová aplikace pro recenze podniků (kavárny, restaurace, bary). Uživatelé přidávají recenze
se štítky a fotkami, nastavují jejich viditelnost (veřejná, pro přátele, soukromá), ukládají si podniky
a spravují síť přátel.

Projekt vznikl ve dvou částech:

| Složka | Obsah |
|---|---|
| `frontend/` | **React 19 + Vite**, jednostránková aplikace (SPA), semestrální práce BTWA2 |
| `backend/` | **Spring Boot 4** (Java 21), REST API a Oracle databáze z předchozího semestru |
| `dokumentace/` | Dokumentace z minulého semestru (SRS, SDD, uživatelská a administrátorská příručka) |

Frontend je rozdělený do komponent, zachovává původní HTML strukturu, názvy CSS tříd i vzhled aplikace.

## Rychlé spuštění (bez backendu, demo režim)

Potřebuješ aktuální Node.js (Vite 8 vyžaduje 20.19 nebo novější). Databáze ani backend nejsou nutné.

```
cd frontend
npm install
npm run dev
```

Aplikace běží na <http://localhost:5173>. Když backend není dostupný, aplikace to při startu pozná,
přepne se do **demo režimu** a nahoře zobrazí pruh „Backend není dostupný“. Data jsou pak ukázková
a změny se ukládají do LocalStorage prohlížeče (zůstávají jen v tom prohlížeči). V demo režimu se můžeš
zaregistrovat a přihlásit libovolným účtem.

## Spuštění s backendem a databází

Backend vyžaduje přístup k Oracle databázi (školní databáze je dostupná jen přes VPN).

1. Do složky `backend` zkopíruj `application-local.properties.example` jako `application-local.properties`
   a doplň adresu, uživatele a heslo databáze. Soubor je v `.gitignore`, do Gitu se nedostane.
   Údaje lze zadat i proměnnými prostředí `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
2. Ze složky `backend` spusť backend (běží na portu 8080):

   ```
   cd backend
   ./mvnw spring-boot:run
   ```

3. V jiném terminálu spusť frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

Vývojový server Vite (i `npm run prod`) přesměrovává `/api` a `/image` na backend. Jiný port backendu lze zadat
proměnnou `BACKEND_URL` (například `BACKEND_URL=http://localhost:8081 npm run dev`).

Aplikace si sama zvolí režim: když odpoví `/api/health`, používá backend, jinak demo data. Při výpadku
backendu za běhu se přepne do demo režimu automaticky.

## Příkazy frontendu

| Příkaz | Co dělá |
|---|---|
| `npm run dev` | vývojový server s hot reloadem (port 5173) |
| `npm test` | všechny testy (Vitest + React Testing Library) |
| `npm run lint` | kontrola kódu (ESLint) |
| `npm run build` | produkční sestavení do `dist/` |
| `npm run prod` | produkční sestavení a jeho spuštění na <http://localhost:4173> |

Výkon (Lighthouse) se měří vždy na `npm run prod`, ne na vývojovém serveru. Ten je kvůli ladicí verzi Reactu
a nezabalenému kódu několikanásobně pomalejší.

## Příkazy backendu

| Příkaz | Co dělá |
|---|---|
| `./mvnw spring-boot:run` | spustí backend |
| `./mvnw test` | spustí testy (nutná databáze; jednotkové testy bez databáze: `-Dtest=PasswordEncoderTest,CustomUserDetailsServiceTest,ImageResizerTest`) |

## Stránky aplikace

| Adresa | Stránka | Přístup |
|---|---|---|
| `/` | úvodní stránka, nejlépe hodnocené podniky | všichni |
| `/places`, `/place/:id` | podniky s filtry a detail podniku | všichni |
| `/reviews`, `/review/:id` | recenze s filtry a detail recenze | všichni |
| `/profil/:id` | veřejný profil uživatele | všichni |
| `/login`, `/register` | přihlášení a registrace | všichni |
| `/visits`, `/saved`, `/friends` | moje návštěvy, uložené podniky, přátelé | přihlášení |
| `/profile` | profil a jeho nastavení (veřejný náhled nebo úpravy) | přihlášení |
| `/insert` | přidání recenze | přihlášení |
| `/admin/addPlace` | přidání podniku | správce |

## Struktura frontendu

```
frontend/src
├── pages/        stránky (jedna na adresu)
├── components/   znovupoužitelné komponenty (karty, filtry, formuláře, okna)
├── context/      AuthContext, stav přihlášeného uživatele
├── hooks/        useAsync, usePagedList, useListFilters, useDataSource, ...
├── services/     datová vrstva: dataService vybírá mezi apiDataService a mockDataService
├── utils/        validace, PSČ a města, zmenšení obrázků
├── data/         ukázková data pro demo režim
└── styles/       původní CSS soubory, názvy tříd zůstaly beze změny
```

Stav aplikace řeší React Context (přihlášený uživatel) a vlastní hooky. Data stránek se načítají přes
`useAsync` a `usePagedList` (stránkování po 12 položkách). Validace formulářů běží v prohlížeči i na serveru.
Stránky se načítají líně (`React.lazy`), takže úvodní balíček je malý.

## Zabezpečení

- Hesla jsou v databázi uložená jako BCrypt hash (původně v čistém textu). Starší hesla v čistém textu se
  při přihlášení automaticky přehashují.
- Přihlašovací údaje k databázi nejsou v Gitu. Kdo je měl dřív v historii, měl by heslo změnit.
- Přihlášení používá session cookie. CSRF ochrana je vypnutá jen pro REST API (`/api/**`).

## Testy

- Frontend: 115 testů v 18 souborech (validace, datová vrstva, výběr zdroje dat, stránky přidání recenze,
  přidání podniku a profil).
- Backend: 19 jednotkových testů (kódování hesel, přehashování při přihlášení, zmenšení fotek).

## Licence a původ

Semestrální projekt. Dokumentace z předchozího semestru je ve složce `dokumentace/`.
