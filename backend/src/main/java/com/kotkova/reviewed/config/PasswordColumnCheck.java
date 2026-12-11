package com.kotkova.reviewed.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Při startu zkontroluje, jestli se do sloupce UZIVATELE.HESLO vejde BCrypt hash (68 znaků).
 * Původně měl sloupec jen 20 znaků (stačilo na hesla v čistém textu), takže se hash neuloží.
 * Aplikace se spustí vždy, tohle je jen výrazné upozornění do logu s příkazem na opravu.
 */
@Component
public class PasswordColumnCheck implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PasswordColumnCheck.class);
    static final int POTREBNA_DELKA = 68; // "{bcrypt}" + 60 znaků

    private final JdbcTemplate jdbcTemplate;

    public PasswordColumnCheck(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            Integer delka = jdbcTemplate.queryForObject(
                    "SELECT CHAR_LENGTH FROM USER_TAB_COLUMNS WHERE TABLE_NAME = 'UZIVATELE' AND COLUMN_NAME = 'HESLO'",
                    Integer.class);

            if (delka != null && delka < POTREBNA_DELKA) {
                log.warn("Sloupec UZIVATELE.HESLO má jen {} znaků, hash hesla potřebuje {}. Nová hesla (registrace, "
                        + "změna hesla) se proto neuloží a stará se nepřehashují. Oprava: "
                        + "ALTER TABLE UZIVATELE MODIFY HESLO VARCHAR2(100 CHAR)", delka, POTREBNA_DELKA);
            }
        } catch (RuntimeException e) {
            log.debug("Délku sloupce HESLO se nepodařilo zjistit: {}", e.getMessage());
        }
    }
}
