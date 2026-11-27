package com.kotkova.reviewed.config;

import com.kotkova.reviewed.service.UzivatelService;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;

/** Test bez Springu a bez databáze: hashování hesel a přechod ze starých hesel v čistém textu. */
class PasswordEncoderTest {

    private final PasswordEncoder encoder = SecurityConfig.vytvorPasswordEncoder();

    @Test
    void novaHesla_seUkladajiJakoBcryptAVejdouDoSloupceHeslo() {
        String hash = encoder.encode("tajne123");

        assertTrue(hash.startsWith("{bcrypt}"));
        assertNotEquals("tajne123", hash);
        // sloupec UZIVATELE.HESLO je VARCHAR2(80)
        assertTrue(hash.length() <= 80, "hash má " + hash.length() + " znaků");
        assertTrue(encoder.matches("tajne123", hash));
        assertFalse(encoder.matches("jine-heslo", hash));
    }

    @Test
    void stejneHeslo_madruhyKratJinyHashProtozeSeDoNejPridavaSul() {
        assertNotEquals(encoder.encode("tajne123"), encoder.encode("tajne123"));
    }

    @Test
    void stareHeslo_vCistemTextu_sePorad_daOverit() {
        // takhle jsou uložená hesla v databázi před migrací
        assertTrue(encoder.matches("123", "123"));
        assertTrue(encoder.matches("X7z9Aa2Bb3Cc4Dd5Ee6F", "X7z9Aa2Bb3Cc4Dd5Ee6F"));
        assertFalse(encoder.matches("jine", "123"));
        assertFalse(encoder.matches("12", "123"));
    }

    @Test
    void stareHeslo_kteréZacinaSloženouZavorkou_senerozbije() {
        assertTrue(encoder.matches("{abc}heslo", "{abc}heslo"));
    }

    @Test
    void stareHeslo_seMaPrehashovatAHashJiz_ne() {
        assertTrue(encoder.upgradeEncoding("123"), "heslo v čistém textu se má přehashovat");
        assertFalse(encoder.upgradeEncoding(encoder.encode("tajne123")), "BCrypt hash už je v pořádku");
    }

    @Test
    void zaslepenyAprazdnyVstup_neprojde() {
        assertFalse(encoder.matches(null, "123"));
        assertFalse(encoder.matches("123", null));
        assertFalse(encoder.matches("", "123"));
    }

    @Test
    void delkaHesla_seKontrolujeVBajtech() {
        assertNull(UzivatelService.zkontrolujDelkuHesla("abcdef"));
        assertNull(UzivatelService.zkontrolujDelkuHesla("a".repeat(72)));
        assertNotNull(UzivatelService.zkontrolujDelkuHesla("abcde"));
        assertNotNull(UzivatelService.zkontrolujDelkuHesla(null));
        assertNotNull(UzivatelService.zkontrolujDelkuHesla("a".repeat(73)));
        // 37 znaků s diakritikou je 74 bajtů: BCrypt by ho odmítl
        assertNotNull(UzivatelService.zkontrolujDelkuHesla("ž".repeat(37)));
        assertNull(UzivatelService.zkontrolujDelkuHesla("ž".repeat(36)));
    }
}
