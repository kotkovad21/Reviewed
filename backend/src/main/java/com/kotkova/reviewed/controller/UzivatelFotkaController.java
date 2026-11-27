package com.kotkova.reviewed.controller;

import com.kotkova.reviewed.model.UzivatelFotka;
import com.kotkova.reviewed.repository.UzivatelFotkaRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.context.request.WebRequest;

import java.util.Arrays;

/** Profilová fotka uživatele jako obrázek (podobně jako /image/fotka/{id}). */
@Controller
public class UzivatelFotkaController {

    private final UzivatelFotkaRepository uzivatelFotkaRepository;

    public UzivatelFotkaController(UzivatelFotkaRepository uzivatelFotkaRepository) {
        this.uzivatelFotkaRepository = uzivatelFotkaRepository;
    }

    @GetMapping("/image/uzivatel/{id}")
    public ResponseEntity<byte[]> profilovaFotka(@PathVariable Long id, WebRequest request) {
        byte[] data = uzivatelFotkaRepository.findById(id)
                .map(UzivatelFotka::getProfilovaFotka)
                .orElse(null);

        if (data == null || data.length == 0) return ResponseEntity.notFound().build();

        // Fotku může uživatel změnit, proto ji prohlížeč před použitím ověří (ETag); nezměněná se nestahuje znovu.
        String etag = "\"" + Integer.toHexString(Arrays.hashCode(data)) + "\"";
        if (request.checkNotModified(etag)) return null;

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.noCache())
                .eTag(etag)
                .body(data);
    }
}
