package com.kotkova.reviewed.service;
import com.kotkova.reviewed.model.Mesto;
import com.kotkova.reviewed.model.Role;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.MestoRepository;
import com.kotkova.reviewed.repository.RoleRepository;
import com.kotkova.reviewed.repository.UzivatelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UzivatelService {
    /** BCrypt bere nejvýše 72 bajtů hesla (znak s diakritikou má 2 bajty), delší heslo odmítá. */
    public static final int MAX_BAJTU_HESLA = 72;
    public static final int MIN_ZNAKU_HESLA = 6;

    // Skutečné délky sloupců v tabulce UZIVATELE (ve ZNACÍCH; Oracle ukazuje bajty, tedy 4× víc)
    public static final int MAX_PREZDIVKA = 10;
    public static final int MIN_PREZDIVKA = 3;
    public static final int MAX_JMENO = 30; // křestní jméno i příjmení
    public static final int MAX_EMAIL = 20;
    public static final int MAX_POPIS = 40;

    private final UzivatelRepository uzivatelRepository;
    private final RoleRepository roleRepository;
    private final MestoRepository mestoRepository;
    private final PasswordEncoder passwordEncoder;

    public UzivatelService(UzivatelRepository uzivatelRepository,
                           RoleRepository roleRepository,
                           MestoRepository mestoRepository,
                           PasswordEncoder passwordEncoder) {
        this.uzivatelRepository = uzivatelRepository;
        this.roleRepository = roleRepository;
        this.mestoRepository = mestoRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /** Má heslo povolenou délku (alespoň 6 znaků, nejvýše 72 bajtů)? Chybovou hlášku vrací null, když je v pořádku. */
    public static String zkontrolujDelkuHesla(String heslo) {
        if (heslo == null || heslo.length() < MIN_ZNAKU_HESLA) {
            return "Heslo musí mít alespoň " + MIN_ZNAKU_HESLA + " znaků.";
        }
        if (heslo.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > MAX_BAJTU_HESLA) {
            return "Heslo je příliš dlouhé (nejvýše " + MAX_BAJTU_HESLA + " bajtů, znaky s diakritikou zabírají 2).";
        }
        return null;
    }

    public Uzivatel ziskejUzivatelePodleId(Long id) {
        return uzivatelRepository.findById(id).orElse(null);
    }

    public Uzivatel ziskejUzivatelePodleEmailu(String email) {
        return uzivatelRepository.findByEmail(email).orElse(null);
    }

    /** Uloží nového uživatele. Heslo se očekává v čistém textu, do databáze se uloží jen jeho BCrypt hash. */
    public void registrujNovehoUzivatele(Uzivatel u) {
        u.setHeslo(passwordEncoder.encode(u.getHeslo()));
        u.setDatumRegistrace(java.time.LocalDate.now());
        if (u.getKrestniJmeno() == null) u.setKrestniJmeno("Jméno");
        if (u.getPrijmeni() == null) u.setPrijmeni("Příjmení");

        Role defaultniRole = roleRepository.findById(1L)
                .orElseThrow(() -> new RuntimeException("Chyba: Role s ID 1 neexistuje v DB!"));
        Mesto defaultniMesto = mestoRepository.findById(1L)
                .orElseThrow(() -> new RuntimeException("Chyba: Mesto s ID 1 neexistuje v DB!"));

        u.setRole(defaultniRole);
        u.setMesto(defaultniMesto);

        uzivatelRepository.save(u);
    }

    public List<Uzivatel> hledejUzivatele(String query) {
        return uzivatelRepository.findByPrezdivkaContainingIgnoreCase(query);
    }

    /** Uloží změny existujícího uživatele (profil, e-mail, heslo, město). */
    public Uzivatel ulozUzivatele(Uzivatel u) {
        return uzivatelRepository.save(u);
    }

    public boolean existujeEmail(String email) {
        return uzivatelRepository.existsByEmail(email);
    }

    public boolean existujePrezdivka(String prezdivka) {
        return uzivatelRepository.existsByPrezdivka(prezdivka);
    }
}