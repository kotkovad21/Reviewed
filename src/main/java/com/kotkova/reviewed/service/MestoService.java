package com.kotkova.reviewed.service;
import com.kotkova.reviewed.model.Mesto;
import com.kotkova.reviewed.repository.MestoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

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
}
