package com.kotkova.reviewed.service;


import com.kotkova.reviewed.model.Podnik;
import com.kotkova.reviewed.model.Recenze;
import com.kotkova.reviewed.model.UlozenyPodnik;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.RecenzeRepository;
import com.kotkova.reviewed.repository.PodnikRepository;
import com.kotkova.reviewed.repository.FotkaRepository;
import com.kotkova.reviewed.repository.UlozenyPodnikRepository;
import com.kotkova.reviewed.repository.StitekRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class PodnikService {

    private final PodnikRepository podnikRepository;
    private final RecenzeRepository recenzeRepository;
    private final FotkaRepository fotkaRepository;
    private final UlozenyPodnikRepository ulozenyPodnikRepository;
    private final UzivatelService uzivatelService;
    private final StitekRepository stitekRepository;


    public PodnikService(PodnikRepository podnikRepository,
                         RecenzeRepository recenzeRepository,
                         FotkaRepository fotkaRepository,
                         UlozenyPodnikRepository ulozenyPodnikRepository,
                         UzivatelService uzivatelService,
                         StitekRepository stitekRepository) {
        this.podnikRepository = podnikRepository;
        this.recenzeRepository = recenzeRepository;
        this.fotkaRepository = fotkaRepository;
        this.ulozenyPodnikRepository = ulozenyPodnikRepository;
        this.uzivatelService = uzivatelService;
        this.stitekRepository = stitekRepository;
    }



    public List<Podnik> ziskejVsechnyPodniky() {
        return podnikRepository.findAll();
    }

    public List<Podnik> ziskejNejnovejsiPodniky() {
        List<Podnik> podniky = podnikRepository.findTop3ByOrderByIdPodnikuDesc();

        for (Podnik p : podniky) {
            p.setPrumernyRating(ziskejPrumernyRating(p.getIdPodniku()));

            List<Recenze> recenzePodniku = recenzeRepository.findByPodnikIdPodniku(p.getIdPodniku());
            for (Recenze r : recenzePodniku) {
                List<Long> fotkaIds = fotkaRepository.najdiIdFotekPodleRecenze(r.getIdObsahu());
                if (!fotkaIds.isEmpty()) {
                    p.setIdTitulniFotky(fotkaIds.get(0));
                    break;
                }
            }
        }
        return podniky;
    }
    /** Kolik nesmazaných recenzí musí podnik mít, aby se mohl objevit mezi doporučenými. */
    public static final int MIN_RECENZI_PRO_DOPORUCENI = 2;

    /**
     * Sekce "Doporučujeme": podniky s nejlepším hodnocením, ale jen ty s dostatkem recenzí
     * (aby nevyhrál podnik s jedinou pětihvězdičkovou recenzí). Kdyby jich bylo méně než požadovaný počet,
     * doplní se nejlépe hodnocenými ze zbytku.
     */
    public List<Podnik> ziskejDoporucenePodniky(int pocet, Uzivatel viewer) {
        List<Podnik> vysledek = new ArrayList<>(
                podnikRepository.najdiDoporucenePodniky(MIN_RECENZI_PRO_DOPORUCENI, PageRequest.of(0, pocet)));

        if (vysledek.size() < pocet) {
            List<Long> uzVybrane = vysledek.stream().map(Podnik::getIdPodniku).toList();
            Page<Podnik> nejlepsi = podnikRepository.najdiPodnikyPodleRatingu(null, null, null, PageRequest.of(0, pocet * 3));
            for (Podnik p : nejlepsi.getContent()) {
                if (vysledek.size() >= pocet) break;
                if (!uzVybrane.contains(p.getIdPodniku())) vysledek.add(p);
            }
        }

        for (Podnik p : vysledek) {
            this.nastavTitulniFotku(p, viewer);
            p.setPrumernyRating(ziskejPrumernyRating(p.getIdPodniku()));
        }
        return vysledek;
    }

    public Podnik ziskejPodnikPodleId(Long id) {
        Podnik p = podnikRepository.findById(id).orElse(null);
        if (p != null) {
            p.setStitky(stitekRepository.najdiStitkyProPodnik(p.getIdPodniku()));
        }
        return p;
    }

    /**
     * Průměrné hodnocení podniku. Počítají se všechny recenze kromě smazaných (i soukromé a "jen pro přátele"),
     * stejně jako v pohledu VW_PODNIKY_STATS, podle kterého se řadí seznam podniků.
     */
    public Double ziskejPrumernyRating(Long idPodniku) {
        Double prumer = recenzeRepository.prumerneHodnoceniPodniku(idPodniku);
        return prumer == null ? 0.0 : prumer;
    }

    /** Náhled podniku pro nepřihlášeného (jen fotky z veřejných recenzí). */
    public void nastavTitulniFotku(Podnik p) {
        nastavTitulniFotku(p, null);
    }

    /**
     * Náhled podniku: profilová fotka, jinak první fotka z recenze, kterou smí tento uživatel vidět.
     * Fotky ze smazaných, soukromých nebo cizích přátelských recenzí se nepoužijí.
     */
    public void nastavTitulniFotku(Podnik p, Uzivatel viewer) {
        if (p == null) return;

        // Pokud má podnik vlastní profilovou fotku z formuláře,
        // necháme idTitulniFotky null, aby Thymeleaf věděl, že má načíst tu profilovou.
        if (p.getProfilovaFotka() != null) {
            p.setIdTitulniFotky(null);
            return; // Dál už fotky z recenzí nehledáme
        }

        // Pokud profilovou nemá, pokusíme se najít alespoň nějakou viditelnou fotku z recenzí
        Long mojeId = viewer == null ? -1L : viewer.getIdUzivatele();
        List<Long> fotkaIds = fotkaRepository.najdiViditelneFotkyPodniku(p.getIdPodniku(), mojeId, jeAdmin(viewer));

        p.setIdTitulniFotky(fotkaIds.isEmpty() ? null : fotkaIds.get(0));
    }

    private static boolean jeAdmin(Uzivatel u) {
        return u != null && u.getRole() != null
                && (u.getRole().getIdRole() == 2 || u.getRole().getIdRole() == 3);
    }

    public void ulozPodnikProUzivatele(Long idPodniku, Long idUzivatele) {
        var existujici = ulozenyPodnikRepository.findByUzivatel_IdUzivateleAndPodnik_IdPodniku(idUzivatele, idPodniku);

        if (existujici.isPresent()) {
            ulozenyPodnikRepository.delete(existujici.get());
        } else {
            UlozenyPodnik novy = new UlozenyPodnik();
            Uzivatel u = uzivatelService.ziskejUzivatelePodleId(idUzivatele);
            Podnik p = this.ziskejPodnikPodleId(idPodniku);

            if (u != null && p != null) {
                novy.setUzivatel(u);
                novy.setPodnik(p);
                novy.setDatumVytvoreni(LocalDate.now());
                ulozenyPodnikRepository.save(novy);
            }
        }
    }

    public List<UlozenyPodnik> ziskejUlozenePodnikyUzivatele(Long idUzivatele) {
        List<UlozenyPodnik> seznam = ulozenyPodnikRepository.findByUzivatel_IdUzivateleOrderByDatumVytvoreniDesc(idUzivatele);
        Uzivatel viewer = uzivatelService.ziskejUzivatelePodleId(idUzivatele);

        for (UlozenyPodnik up : seznam) {
            this.nastavTitulniFotku(up.getPodnik(), viewer);
        }

        return seznam;
    }

    public Page<Podnik> ziskejFiltrovanePodniky(Pageable pageable, String business, List<String> tags, String order) {
        return ziskejFiltrovanePodniky(pageable, business, tags, order, null);
    }

    /** Stejné jako výše, ale náhledy podniků respektují, co smí vidět přihlášený uživatel (viewer). */
    public Page<Podnik> ziskejFiltrovanePodniky(Pageable pageable, String business, List<String> tags,
                                                String order, Uzivatel viewer) {
        Long typId = (business == null || business.equals("all")) ? null : Long.parseLong(business);
        Long tagCount = (tags == null || tags.isEmpty()) ? null : (long) tags.size();

        Page<Podnik> stranka = switch (order != null ? order : "") {
            case "rating" -> podnikRepository.najdiPodnikyPodleRatingu(typId, tags, tagCount, pageable);
            case "abc" -> podnikRepository.najdiPodnikyAbecedne(typId, tags, tagCount, pageable);
            case "popular" -> podnikRepository.najdiPodnikyPodlePopularity(typId, tags, tagCount, pageable);
            default -> podnikRepository.najdiFiltrovanePodniky(typId, tags, tagCount, pageable);
        };

        for (Podnik p : stranka.getContent()) {
            this.nastavTitulniFotku(p, viewer);
            p.setPrumernyRating(ziskejPrumernyRating(p.getIdPodniku()));

        }
        return stranka;
    }

    public boolean jePodnikUlozen(Long idPodniku, Long idUzivatele) {
        if (idUzivatele == null) return false;

        return ulozenyPodnikRepository
                .findByUzivatel_IdUzivateleAndPodnik_IdPodniku(idUzivatele, idPodniku)
                .isPresent();
    }
    public Podnik pridejPodnik(Podnik podnik) {
        return podnikRepository.save(podnik);
    }
}