package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.*;
import com.kotkova.reviewed.service.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.security.Principal;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Přidávání obsahu pro React: nová recenze s fotkami a nový podnik (jen admin).
 * Dělá to samé co POST /insert a POST /admin/addPlace ve WebControlleru.
 */
@RestController
@RequestMapping("/api")
public class ContentApiController {

    private static final int REVIEW_TEXT_MAX = 4000;
    private static final long VISIBILITY_PUBLIC = 2L;

    private final PodnikService podnikService;
    private final RecenzeService recenzeService;
    private final UzivatelService uzivatelService;
    private final TypPodnikuService typPodnikuService;
    private final MestoService mestoService;
    private final FotkaService fotkaService;
    private final ApiMapper mapper;

    public ContentApiController(PodnikService podnikService,
                                RecenzeService recenzeService,
                                UzivatelService uzivatelService,
                                TypPodnikuService typPodnikuService,
                                MestoService mestoService,
                                FotkaService fotkaService,
                                ApiMapper mapper) {
        this.podnikService = podnikService;
        this.recenzeService = recenzeService;
        this.uzivatelService = uzivatelService;
        this.typPodnikuService = typPodnikuService;
        this.mestoService = mestoService;
        this.fotkaService = fotkaService;
        this.mapper = mapper;
    }

    private Uzivatel prihlaseny(Principal principal) {
        return principal == null ? null : uzivatelService.ziskejUzivatelePodleEmailu(principal.getName());
    }

    private static boolean jeAdmin(Uzivatel u) {
        return u != null && u.getRole() != null
                && (u.getRole().getIdRole() == 2 || u.getRole().getIdRole() == 3);
    }

    private static ResponseEntity<Map<String, String>> chyba(String zprava) {
        return ResponseEntity.badRequest().body(Map.of("error", zprava));
    }

    private static boolean jeObrazek(MultipartFile soubor) {
        String typ = soubor.getContentType();
        return typ != null && typ.startsWith("image/");
    }

    /** Všechny podniky (jen id, název a typ) pro výběr ve formuláři recenze. */
    @GetMapping("/places/options")
    public List<PodnikOptionDto> placeOptions() {
        return podnikService.ziskejVsechnyPodniky().stream()
                .map(p -> new PodnikOptionDto(p.getIdPodniku(), p.getNazev(), mapper.toDto(p.getTypPodniku())))
                .toList();
    }

    // ---------- nová recenze ----------

    @PostMapping(value = "/reviews", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createReview(
            @RequestParam Long idPodniku,
            @RequestParam String text,
            @RequestParam(required = false) Integer hodnoceni,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate datumNavstevy,
            @RequestParam(required = false) Double utrata,
            @RequestParam(required = false) Long idViditelnosti,
            @RequestParam(required = false) List<Long> stitky,
            @RequestParam(value = "fotky", required = false) List<MultipartFile> fotky,
            Principal principal) throws IOException {

        Uzivatel autor = prihlaseny(principal);
        if (autor == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        Podnik podnik = podnikService.ziskejPodnikPodleId(idPodniku);
        if (podnik == null) return chyba("Vyberte podnik.");
        if (text.isBlank()) return chyba("Napište text recenze.");
        if (text.length() > REVIEW_TEXT_MAX) return chyba("Text může mít nejvýše " + REVIEW_TEXT_MAX + " znaků.");
        if (hodnoceni != null && (hodnoceni < 0 || hodnoceni > 5)) return chyba("Hodnocení musí být 0 až 5.");
        if (utrata != null && utrata < 0) return chyba("Útrata musí být číslo od 0 výše.");

        long viditelnost = idViditelnosti == null ? VISIBILITY_PUBLIC : idViditelnosti;
        if (viditelnost < 1 || viditelnost > 4) return chyba("Neplatná viditelnost.");

        Recenze recenze = new Recenze();
        recenze.setPodnik(podnik);
        recenze.setHodnoceni(hodnoceni == null ? 0 : hodnoceni);
        recenze.setDatumNavstevy(datumNavstevy);
        recenze.setUtrata(utrata);

        Obsah obsah = recenze.getObsah();
        obsah.setText(text.trim());
        obsah.setUzivatel(autor);
        obsah.setDatumVytvoreni(LocalDate.now());
        obsah.setTypObsahu("RECENZE");

        Viditelnost v = new Viditelnost();
        v.setIdViditelnosti(viditelnost);
        obsah.setViditelnost(v);

        // štítky podle id, bez duplicit (stejně jako ve WebControlleru)
        if (stitky != null) {
            obsah.setStitky(new LinkedHashSet<>(stitky).stream().map(id -> {
                Stitek s = new Stitek();
                s.setIdStitku(id);
                return s;
            }).toList());
        }
        obsah.setRecenze(recenze);

        Recenze ulozena = recenzeService.ulozRecenzi(recenze);

        if (fotky != null) {
            for (MultipartFile soubor : fotky) {
                if (soubor.isEmpty() || !jeObrazek(soubor)) continue;

                Fotka fotka = new Fotka();
                fotka.setData(soubor.getBytes());
                fotka.setIdRecenze(ulozena.getIdObsahu());
                fotka.setNazevSouboru(UUID.randomUUID().toString().substring(0, 20));
                fotkaService.ulozFotku(fotka);
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(ulozena, autor.getIdUzivatele()));
    }

    // ---------- nový podnik (jen admin) ----------

    @PostMapping(value = "/places", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createPlace(
            @RequestParam String nazev,
            @RequestParam Long idTypu,
            @RequestParam(required = false) String telefon,
            @RequestParam(required = false) String urlWebu,
            @RequestParam(required = false) String oteviraciDoba,
            @RequestParam(required = false) String popis,
            @RequestParam String ulice,
            @RequestParam String cisloPopisne,
            @RequestParam Long idMesta,
            @RequestParam String psc,
            @RequestParam(value = "fotka", required = false) MultipartFile fotka,
            Principal principal) throws IOException {

        Uzivatel uzivatel = prihlaseny(principal);
        if (uzivatel == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!jeAdmin(uzivatel)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);

        if (nazev.isBlank() || nazev.length() > 50) return chyba("Název podniku musí mít 1 až 50 znaků.");
        if (ulice.isBlank() || ulice.length() > 100) return chyba("Zadejte ulici (nejvýše 100 znaků).");
        if (cisloPopisne.isBlank() || cisloPopisne.length() > 10) return chyba("Zadejte číslo popisné (nejvýše 10 znaků).");
        if (!psc.trim().matches("\\d{5}")) return chyba("PSČ musí mít 5 číslic.");
        if (telefon != null && telefon.length() > 20) return chyba("Telefon může mít nejvýše 20 znaků.");
        if (urlWebu != null && urlWebu.length() > 255) return chyba("URL webu může mít nejvýše 255 znaků.");
        if (oteviraciDoba != null && oteviraciDoba.length() > 100) return chyba("Otevírací doba může mít nejvýše 100 znaků.");
        if (popis != null && popis.length() > 2000) return chyba("Popis může mít nejvýše 2000 znaků.");

        TypPodniku typ = typPodnikuService.ziskejVsechnyTypy().stream()
                .filter(t -> t.getIdTypuPodniku().equals(idTypu)).findFirst().orElse(null);
        if (typ == null) return chyba("Vyberte typ podniku.");

        Mesto mesto = mestoService.ziskejVsechnaMesta().stream()
                .filter(m -> m.getIdMesta().equals(idMesta)).findFirst().orElse(null);
        if (mesto == null) return chyba("Vyberte město.");

        Adresa adresa = new Adresa();
        adresa.setUlice(ulice.trim());
        adresa.setCisloPopisne(cisloPopisne.trim());
        adresa.setPsc(psc.trim());
        adresa.setMesto(mesto);

        Podnik podnik = new Podnik();
        podnik.setNazev(nazev.trim());
        podnik.setTypPodniku(typ);
        podnik.setTelefon(prazdneNaNull(telefon));
        podnik.setUrlWebu(prazdneNaNull(urlWebu));
        podnik.setOteviraciDoba(prazdneNaNull(oteviraciDoba));
        podnik.setPopis(prazdneNaNull(popis));
        podnik.setAdresa(adresa);

        if (fotka != null && !fotka.isEmpty() && jeObrazek(fotka)) {
            podnik.setProfilovaFotka(fotka.getBytes());
        }

        Podnik ulozeny = podnikService.pridejPodnik(podnik);
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(ulozeny));
    }

    private static String prazdneNaNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
