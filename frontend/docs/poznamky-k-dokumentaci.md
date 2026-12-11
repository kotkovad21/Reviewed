# Poznámky k dokumentaci (podklad pro PDF a README)

Průběžně doplňovaný podklad. Z něj se na konci napíše README a technická dokumentace na 1 až 2 strany.
Není to odevzdávaný dokument, jen sběr faktů, aby se nemusely dohledávat.

## 1. Profilování a optimalizace výkonu (Lighthouse)

Měřeno nástrojem Lighthouse 12 v Chrome, mobilní profil (výchozí: Slow 4G, 4× zpomalený procesor),
na produkčním sestavení (`npm run build`, `npm run preview`) proti backendu s databází.

### Před optimalizací

| Stránka | Výkon | Přístupnost | Best Practices | SEO | FCP | LCP | CLS | Přeneseno |
|---|---|---|---|---|---|---|---|---|
| Úvodní `/` | 71 | 83 | 100 | 83 | 2,6 s | 42,8 s | 0,012 | 45,9 MB |
| Podniky `/places` | 66 | 87 | 100 | 83 | 3,9 s | 35,5 s | 0,017 | 48,7 MB |
| Detail podniku `/place/35` | 72 | 90 | 100 | 83 | 2,5 s | 31,1 s | 0,014 | 9,8 MB |
| Detail recenze `/review/128` | 47 | 90 | 100 | 83 | 2,5 s | 31,1 s | 0,955 | 10,0 MB |

### Po optimalizaci

| Stránka | Výkon | Přístupnost | Best Practices | SEO | FCP | LCP | CLS | Přeneseno |
|---|---|---|---|---|---|---|---|---|
| Úvodní `/` | 77 | 95 | 100 | 100 | 2,6 s | 5,1 s | 0,012 | 1,0 MB |
| Podniky `/places` | 88 | 95 | 100 | 100 | 2,1 s | 3,4 s | 0,084 | 0,8 MB |
| Detail podniku `/place/35` | 92 | 93 | 100 | 100 | 2,0 s | 3,1 s | 0,007 | 0,3 MB |
| Detail recenze `/review/128` | 93 | 93 | 100 | 100 | 2,0 s | 3,0 s | 0,012 | 0,5 MB |

### Co způsobovalo problémy (zjištěno z Lighthouse a síťových požadavků)

1. **Fotky z recenzí se posílaly v originálu** (5,7 MB na fotku), i když se zobrazují jako karta o šířce
   pár stovek pixelů.
2. **Statické obrázky** `background_img.png` (7,9 MB) a `footer_img.png` (5,5 MB).
3. **Celý font ikon Material Symbols** (3,9 MB), přitom aplikace používá 28 ikon.
4. Načítání nepoužívaných písem (Istok Web, Roboto Flex) blokovalo vykreslení.
5. Poskakování patičky při načtení dat (CLS 0,955 na detailu recenze).
6. Chybějící popisky tlačítek a výběrů, chybějící meta description, neplatný `robots.txt`.

### Provedené optimalizace

| Oblast | Řešení | Efekt |
|---|---|---|
| Fotky z databáze | Backend `ImageResizer`: `/image/fotka/{id}?w=480` vrací fotku zmenšenou na šířku 480 px (JPEG, kvalita 82), s opravou otočení podle EXIF a s pamětí posledních 300 výsledků. Frontend si žádá 480 px pro karty a 960 px pro velké náhledy | 5,8 MB → 52 kB (480 px), 186 kB (960 px) |
| Statické obrázky | Převod do WebP (1920 px a 1200 px), originály přesunuty do `frontend/originals/` | 8,1 MB → 361 kB, 5,7 MB → 105 kB |
| Ikony | Načítají se jen používané ikony (`icon_names` v `index.html`) | 3,9 MB → 29 kB |
| Písma | Jen Plus Jakarta Sans, bez kurzívy a bez nepoužívaných písem | méně blokujících požadavků |
| JavaScript | Rozdělení kódu po stránkách (`React.lazy`, `Suspense`) | úvodní balíček 388 kB (111 kB gzip) → 255 kB (80 kB gzip) |
| Překreslování | `React.memo` u karet (`PlaceCard`, `PlaceGridCard`, `ReviewCard`, `ReviewListCard`) | při "Načíst další" se nepřekreslují původní karty |
| Načítání obrázků | Líné načítání (`loading="lazy"`), `decoding="async"`, první karty nad záhybem `loading="eager"` s `fetchPriority="high"` | rychlejší LCP |
| Poskakování stránky (CLS) | `min-height: 100vh` u hlavního obsahu, patička leží pod záhybem | CLS 0,955 → 0,012 |
| Přístupnost | `aria-label` u ikonových tlačítek a výběrů, správné pořadí nadpisů na detailu podniku | 83–90 → 93–95 |
| SEO | `lang="cs"`, titulek, meta description, platný `robots.txt` | 83 → 100 |
| Stránkování | Seznamy se načítají po 12 položkách (tlačítko "Načíst další") | méně dat najednou |
| Server | Hlavičky `Cache-Control` u fotek (1 den), `ETag` u profilových fotek | opakovaná načtení z paměti prohlížeče |

### Co zůstává neopraveno (vědomě)

- **Kontrast barev** (odkazy `#af1740` na růžovém pozadí, poměr 3,85 místo 4,5): je to barevná paleta
  původního návrhu, změna by změnila vzhled.
- **Pořadí nadpisů** na detailu podniku (`h1` následuje `h4` v popiscích fotek): vzhled určují CSS selektory
  podle značky, změna by ho ovlivnila.
- **Úvodní stránka: LCP 5,1 s a FCP 2,6 s** v nejpomalejším simulovaném profilu. Je to řetěz: stažení kódu,
  dotaz na API, stažení fotky. Řešením by bylo vykreslování na serveru, což je mimo rozsah zadání.

### Důležité: měřit vždy na produkčním sestavení, ne na vývojovém serveru

Vývojový server (`npm run dev`) posílá každý soubor zvlášť, bez minifikace a s ladicí verzí Reactu,
takže Lighthouse na něm ukazuje mnohem horší čísla. Porovnání stejných stránek proti stejnému backendu:

| | Výkon | FCP | LCP | JavaScript | Požadavků |
|---|---|---|---|---|---|
| Vývojový server (`npm run dev`, port 5173) | 54 / 55 | 16 s | 31–33 s | 5,3 MB | 68 |
| Produkční sestavení (`npm run prod`, port 4173) | 77 / 92 | 2,0–2,6 s | 3,1–5,1 s | 95 kB | 18–22 |

### Jak měření zopakovat

```
cd frontend
npm run prod                          # sestaví aplikaci a spustí ji na http://localhost:4173
                                      # (backend na portu 8080, jiný: BACKEND_URL=http://localhost:8081)
```

Pak v Chrome otevřít `http://localhost:4173`, **F12**, záložka **Lighthouse**, **Analyze page load**.
Nejlépe v anonymním okně (rozšíření v prohlížeči výsledek zhoršují), nebo z příkazové řádky:

```
npx lighthouse http://localhost:4173/ --output=html --output-path=lighthouse-home.html --view
```

## 2. Testování

- **Frontend: Vitest + React Testing Library, 106 testů v 17 souborech** (`npm test`).
  - jednotkové testy logiky: validace (`formValidation`, `authValidation`, `profileValidation`),
    PSČ a města (`postalCodes`), datová vrstva (`mockDataService`, `dataService`, `accountService`,
    `friendsService`, `photoService`)
  - testy komponent: `InsertPage`, `AddPlacePage`, `ProfilePage` (vykreslení, validace, uložení, přepínání pohledů)
  - testy výběru zdroje dat: backend dostupný, nedostupný, chyba 500, výpadek za běhu, 401 a 404
- **Backend: JUnit** `ImageResizerTest` (zmenšení, nezvětšování, EXIF otočení 3, 6 a 8).
- **Statická analýza:** ESLint (`npm run lint`), bez chyb.

## 3. Architektura (stručně)

- React 19 + Vite, React Router (14 stránek, chráněné routy `RequireAuth` a `RequireAdmin`).
- Stav: `AuthContext` (přihlášení), hooky `useAsync`, `usePagedList`, `useListFilters`, `useDataSource`.
- **Datová vrstva** (`src/services`): `dataService` vybírá mezi REST API (`apiDataService`) a ukázkovými
  daty v LocalStorage (`mockDataService`). Při startu se zjistí dostupnost backendu (`/api/health`),
  při výpadku se aplikace přepne do demo režimu a zobrazí pruh "Backend není dostupný".
- Validace vstupů na straně klienta i na serveru.
- Backend: Spring Boot, REST API v balíčku `com.kotkova.reviewed.api`, přihlášení přes session cookie.

## 3b. Zabezpečení hesel a tajných údajů

- **Hesla uživatelů:** ukládají se jako BCrypt hash (`{bcrypt}` + 60 znaků = 68). Dřív byla v databázi v čistém
  textu (`NoOpPasswordEncoder`). Sloupec `UZIVATELE.HESLO` měl jen 20 znaků, proto byl zvětšen na
  `VARCHAR2(100 CHAR)` (jen zvětšení, data se nezměnila). Při startu to hlídá `PasswordColumnCheck`.
- **Limity polí podle databáze** (Oracle v `DATA_LENGTH` uvádí bajty, skutečné znaky jsou `CHAR_LENGTH`):
  přezdívka 3 až 10, jména do 30, popis profilu do 40, e-mail do 20 znaků. Stejné limity má frontend
  (`profileValidation.js`, `authValidation.js`) i backend.
- **Přechod bez výpadku:** `DelegatingPasswordEncoder` ověří i staré heslo v čistém textu (nikdo se nezamkne)
  a `CustomUserDetailsService.updatePassword` ho po úspěšném přihlášení automaticky přehashuje.
- **Jednorázová migrace všech hesel:** `PasswordMigrationRunner`, spouští se jen vlastností
  `--app.migrate-passwords=dry` (jen výpis) nebo `=run` (záloha do `hesla-zaloha-*.csv`, pak přehashování
  s kontrolou každého hashe). Provedeno: 24 uživatelů, všech 24 přehashováno.
- **Jedno místo kódování:** hashování je v `UzivatelService.registrujNovehoUzivatele` (registrace ve Spring
  formuláři i v API) a v `ProfileApiController` (změna hesla). Heslo se nikdy nevrací z API.
- **Délka hesla:** BCrypt bere nejvýše 72 bajtů, proto 6 znaků až 72 bajtů (znak s diakritikou je 2 bajty),
  kontrola na frontendu (`passwordRules.js`) i na backendu (`UzivatelService.zkontrolujDelkuHesla`).
- **Přihlašovací údaje k databázi** už nejsou v `application.properties`, ale v `application-local.properties`
  (je v `.gitignore`, vzor je `application-local.properties.example`) nebo v proměnných prostředí
  `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
- **Testy:** `PasswordEncoderTest` (7), `CustomUserDetailsServiceTest` (5, přehashování při přihlášení i když se hash nevejde do sloupce),
  `passwordRules.test.js` (5).
- **Známé omezení:** CSRF je vypnuté jen pro `/api/**` (REST API se session cookie přes proxy ze stejné adresy).
  Staré heslo k databázi zůstává v historii Gitu (v dřívějších commitech), proto je rozumné ho změnit.

## 4. Co ještě zbývá před odevzdáním

- README v kořeni repozitáře (spuštění frontendu, režimy API a demo, volitelně backend)
- Technická dokumentace 1 až 2 strany v PDF (z těchto poznámek)
- Commit a push do Gitu
- Před zveřejněním: heslo k databázi z `application.properties` do proměnných prostředí, hashování hesel
