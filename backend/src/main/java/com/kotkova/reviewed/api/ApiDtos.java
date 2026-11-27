package com.kotkova.reviewed.api;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Objekty, které REST API posílá do Reactu. Tvar odpovídá datům, se kterými pracuje frontend
 * (frontend/src/data/mockData.js), takže stránky nepoznají, jestli data přišla z databáze, nebo z ukázkových dat.
 */
public final class ApiDtos {

    private ApiDtos() {}

    public record TypDto(Long idTypuPodniku, String nazev) {}

    public record StitekDto(Long idStitku, String nazev) {}

    public record ViditelnostDto(Long idViditelnosti, String nazev, String ikona) {}

    public record MestoDto(Long idMesta, String nazev) {}

    /** Město v číselníku; psc jsou PSČ, která se už v databázi u tohoto města používají (nejčastější první). */
    public record MestoLookupDto(Long idMesta, String nazev, List<String> psc) {}

    public record AdresaDto(String ulice, String cisloPopisne, MestoDto mesto, String psc) {}

    public record PodnikDto(
            Long idPodniku,
            String nazev,
            String popis,
            TypDto typPodniku,
            String telefon,
            String urlWebu,
            String oteviraciDoba,
            AdresaDto adresa,
            List<StitekDto> stitky,
            boolean profilovaFotka,
            Long idTitulniFotky,
            double prumer,
            boolean ulozeno) {}

    public record FotkaDto(Long idFotky) {}

    public record RecenzePodnikDto(Long idPodniku, String nazev, TypDto typPodniku) {}

    public record RecenzeDto(
            Long idObsahu,
            Long idPodniku,
            RecenzePodnikDto podnik,
            Long idAutora,
            String autor,
            Integer hodnoceni,
            String text,
            Double utrata,
            LocalDate datumVytvoreni,
            LocalDate datumNavstevy,
            Long idViditelnosti,
            ViditelnostDto viditelnost,
            List<StitekDto> stitky,
            List<FotkaDto> fotky,
            Long idTitulniFotky) {}

    /** Jedna stránka výsledků pro tlačítko "Načíst další". */
    public record PageDto<T>(List<T> items, boolean hasMore) {}

    public record LookupsDto(
            List<TypDto> typyPodniku,
            List<StitekDto> stitky,
            List<ViditelnostDto> viditelnosti,
            List<MestoLookupDto> mesta) {}

    /** Stručný podnik pro výběr ve formuláři "Přidat recenzi". */
    public record PodnikOptionDto(Long idPodniku, String nazev, TypDto typPodniku) {}

    public record HomeDto(List<PodnikDto> podniky, List<RecenzeDto> recenze) {}

    // ---------- uživatelé, přihlášení, přátelé ----------

    /** Veřejné údaje o uživateli (bez e-mailu). maFotku: fotka je na /image/uzivatel/{id}. */
    public record UserDto(Long idUzivatele, String prezdivka, String popisProfilu, boolean maFotku) {}

    /** Údaje o přihlášeném uživateli (profil). */
    public record MeDto(
            Long idUzivatele,
            String prezdivka,
            String email,
            String krestniJmeno,
            String prijmeni,
            String popisProfilu,
            MestoDto mesto,
            LocalDate datumRegistrace,
            Long idRole,
            boolean maFotku) {}

    public record LoginRequest(String email, String heslo) {}

    // ---------- úprava profilu ----------

    public record ProfileRequest(String prezdivka, String popisProfilu, String krestniJmeno, String prijmeni) {}

    /** Změna e-mailu vyžaduje aktuální heslo. */
    public record EmailRequest(String email, String heslo) {}

    public record PasswordRequest(String stareHeslo, String noveHeslo) {}

    public record CityRequest(Long idMesta) {}

    public record RegisterRequest(String email, String prezdivka, String heslo) {}

    /** errors: klíč je pole formuláře (email, prezdivka, heslo), hodnota text chyby. */
    public record RegisterResult(boolean ok, Map<String, String> errors) {}

    public record FriendsDto(List<UserDto> pratele, List<UserDto> zadosti, List<UserDto> odeslane) {}

    /** stav: NONE | FRIENDS | SENT (žádost odeslal přihlášený) | RECEIVED (žádost poslal druhý). */
    public record UserStatusDto(UserDto uzivatel, String stav) {}

    public record StatusDto(String stav) {}

    public record SavedDto(boolean saved) {}
}
