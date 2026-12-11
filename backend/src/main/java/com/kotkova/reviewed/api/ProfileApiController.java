package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.CustomUserDetails;
import com.kotkova.reviewed.model.Mesto;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.model.UzivatelFotka;
import com.kotkova.reviewed.repository.UzivatelFotkaRepository;
import com.kotkova.reviewed.service.MestoService;
import com.kotkova.reviewed.service.UzivatelService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Úprava vlastního profilu a nastavení účtu pro React (přezdívka, jméno, popis, fotka, e-mail, heslo, město).
 * Všechny endpointy jsou jen pro přihlášené. Chyby formuláře se vrací jako 400 s mapou {pole: text chyby}.
 */
@RestController
@RequestMapping("/api/me")
public class ProfileApiController {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final long MAX_FOTKA_BAJTU = 2 * 1024 * 1024; // 2 MB

    private final UzivatelService uzivatelService;
    private final MestoService mestoService;
    private final UzivatelFotkaRepository uzivatelFotkaRepository;
    private final PasswordEncoder passwordEncoder;
    private final ApiMapper mapper;

    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public ProfileApiController(UzivatelService uzivatelService,
                                MestoService mestoService,
                                UzivatelFotkaRepository uzivatelFotkaRepository,
                                PasswordEncoder passwordEncoder,
                                ApiMapper mapper) {
        this.uzivatelService = uzivatelService;
        this.mestoService = mestoService;
        this.uzivatelFotkaRepository = uzivatelFotkaRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    // ---------- pomocné ----------

    private Uzivatel prihlaseny(Principal principal) {
        Uzivatel u = principal == null ? null : uzivatelService.ziskejUzivatelePodleEmailu(principal.getName());
        if (u == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return u;
    }

    private static String text(String s) {
        return s == null ? "" : s.trim();
    }

    private static ResponseEntity<RegisterResult> chyby(Map<String, String> errors) {
        return ResponseEntity.badRequest().body(new RegisterResult(false, errors));
    }

    private static ResponseEntity<RegisterResult> chyba(String pole, String zprava) {
        return chyby(Map.of(pole, zprava));
    }

    // ---------- profil ----------

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody ProfileRequest body, Principal principal) {
        Uzivatel u = prihlaseny(principal);
        Map<String, String> errors = new LinkedHashMap<>();

        String prezdivka = text(body.prezdivka());
        String krestni = text(body.krestniJmeno());
        String prijmeni = text(body.prijmeni());
        String popis = text(body.popisProfilu());

        // limity odpovídají skutečným délkám sloupců v databázi (viz UzivatelService)
        if (prezdivka.length() < UzivatelService.MIN_PREZDIVKA || prezdivka.length() > UzivatelService.MAX_PREZDIVKA) {
            errors.put("prezdivka", "Přezdívka musí mít " + UzivatelService.MIN_PREZDIVKA + " až "
                    + UzivatelService.MAX_PREZDIVKA + " znaků.");
        } else if (!prezdivka.equals(u.getPrezdivka()) && uzivatelService.existujePrezdivka(prezdivka)) {
            errors.put("prezdivka", "Tato přezdívka už je zabraná.");
        }
        if (krestni.isEmpty() || krestni.length() > UzivatelService.MAX_JMENO) {
            errors.put("krestniJmeno", "Zadejte křestní jméno (nejvýše " + UzivatelService.MAX_JMENO + " znaků).");
        }
        if (prijmeni.isEmpty() || prijmeni.length() > UzivatelService.MAX_JMENO) {
            errors.put("prijmeni", "Zadejte příjmení (nejvýše " + UzivatelService.MAX_JMENO + " znaků).");
        }
        if (popis.length() > UzivatelService.MAX_POPIS) {
            errors.put("popisProfilu", "Popis může mít nejvýše " + UzivatelService.MAX_POPIS + " znaků.");
        }
        if (!errors.isEmpty()) return chyby(errors);

        u.setPrezdivka(prezdivka);
        u.setKrestniJmeno(krestni);
        u.setPrijmeni(prijmeni);
        u.setPopisProfilu(popis.isEmpty() ? null : popis);
        uzivatelService.ulozUzivatele(u);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }

    // ---------- profilová fotka ----------

    @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadPhoto(@RequestParam("fotka") MultipartFile fotka, Principal principal)
            throws IOException {
        Uzivatel u = prihlaseny(principal);

        String typ = fotka.getContentType();
        if (fotka.isEmpty() || typ == null || !typ.startsWith("image/")) {
            return chyba("fotka", "Vyberte obrázek.");
        }
        if (fotka.getSize() > MAX_FOTKA_BAJTU) {
            return chyba("fotka", "Fotka může mít nejvýše 2 MB.");
        }

        UzivatelFotka zaznam = uzivatelFotkaRepository.findById(u.getIdUzivatele()).orElseThrow();
        zaznam.setProfilovaFotka(fotka.getBytes());
        uzivatelFotkaRepository.save(zaznam);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }

    @DeleteMapping("/photo")
    public ResponseEntity<?> removePhoto(Principal principal) {
        Uzivatel u = prihlaseny(principal);

        UzivatelFotka zaznam = uzivatelFotkaRepository.findById(u.getIdUzivatele()).orElseThrow();
        zaznam.setProfilovaFotka(null);
        uzivatelFotkaRepository.save(zaznam);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }

    // ---------- nastavení účtu ----------

    @PutMapping("/email")
    public ResponseEntity<?> changeEmail(@RequestBody EmailRequest body,
                                         Principal principal,
                                         HttpServletRequest request,
                                         HttpServletResponse response) {
        Uzivatel u = prihlaseny(principal);
        Map<String, String> errors = new LinkedHashMap<>();

        String email = text(body.email());
        if (!EMAIL.matcher(email).matches() || email.length() > UzivatelService.MAX_EMAIL) {
            errors.put("email", "Zadejte platný e-mail (nejvýše " + UzivatelService.MAX_EMAIL + " znaků).");
        } else if (!email.equalsIgnoreCase(u.getEmail()) && uzivatelService.existujeEmail(email)) {
            errors.put("email", "Tento e-mail už je zaregistrovaný.");
        }
        if (body.heslo() == null || !passwordEncoder.matches(body.heslo(), u.getHeslo())) {
            errors.put("heslo", "Nesprávné heslo.");
        }
        if (!errors.isEmpty()) return chyby(errors);

        u.setEmail(email);
        uzivatelService.ulozUzivatele(u);

        // Přihlášení v session je vedené pod e-mailem, proto se po změně musí přihlášení obnovit
        CustomUserDetails details = new CustomUserDetails(u);
        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(details, null, details.getAuthorities());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }

    @PutMapping("/password")
    public ResponseEntity<?> changePassword(@RequestBody PasswordRequest body, Principal principal) {
        Uzivatel u = prihlaseny(principal);
        Map<String, String> errors = new LinkedHashMap<>();

        if (body.stareHeslo() == null || !passwordEncoder.matches(body.stareHeslo(), u.getHeslo())) {
            errors.put("stareHeslo", "Nesprávné současné heslo.");
        }
        String nove = body.noveHeslo() == null ? "" : body.noveHeslo();
        String chybaHesla = UzivatelService.zkontrolujDelkuHesla(nove);
        if (chybaHesla != null) {
            errors.put("noveHeslo", chybaHesla);
        }
        if (!errors.isEmpty()) return chyby(errors);

        u.setHeslo(passwordEncoder.encode(nove));
        uzivatelService.ulozUzivatele(u);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }

    /** Lokace = město uživatele. */
    @PutMapping("/city")
    public ResponseEntity<?> changeCity(@RequestBody CityRequest body, Principal principal) {
        Uzivatel u = prihlaseny(principal);

        Mesto mesto = body.idMesta() == null ? null : mestoService.ziskejVsechnaMesta().stream()
                .filter(m -> m.getIdMesta().equals(body.idMesta())).findFirst().orElse(null);
        if (mesto == null) return chyba("idMesta", "Vyberte město.");

        u.setMesto(mesto);
        uzivatelService.ulozUzivatele(u);

        return ResponseEntity.ok(mapper.toMeDto(u));
    }
}
