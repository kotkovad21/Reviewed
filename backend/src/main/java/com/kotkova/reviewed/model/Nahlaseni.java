package com.kotkova.reviewed.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "NAHLASENI")
public class Nahlaseni {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_nahlaseni")
    private Long idNahlaseni;

    // Kdo to nahlásil (povinné)
    @ManyToOne
    @JoinColumn(name = "id_nahlasovatele", nullable = false)
    private Uzivatel nahlasovatel;

    // Co nahlásil (vyplní se vždy jen jedno z těchto tří)
    @ManyToOne
    @JoinColumn(name = "id_nahlaseneho_uzivatele")
    private Uzivatel nahlasenyUzivatel;

    @ManyToOne
    @JoinColumn(name = "id_nahlaseneho_podniku")
    private Podnik nahlasenyPodnik;

    @ManyToOne
    @JoinColumn(name = "id_nahlaseneho_obsahu")
    private Obsah nahlasenyObsah;

    @Lob
    @Column(name = "duvod", nullable = false)
    private String duvod;

    @Column(name = "datum_nahlaseni", nullable = false)
    private LocalDate datumNahlaseni;

    @Column(name = "stav", length = 20)
    private String stav = "NOVE";

    // ... Zde si vygeneruj Gettery a Settery (nebo použij @Data z Lomboku)

    public Long getIdNahlaseni() {
        return idNahlaseni;
    }

    public void setIdNahlaseni(Long idNahlaseni) {
        this.idNahlaseni = idNahlaseni;
    }

    public Uzivatel getNahlasovatel() {
        return nahlasovatel;
    }

    public void setNahlasovatel(Uzivatel nahlasovatel) {
        this.nahlasovatel = nahlasovatel;
    }

    public Uzivatel getNahlasenyUzivatel() {
        return nahlasenyUzivatel;
    }

    public void setNahlasenyUzivatel(Uzivatel nahlasenyUzivatel) {
        this.nahlasenyUzivatel = nahlasenyUzivatel;
    }

    public Podnik getNahlasenyPodnik() {
        return nahlasenyPodnik;
    }

    public void setNahlasenyPodnik(Podnik nahlasenyPodnik) {
        this.nahlasenyPodnik = nahlasenyPodnik;
    }

    public Obsah getNahlasenyObsah() {
        return nahlasenyObsah;
    }

    public void setNahlasenyObsah(Obsah nahlasenyObsah) {
        this.nahlasenyObsah = nahlasenyObsah;
    }

    public String getDuvod() {
        return duvod;
    }

    public void setDuvod(String duvod) {
        this.duvod = duvod;
    }

    public LocalDate getDatumNahlaseni() {
        return datumNahlaseni;
    }

    public void setDatumNahlaseni(LocalDate datumNahlaseni) {
        this.datumNahlaseni = datumNahlaseni;
    }

    public String getStav() {
        return stav;
    }

    public void setStav(String stav) {
        this.stav = stav;
    }
}
