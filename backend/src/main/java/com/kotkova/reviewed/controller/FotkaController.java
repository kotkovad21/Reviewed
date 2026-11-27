package com.kotkova.reviewed.controller;

import com.kotkova.reviewed.model.Fotka;
import com.kotkova.reviewed.repository.FotkaRepository;
import com.kotkova.reviewed.service.ImageResizer;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.concurrent.TimeUnit;

@Controller
public class FotkaController {

    private final FotkaRepository fotkaRepository;
    private final ImageResizer imageResizer;

    public FotkaController(FotkaRepository fotkaRepository, ImageResizer imageResizer) {
        this.fotkaRepository = fotkaRepository;
        this.imageResizer = imageResizer;
    }

    // Tento endpoint vrací obrázek místo HTML stránky.
    // /image/fotka/{id}?w=480 vrátí fotku zmenšenou na šířku 480 px (pro karty a náhledy), bez w originál.
    @GetMapping("/image/fotka/{id}")
    public ResponseEntity<byte[]> ziskajObrazok(@PathVariable Long id,
                                                @RequestParam(value = "w", required = false) Integer w) {
        Integer sirka = imageResizer.normalizujSirku(w);

        // Použijeme findById, abychom zbytečně nenačítali nic jiného
        return fotkaRepository.findById(id)
                .map(fotka -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG) // Pokud máš i PNG, Spring to většinou přechroustá
                        // PŘIDÁNO: Kešování na 1 den (86400 sekund)
                        .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS))
                        .body(sirka == null
                                ? fotka.getData()
                                : imageResizer.zmensi("fotka-" + id, fotka.getData(), sirka)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
