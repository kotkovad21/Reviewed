package com.kotkova.reviewed.api;

import com.kotkova.reviewed.api.ApiDtos.*;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.service.UzivatelService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/** Přihlášení, odhlášení a registrace pro React (session cookie, stejné jako klasické přihlášení). */
@RestController
@RequestMapping("/api")
public class AuthApiController {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final AuthenticationManager authenticationManager;
    private final UzivatelService uzivatelService;
    private final ApiMapper mapper;

    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();
    private final SecurityContextLogoutHandler logoutHandler = new SecurityContextLogoutHandler();

    public AuthApiController(AuthenticationManager authenticationManager,
                             UzivatelService uzivatelService,
                             ApiMapper mapper) {
        this.authenticationManager = authenticationManager;
        this.uzivatelService = uzivatelService;
        this.mapper = mapper;
    }

    @PostMapping("/login")
    public ResponseEntity<MeDto> login(@RequestBody LoginRequest body,
                                       HttpServletRequest request,
                                       HttpServletResponse response) {
        if (body == null || body.email() == null || body.heslo() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }

        try {
            Authentication auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(body.email().trim(), body.heslo()));

            // ochrana proti session fixation: po přihlášení nové id session
            if (request.getSession(false) != null) {
                request.changeSessionId();
            }

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(auth);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, request, response);

            Uzivatel uzivatel = uzivatelService.ziskejUzivatelePodleEmailu(auth.getName());
            return ResponseEntity.ok(mapper.toMeDto(uzivatel));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    /** Přihlášený uživatel, nebo 204 (bez těla), když nikdo přihlášený není. */
    @GetMapping("/me")
    public ResponseEntity<MeDto> me(Principal principal) {
        if (principal == null) return ResponseEntity.noContent().build();

        Uzivatel uzivatel = uzivatelService.ziskejUzivatelePodleEmailu(principal.getName());
        if (uzivatel == null) return ResponseEntity.noContent().build();
        return ResponseEntity.ok(mapper.toMeDto(uzivatel));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(Authentication authentication,
                                       HttpServletRequest request,
                                       HttpServletResponse response) {
        logoutHandler.logout(request, response, authentication);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResult> register(@RequestBody RegisterRequest body) {
        Map<String, String> errors = new LinkedHashMap<>();

        String email = body == null || body.email() == null ? "" : body.email().trim();
        String prezdivka = body == null || body.prezdivka() == null ? "" : body.prezdivka().trim();
        String heslo = body == null || body.heslo() == null ? "" : body.heslo();

        // limity odpovídají skutečným délkám sloupců v databázi (viz UzivatelService)
        if (!EMAIL.matcher(email).matches() || email.length() > UzivatelService.MAX_EMAIL) {
            errors.put("email", "Zadejte platný e-mail (nejvýše " + UzivatelService.MAX_EMAIL + " znaků).");
        } else if (uzivatelService.existujeEmail(email)) {
            errors.put("email", "Tento e-mail už je zaregistrovaný.");
        }

        if (prezdivka.length() < UzivatelService.MIN_PREZDIVKA || prezdivka.length() > UzivatelService.MAX_PREZDIVKA) {
            errors.put("prezdivka", "Přezdívka musí mít " + UzivatelService.MIN_PREZDIVKA + " až "
                    + UzivatelService.MAX_PREZDIVKA + " znaků.");
        } else if (uzivatelService.existujePrezdivka(prezdivka)) {
            errors.put("prezdivka", "Tato přezdívka už je zabraná.");
        }

        String chybaHesla = UzivatelService.zkontrolujDelkuHesla(heslo);
        if (chybaHesla != null) {
            errors.put("heslo", chybaHesla);
        }

        if (!errors.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new RegisterResult(false, errors));
        }

        Uzivatel novy = new Uzivatel();
        novy.setEmail(email);
        novy.setPrezdivka(prezdivka);
        novy.setHeslo(heslo); // zahashuje se až ve službě (registrujNovehoUzivatele)
        uzivatelService.registrujNovehoUzivatele(novy);

        return ResponseEntity.status(HttpStatus.CREATED).body(new RegisterResult(true, Map.of()));
    }
}
