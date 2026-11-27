package com.kotkova.reviewed.model;

import jakarta.persistence.*;

/**
 * Profilová fotka uživatele. Je to druhé, úzké mapování stejné tabulky UZIVATELE (jen id a fotka),
 * aby se fotka (BLOB) nenačítala s každým uživatelem, třeba jako autor recenze.
 */
@Entity
@Table(name = "UZIVATELE")
public class UzivatelFotka {

    @Id
    @Column(name = "ID_UZIVATELE")
    private Long idUzivatele;

    @Lob
    @Column(name = "PROFILOVA_FOTKA")
    private byte[] profilovaFotka;

    public Long getIdUzivatele() { return idUzivatele; }
    public void setIdUzivatele(Long idUzivatele) { this.idUzivatele = idUzivatele; }

    public byte[] getProfilovaFotka() { return profilovaFotka; }
    public void setProfilovaFotka(byte[] profilovaFotka) { this.profilovaFotka = profilovaFotka; }
}
