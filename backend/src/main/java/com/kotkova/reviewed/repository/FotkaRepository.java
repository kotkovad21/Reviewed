package com.kotkova.reviewed.repository;

import com.kotkova.reviewed.model.Fotka;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FotkaRepository extends JpaRepository<Fotka, Long> {
    List<Fotka> findByIdRecenze(Long idRecenze);

    @Query("SELECT f.idFotky FROM Fotka f WHERE f.idRecenze = :idRecenze")
    List<Long> najdiIdFotekPodleRecenze(@Param("idRecenze") Long idRecenze);

    @Query("SELECT f.idFotky FROM Fotka f JOIN Recenze r ON f.idRecenze = r.idObsahu " +
            "WHERE r.podnik.idPodniku = :idPodniku ORDER BY r.idObsahu DESC")
    List<Long> najdiIdFotekPodlePodniku(@Param("idPodniku") Long idPodniku);

    /**
     * Fotky z recenzí podniku, které smí daný uživatel vidět (od nejnovější recenze).
     * Smazané recenze (viditelnost 5) se nikdy nezobrazí. Admin vidí všechny ostatní,
     * ostatní veřejné a anonymní, své vlastní a recenze "jen pro přátele" od svých přátel.
     * Stejná pravidla jako u seznamů recenzí (RecenzeRepository).
     */
    @Query("SELECT f.idFotky FROM Fotka f JOIN Recenze r ON f.idRecenze = r.idObsahu " +
            "WHERE r.podnik.idPodniku = :idPodniku " +
            "AND r.obsah.viditelnost.idViditelnosti <> 5 " +
            "AND (:admin = true " +
            "  OR r.obsah.viditelnost.idViditelnosti IN (1, 2) " +
            "  OR r.obsah.uzivatel.idUzivatele = :mojeId " +
            "  OR (r.obsah.viditelnost.idViditelnosti = 3 AND EXISTS (" +
            "      SELECT pr FROM Pratelstvi pr WHERE pr.stav.idStavu = 2 AND (" +
            "        (pr.zadatel.idUzivatele = :mojeId AND pr.prijemce.idUzivatele = r.obsah.uzivatel.idUzivatele) OR " +
            "        (pr.prijemce.idUzivatele = :mojeId AND pr.zadatel.idUzivatele = r.obsah.uzivatel.idUzivatele))))) " +
            "ORDER BY r.idObsahu DESC, f.idFotky")
    List<Long> najdiViditelneFotkyPodniku(@Param("idPodniku") Long idPodniku,
                                          @Param("mojeId") Long mojeId,
                                          @Param("admin") boolean admin);
}