package com.kotkova.reviewed.service;
import com.kotkova.reviewed.model.Mesto;
import com.kotkova.reviewed.repository.MestoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class MestoService {
    private final MestoRepository mestoRepository;

    public MestoService(MestoRepository mestoRepository) {
        this.mestoRepository = mestoRepository;
    }

    public List<Mesto> ziskejVsechnaMesta() {
        // Vytáhne všechna města z databáze a seřadí je podle názvu (A-Z)
        return mestoRepository.findAll(Sort.by("nazev").ascending());
    }

    /** PSČ používaná v adresách podniků podle města (id města -> PSČ od nejčastějšího). */
    public Map<Long, List<String>> ziskejPouzitaPscPodleMest() {
        Map<Long, List<String>> vysledek = new HashMap<>();
        for (Object[] radek : mestoRepository.najdiPouzitaPsc()) {
            Long idMesta = ((Number) radek[0]).longValue();
            vysledek.computeIfAbsent(idMesta, k -> new ArrayList<>()).add((String) radek[1]);
        }
        return vysledek;
    }
}
