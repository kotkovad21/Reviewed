package com.kotkova.reviewed.repository;

import com.kotkova.reviewed.model.UzivatelFotka;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UzivatelFotkaRepository extends JpaRepository<UzivatelFotka, Long> {

    /** Má uživatel profilovou fotku? (bez načítání samotné fotky) */
    @Query("SELECT COUNT(f) FROM UzivatelFotka f WHERE f.idUzivatele = :id AND f.profilovaFotka IS NOT NULL")
    long pocetFotek(@Param("id") Long id);
}
