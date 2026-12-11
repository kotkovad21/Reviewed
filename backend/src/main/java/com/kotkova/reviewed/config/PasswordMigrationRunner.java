package com.kotkova.reviewed.config;

import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.UzivatelRepository;
import com.kotkova.reviewed.service.UzivatelService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Jednorázová migrace: přehashuje všechna hesla uložená v čistém textu na BCrypt.
 *
 * Zapíná se jen vlastností app.migrate-passwords, běžný provoz aplikace s ní nemá nic společného:
 *   dry  = nic nezmění, jen vypíše, kolik hesel by se změnilo
 *   run  = nejdřív uloží zálohu (soubor hesla-zaloha-*.csv s původními hesly), pak hesla přehashuje
 *
 * Migrace není nutná, aby aplikace fungovala: stará hesla se přehashují i sama při prvním přihlášení.
 * Tohle slouží k tomu, aby v databázi nezůstala žádná hesla v čistém textu ani u neaktivních uživatelů.
 */
@Component
@ConditionalOnProperty(name = "app.migrate-passwords")
public class PasswordMigrationRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PasswordMigrationRunner.class);
    private static final String BCRYPT_PREFIX = "{bcrypt}";

    private final UzivatelRepository uzivatelRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;
    private final JdbcTemplate jdbcTemplate;

    public PasswordMigrationRunner(UzivatelRepository uzivatelRepository,
                                   PasswordEncoder passwordEncoder,
                                   Environment environment,
                                   JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.uzivatelRepository = uzivatelRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) throws IOException {
        String rezim = environment.getProperty("app.migrate-passwords", "");
        if (!rezim.equals("dry") && !rezim.equals("run")) {
            log.warn("Migrace hesel: neznámá hodnota '{}', použijte 'dry' (jen výpis) nebo 'run' (provést).", rezim);
            return;
        }

        List<Uzivatel> vsichni = uzivatelRepository.findAll();
        List<Uzivatel> kMigraci = new ArrayList<>();
        List<Uzivatel> nelzeMigrovat = new ArrayList<>();

        for (Uzivatel u : vsichni) {
            if (u.getHeslo() != null && u.getHeslo().startsWith(BCRYPT_PREFIX)) continue; // už je zahashované
            if (u.getHeslo() == null
                    || u.getHeslo().getBytes(StandardCharsets.UTF_8).length > UzivatelService.MAX_BAJTU_HESLA) {
                nelzeMigrovat.add(u); // BCrypt neumí heslo delší než 72 bajtů
            } else {
                kMigraci.add(u);
            }
        }

        log.info("Migrace hesel ({}): uživatelů celkem {}, už zahashovaných {}, ke změně {}, nelze změnit {}",
                rezim, vsichni.size(), vsichni.size() - kMigraci.size() - nelzeMigrovat.size(),
                kMigraci.size(), nelzeMigrovat.size());
        nelzeMigrovat.forEach(u -> log.warn("Heslo uživatele id {} se nedá zahashovat (příliš dlouhé nebo prázdné), "
                + "zůstane beze změny a při přihlášení se zkusí přehashovat.", u.getIdUzivatele()));

        if (rezim.equals("dry")) {
            log.info("Režim dry: nic se nezměnilo. Pro provedení spusťte s --app.migrate-passwords=run");
            return;
        }
        if (kMigraci.isEmpty()) {
            log.info("Není co migrovat.");
            return;
        }

        // 0. sloupec HESLO musí pojmout hash (jen zvětšení, stávající data se nemění)
        Integer delka = jdbcTemplate.queryForObject(
                "SELECT CHAR_LENGTH FROM USER_TAB_COLUMNS WHERE TABLE_NAME = 'UZIVATELE' AND COLUMN_NAME = 'HESLO'",
                Integer.class);
        if (delka != null && delka < PasswordColumnCheck.POTREBNA_DELKA) {
            log.info("Sloupec UZIVATELE.HESLO má {} znaků, zvětšuji na 100.", delka);
            jdbcTemplate.execute("ALTER TABLE UZIVATELE MODIFY HESLO VARCHAR2(100 CHAR)");
        }

        // 1. záloha původních hesel (kdyby se něco pokazilo, dá se podle ní hesla vrátit)
        Path zaloha = Path.of("hesla-zaloha-"
                + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss")) + ".csv");
        List<String> radky = new ArrayList<>();
        radky.add("id_uzivatele;email;puvodni_heslo");
        kMigraci.forEach(u -> radky.add(u.getIdUzivatele() + ";" + u.getEmail() + ";" + u.getHeslo()));
        Files.write(zaloha, radky, StandardCharsets.UTF_8);
        log.info("Záloha původních hesel uložena do {} (obsahuje hesla v čistém textu, po ověření ji smažte)",
                zaloha.toAbsolutePath());

        // 2. přehashování, každé nové heslo se hned ověří proti původnímu
        int hotovo = 0;
        for (Uzivatel u : kMigraci) {
            String puvodni = u.getHeslo();
            String hash = passwordEncoder.encode(puvodni);
            if (!passwordEncoder.matches(puvodni, hash)) {
                log.error("Uživatel id {}: kontrola hashe selhala, heslo se nezměnilo.", u.getIdUzivatele());
                continue;
            }
            u.setHeslo(hash);
            uzivatelRepository.save(u);
            hotovo++;
        }
        log.info("Migrace hesel hotová: přehashováno {} z {}.", hotovo, kMigraci.size());
    }
}
