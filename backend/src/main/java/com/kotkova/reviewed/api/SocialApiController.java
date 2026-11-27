package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.Podnik;
import com.kotkova.reviewed.model.UlozenyPodnik;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.service.PodnikService;
import com.kotkova.reviewed.service.PratelstviService;
import com.kotkova.reviewed.service.RecenzeService;
import com.kotkova.reviewed.service.UzivatelService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

/** Uživatelé, přátelé a uložené podniky pro React. Využívá stejné služby jako stránky ve WebControlleru. */
@RestController
@RequestMapping("/api")
public class SocialApiController {

    private final UzivatelService uzivatelService;
    private final PratelstviService pratelstviService;
    private final PodnikService podnikService;
    private final RecenzeService recenzeService;
    private final ApiMapper mapper;

    public SocialApiController(UzivatelService uzivatelService,
                               PratelstviService pratelstviService,
                               PodnikService podnikService,
                               RecenzeService recenzeService,
                               ApiMapper mapper) {
        this.uzivatelService = uzivatelService;
        this.pratelstviService = pratelstviService;
        this.podnikService = podnikService;
        this.recenzeService = recenzeService;
        this.mapper = mapper;
    }

    // ---------- pomocné ----------

    private Uzivatel prihlaseny(Principal principal) {
        return principal == null ? null : uzivatelService.ziskejUzivatelePodleEmailu(principal.getName());
    }

    private Uzivatel vyzadujePrihlaseni(Principal principal) {
        Uzivatel u = prihlaseny(principal);
        if (u == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return u;
    }

    private String stav(Long ja, Long druhy) {
        String vazba = pratelstviService.zjistiStavVazby(ja, druhy);
        if (vazba == null) return "NONE";
        if (vazba.equals("PRIJATO")) return "FRIENDS";

        boolean odeslalJsem = pratelstviService.ziskejOdeslaneZadosti(ja).stream()
                .anyMatch(z -> z.getPrijemce().getIdUzivatele().equals(druhy));
        return odeslalJsem ? "SENT" : "RECEIVED";
    }

    // ---------- uživatelé ----------

    @GetMapping("/users/{id}")
    public ResponseEntity<UserDto> user(@PathVariable Long id) {
        Uzivatel u = uzivatelService.ziskejUzivatelePodleId(id);
        return u == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(mapper.toUserDto(u));
    }

    /**
     * Recenze autora pro jeho veřejný profil. Anonymní recenze se cizím lidem nezobrazí, aby se neprozradil autor.
     * verejne=true ukáže recenze tak, jak je vidí nepřihlášený návštěvník (autor si tak prohlédne svůj veřejný profil).
     */
    @GetMapping("/users/{id}/reviews")
    public List<RecenzeDto> userReviews(@PathVariable Long id,
                                        @RequestParam(defaultValue = "false") boolean verejne,
                                        Principal principal) {
        Uzivatel viewer = verejne ? null : prihlaseny(principal);
        Long viewerId = viewer == null ? null : viewer.getIdUzivatele();

        return recenzeService.ziskejRecenzePodleUzivatele(id, viewer).stream()
                .filter(r -> viewerId != null && viewerId.equals(id)
                        || r.getObsah().getViditelnost().getIdViditelnosti() != 1L)
                .map(r -> mapper.toDto(r, viewerId))
                .toList();
    }

    // ---------- přátelé ----------

    @GetMapping("/friends")
    public FriendsDto friends(Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        Long id = ja.getIdUzivatele();

        return new FriendsDto(
                pratelstviService.ziskejPratele(id).stream().map(mapper::toUserDto).toList(),
                pratelstviService.ziskejZadosti(id).stream().map(z -> mapper.toUserDto(z.getZadatel())).toList(),
                pratelstviService.ziskejOdeslaneZadosti(id).stream().map(z -> mapper.toUserDto(z.getPrijemce())).toList());
    }

    /** Hledání uživatelů podle přezdívky (bez sebe) i se stavem vztahu. */
    @GetMapping("/friends/search")
    public List<UserStatusDto> searchUsers(@RequestParam("q") String q, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        if (q == null || q.trim().isEmpty()) return List.of();

        return uzivatelService.hledejUzivatele(q.trim()).stream()
                .filter(u -> !u.getIdUzivatele().equals(ja.getIdUzivatele()))
                .map(u -> new UserStatusDto(mapper.toUserDto(u), stav(ja.getIdUzivatele(), u.getIdUzivatele())))
                .toList();
    }

    @GetMapping("/friends/status/{id}")
    public StatusDto friendStatus(@PathVariable Long id, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        return new StatusDto(stav(ja.getIdUzivatele(), id));
    }

    /** Pošle žádost o přátelství; když už žádost poslal druhý, rovnou se přijme. */
    @PostMapping("/friends/{id}/request")
    public StatusDto sendRequest(@PathVariable Long id, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        Long mojeId = ja.getIdUzivatele();

        if (mojeId.equals(id) || uzivatelService.ziskejUzivatelePodleId(id) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }

        if (stav(mojeId, id).equals("RECEIVED")) {
            pratelstviService.prijmiZadost(id, mojeId);
        } else {
            pratelstviService.posliZadost(mojeId, id);
        }
        return new StatusDto(stav(mojeId, id));
    }

    @PostMapping("/friends/{id}/accept")
    public StatusDto accept(@PathVariable Long id, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        pratelstviService.prijmiZadost(id, ja.getIdUzivatele());
        return new StatusDto(stav(ja.getIdUzivatele(), id));
    }

    /** Odmítnutí žádosti, zrušení odeslané žádosti i odebrání přítele. */
    @PostMapping("/friends/{id}/remove")
    public StatusDto remove(@PathVariable Long id, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);
        pratelstviService.smazPratelstvi(id, ja.getIdUzivatele());
        return new StatusDto(stav(ja.getIdUzivatele(), id));
    }

    // ---------- uložené podniky ----------

    @GetMapping("/saved")
    public List<PodnikDto> saved(Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);

        return podnikService.ziskejUlozenePodnikyUzivatele(ja.getIdUzivatele()).stream()
                .map(UlozenyPodnik::getPodnik)
                .map(p -> {
                    p.setPrumernyRating(podnikService.ziskejPrumernyRating(p.getIdPodniku()));
                    return mapper.toDto(p, true);
                })
                .toList();
    }

    /** Přepne uložení podniku (uložit / odebrat z uložených) a vrátí nový stav. */
    @PostMapping("/places/{id}/save")
    public SavedDto toggleSave(@PathVariable Long id, Principal principal) {
        Uzivatel ja = vyzadujePrihlaseni(principal);

        Podnik podnik = podnikService.ziskejPodnikPodleId(id);
        if (podnik == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);

        podnikService.ulozPodnikProUzivatele(id, ja.getIdUzivatele());
        return new SavedDto(podnikService.jePodnikUlozen(id, ja.getIdUzivatele()));
    }
}
