package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.*;
import com.kotkova.reviewed.repository.FotkaRepository;
import com.kotkova.reviewed.repository.UzivatelFotkaRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;

/** Převod entit na objekty pro API (bez fotek jako bajtů, jen s jejich id). */
@Component
public class ApiMapper {

    private final FotkaRepository fotkaRepository;
    private final UzivatelFotkaRepository uzivatelFotkaRepository;

    public ApiMapper(FotkaRepository fotkaRepository, UzivatelFotkaRepository uzivatelFotkaRepository) {
        this.fotkaRepository = fotkaRepository;
        this.uzivatelFotkaRepository = uzivatelFotkaRepository;
    }

    public TypDto toDto(TypPodniku t) {
        return t == null ? null : new TypDto(t.getIdTypuPodniku(), t.getNazev());
    }

    public StitekDto toDto(Stitek s) {
        return new StitekDto(s.getIdStitku(), s.getNazev());
    }

    public ViditelnostDto toDto(Viditelnost v) {
        return v == null ? null : new ViditelnostDto(v.getIdViditelnosti(), v.getNazev(), v.getIkona());
    }

    public MestoDto toDto(Mesto m) {
        return m == null ? null : new MestoDto(m.getIdMesta(), m.getNazev());
    }

    private AdresaDto toDto(Adresa a) {
        if (a == null) return null;
        return new AdresaDto(a.getUlice(), a.getCisloPopisne(), toDto(a.getMesto()), a.getPsc());
    }

    public PodnikDto toDto(Podnik p) {
        return toDto(p, false);
    }

    private boolean maFotku(Uzivatel u) {
        return uzivatelFotkaRepository.pocetFotek(u.getIdUzivatele()) > 0;
    }

    public UserDto toUserDto(Uzivatel u) {
        return new UserDto(u.getIdUzivatele(), u.getPrezdivka(), u.getPopisProfilu(), maFotku(u));
    }

    public MeDto toMeDto(Uzivatel u) {
        return new MeDto(
                u.getIdUzivatele(), u.getPrezdivka(), u.getEmail(), u.getKrestniJmeno(), u.getPrijmeni(),
                u.getPopisProfilu(), toDto(u.getMesto()), u.getDatumRegistrace(),
                u.getRole() == null ? null : u.getRole().getIdRole(), maFotku(u));
    }

    public PodnikDto toDto(Podnik p, boolean ulozeno) {
        List<StitekDto> stitky = p.getStitky() == null
                ? List.of()
                : p.getStitky().stream().filter(Objects::nonNull).map(this::toDto).toList();

        return new PodnikDto(
                p.getIdPodniku(),
                p.getNazev(),
                p.getPopis(),
                toDto(p.getTypPodniku()),
                p.getTelefon(),
                p.getUrlWebu(),
                p.getOteviraciDoba(),
                toDto(p.getAdresa()),
                stitky,
                p.getProfilovaFotka() != null,
                p.getIdTitulniFotky(),
                p.getPrumernyRating() == null ? 0.0 : p.getPrumernyRating(),
                ulozeno);
    }

    /** viewerId je přihlášený uživatel (nebo null); podle něj se řeší anonymní recenze. */
    public RecenzeDto toDto(Recenze r, Long viewerId) {
        Obsah obsah = r.getObsah();
        Long idViditelnosti = obsah.getViditelnost() == null ? null : obsah.getViditelnost().getIdViditelnosti();

        boolean cizaAnonymni = Long.valueOf(1L).equals(idViditelnosti)
                && (viewerId == null || !viewerId.equals(r.getAutorId()));

        List<FotkaDto> fotky = fotkaRepository.najdiIdFotekPodleRecenze(r.getIdObsahu())
                .stream().map(FotkaDto::new).toList();

        Podnik podnik = r.getPodnik();
        RecenzePodnikDto podnikDto = podnik == null ? null
                : new RecenzePodnikDto(podnik.getIdPodniku(), podnik.getNazev(), toDto(podnik.getTypPodniku()));

        return new RecenzeDto(
                r.getIdObsahu(),
                podnik == null ? null : podnik.getIdPodniku(),
                podnikDto,
                cizaAnonymni ? null : r.getAutorId(),
                r.getJmenoProDivaka(viewerId),
                r.getHodnoceni(),
                obsah.getText(),
                r.getUtrata(),
                obsah.getDatumVytvoreni(),
                r.getDatumNavstevy(),
                idViditelnosti,
                toDto(obsah.getViditelnost()),
                // seznam štítků může kvůli @OrderColumn obsahovat null (šablona to ošetřovala přes th:if)
                obsah.getStitky() == null ? List.of()
                        : obsah.getStitky().stream().filter(Objects::nonNull).map(this::toDto).toList(),
                fotky,
                fotky.isEmpty() ? null : fotky.get(0).idFotky());
    }
}
