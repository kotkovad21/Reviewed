package com.kotkova.reviewed.repository;

import com.kotkova.reviewed.model.Mesto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MestoRepository extends JpaRepository<Mesto, Long> {

    /**
     * PSČ použitá v adresách podniků: [idMesta, psc, početAdres], nejčastější první.
     * Tabulka MESTA PSČ neobsahuje, jediný zdroj jsou adresy.
     */
    @Query("SELECT a.mesto.idMesta, TRIM(a.psc), COUNT(a) FROM Adresa a " +
            "WHERE a.mesto IS NOT NULL AND a.psc IS NOT NULL " +
            "GROUP BY a.mesto.idMesta, TRIM(a.psc) " +
            "ORDER BY COUNT(a) DESC, TRIM(a.psc)")
    List<Object[]> najdiPouzitaPsc();
}
