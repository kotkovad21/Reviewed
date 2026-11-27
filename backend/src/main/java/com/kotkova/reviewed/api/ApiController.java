package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.Podnik;
import com.kotkova.reviewed.model.Recenze;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.service.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;
import java.util.Map;

/**
 * REST API pro React frontend (čtení dat). Používá stejné služby jako stránky ve WebControlleru,
 * takže pravidla viditelnosti recenzí a filtrování zůstávají stejná.
 */
@RestController
@RequestMapping("/api")
public class ApiController {

    private static final int PAGE_SIZE = 12;

    private final PodnikService podnikService;
    private final RecenzeService recenzeService;
    private final UzivatelService uzivatelService;
    private final PratelstviService pratelstviService;
    private final TypPodnikuService typPodnikuService;
    private final StitekService stitekService;
    private final ViditelnostService viditelnostService;
    private final MestoService mestoService;
    private final ApiMapper mapper;

    public ApiController(PodnikService podnikService,
                         RecenzeService recenzeService,
                         UzivatelService uzivatelService,
                         PratelstviService pratelstviService,
                         TypPodnikuService typPodnikuService,
                         StitekService stitekService,
                         ViditelnostService viditelnostService,
                         MestoService mestoService,
                         ApiMapper mapper) {
        this.podnikService = podnikService;
        this.recenzeService = recenzeService;
        this.uzivatelService = uzivatelService;
        this.pratelstviService = pratelstviService;
        this.typPodnikuService = typPodnikuService;
        this.stitekService = stitekService;
        this.viditelnostService = viditelnostService;
        this.mestoService = mestoService;
        this.mapper = mapper;
    }

    // ---------- pomocné ----------

    private Uzivatel prihlaseny(Principal principal) {
        return principal == null ? null : uzivatelService.ziskejUzivatelePodleEmailu(principal.getName());
    }

    private static Long idUzivatele(Uzivatel u) {
        return u == null ? null : u.getIdUzivatele();
    }

    private static boolean jeAdmin(Uzivatel u) {
        return u != null && u.getRole() != null
                && (u.getRole().getIdRole() == 2 || u.getRole().getIdRole() == 3);
    }

    // ---------- stav a číselníky ----------

    /** Frontend se podle tohoto endpointu rozhoduje, jestli je backend dostupný. */    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }

    @GetMapping("/lookups")
    public LookupsDto lookups() {
        Map<Long, List<String>> pscPodleMest = mestoService.ziskejPouzitaPscPodleMest();

        return new LookupsDto(
                typPodnikuService.ziskejVsechnyTypy().stream().map(mapper::toDto).toList(),
                stitekService.ziskejVsechnyStitky().stream().map(mapper::toDto).toList(),
                viditelnostService.ziskejVsechnyViditelnosti().stream()
                        .filter(v -> v.getIdViditelnosti() != 5L) // 5 = smazaná recenze
                        .map(mapper::toDto).toList(),
                mestoService.ziskejVsechnaMesta().stream()
                        .map(m -> new MestoLookupDto(m.getIdMesta(), m.getNazev(),
                                pscPodleMest.getOrDefault(m.getIdMesta(), List.of())))
                        .toList());
    }

    // ---------- úvodní stránka ----------

    @GetMapping("/home")
    public HomeDto home(Principal principal) {
        Uzivatel viewer = prihlaseny(principal);

        // "Doporučujeme": 3 nejlépe hodnocené podniky, které mají dost recenzí
        List<PodnikDto> podniky = podnikService.ziskejDoporucenePodniky(3, viewer)
                .stream().map(mapper::toDto).toList();

        Page<Recenze> stranka = recenzeService.ziskejStrankuRecenzi(PageRequest.of(0, 6), viewer);
        List<RecenzeDto> recenze = stranka.getContent()
                .stream().map(r -> mapper.toDto(r, idUzivatele(viewer))).toList();

        return new HomeDto(podniky, recenze);
    }

    // ---------- podniky ----------

    @GetMapping("/places")
    public PageDto<PodnikDto> places(@RequestParam(defaultValue = "popular") String order,
                                     @RequestParam(defaultValue = "all") String business,
                                     @RequestParam(required = false) List<String> tags,
                                     @RequestParam(defaultValue = "0") int page,
                                     Principal principal) {
        Pageable pageable = PageRequest.of(page, PAGE_SIZE);
        // náhledy podniků jen z fotek, které smí přihlášený vidět (admin všechny nesmazané)
        Page<Podnik> stranka = podnikService.ziskejFiltrovanePodniky(
                pageable, business, tags, order, prihlaseny(principal));

        return new PageDto<>(stranka.getContent().stream().map(mapper::toDto).toList(), stranka.hasNext());
    }

    @GetMapping("/places/{id}")
    public ResponseEntity<PodnikDto> place(@PathVariable Long id, Principal principal) {
        Podnik podnik = podnikService.ziskejPodnikPodleId(id);
        if (podnik == null) return ResponseEntity.notFound().build();

        Uzivatel viewer = prihlaseny(principal);
        podnikService.nastavTitulniFotku(podnik, viewer);
        podnik.setPrumernyRating(podnikService.ziskejPrumernyRating(id));

        boolean ulozeno = podnikService.jePodnikUlozen(id, idUzivatele(viewer));
        return ResponseEntity.ok(mapper.toDto(podnik, ulozeno));
    }

    @GetMapping("/places/{id}/reviews")
    public List<RecenzeDto> placeReviews(@PathVariable Long id, Principal principal) {
        Uzivatel viewer = prihlaseny(principal);
        return recenzeService.ziskejViditelneRecenzeProPodnik(id, viewer)
                .stream().map(r -> mapper.toDto(r, idUzivatele(viewer))).toList();
    }

    // ---------- recenze ----------

    /** Poznámka: řazení (order) původní stránka /reviews také nepoužívá, recenze jdou od nejnovější. */
    @GetMapping("/reviews")
    public PageDto<RecenzeDto> reviews(@RequestParam(defaultValue = "all") String business,
                                       @RequestParam(required = false) List<String> tags,
                                       @RequestParam(defaultValue = "0") int page,
                                       Principal principal) {
        Uzivatel viewer = prihlaseny(principal);
        Page<Recenze> stranka = recenzeService.ziskejGlobalniFiltrovaneRecenze(
                PageRequest.of(page, PAGE_SIZE), viewer, business, tags);

        return new PageDto<>(
                stranka.getContent().stream().map(r -> mapper.toDto(r, idUzivatele(viewer))).toList(),
                stranka.hasNext());
    }

    /** Smazání vlastní recenze (označí se jako smazaná, stejně jako ve WebControlleru). */
    @DeleteMapping("/reviews/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id, Principal principal) {
        Uzivatel viewer = prihlaseny(principal);
        if (viewer == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        Recenze recenze = recenzeService.ziskejRecenziPodleId(id);
        if (recenze == null) return ResponseEntity.notFound().build();
        if (!viewer.getIdUzivatele().equals(recenze.getAutorId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        recenzeService.oznacJakoSmazanou(id);
        return ResponseEntity.noContent().build();
    }

    public record VisibilityRequest(Long idViditelnosti) {}

    /** Změna viditelnosti vlastní recenze (1 anonymní, 2 veřejná, 3 přátelé, 4 jen já). */
    @PutMapping("/reviews/{id}/visibility")
    public ResponseEntity<Void> changeVisibility(@PathVariable Long id,
                                                 @RequestBody VisibilityRequest body,
                                                 Principal principal) {
        Uzivatel viewer = prihlaseny(principal);
        if (viewer == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        if (body == null || body.idViditelnosti() == null || body.idViditelnosti() < 1 || body.idViditelnosti() > 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }

        Recenze recenze = recenzeService.ziskejRecenziPodleId(id);
        if (recenze == null) return ResponseEntity.notFound().build();
        if (!viewer.getIdUzivatele().equals(recenze.getAutorId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        recenzeService.zmenViditelnost(id, body.idViditelnosti());
        return ResponseEntity.noContent().build();
    }

    /** Moje recenze (stránka "Moje recenze"), jen pro přihlášené. */
    @GetMapping("/reviews/mine")
    public PageDto<RecenzeDto> myReviews(@RequestParam(defaultValue = "all") String business,
                                         @RequestParam(required = false) List<String> tags,
                                         @RequestParam(defaultValue = "0") int page,
                                         Principal principal) {
        Uzivatel viewer = prihlaseny(principal);
        if (viewer == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        Page<Recenze> stranka = recenzeService.ziskejFiltrovaneMojeRecenze(
                PageRequest.of(page, PAGE_SIZE), viewer.getIdUzivatele(), business, tags);

        return new PageDto<>(
                stranka.getContent().stream().map(r -> mapper.toDto(r, viewer.getIdUzivatele())).toList(),
                stranka.hasNext());
    }

    @GetMapping("/reviews/{id}")
    public ResponseEntity<RecenzeDto> review(@PathVariable Long id, Principal principal) {
        Recenze recenze = recenzeService.ziskejRecenziPodleId(id);
        if (recenze == null) return ResponseEntity.notFound().build();

        Uzivatel viewer = prihlaseny(principal);
        Long viewerId = idUzivatele(viewer);
        long viditelnost = recenze.getObsah().getViditelnost().getIdViditelnosti();

        boolean smazana = viditelnost == 5L;
        boolean verejna = viditelnost == 1L || viditelnost == 2L;
        boolean autor = viewerId != null && viewerId.equals(recenze.getAutorId());
        boolean pritel = viditelnost == 3L && viewerId != null
                && pratelstviService.ziskejPratele(viewerId).stream()
                        .anyMatch(p -> p.getIdUzivatele().equals(recenze.getAutorId()));

        if (smazana || !(verejna || autor || pritel || jeAdmin(viewer))) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(mapper.toDto(recenze, viewerId));
    }
}
