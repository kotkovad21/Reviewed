package com.kotkova.reviewed.service;

import com.kotkova.reviewed.config.SecurityConfig;
import com.kotkova.reviewed.model.CustomUserDetails;
import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.UzivatelRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Test bez databáze: přihlášení se starým heslem v čistém textu uloží nově BCrypt hash,
 * přihlášení s novým heslem už nic nepřepisuje a špatné heslo neprojde.
 */
class CustomUserDetailsServiceTest {

    private final PasswordEncoder encoder = SecurityConfig.vytvorPasswordEncoder();
    private final UzivatelRepository repository = mock(UzivatelRepository.class);
    private final CustomUserDetailsService service = new CustomUserDetailsService(repository);

    private DaoAuthenticationProvider provider() {
        // stejné složení jako v aplikaci: služba je zároveň zdrojem uživatelů i službou pro přehashování
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(service);
        provider.setPasswordEncoder(encoder);
        provider.setUserDetailsPasswordService(service);
        return provider;
    }

    private Uzivatel uzivatel(String heslo) {
        Uzivatel u = new Uzivatel();
        u.setIdUzivatele(7L);
        u.setEmail("test1@test.cz");
        u.setHeslo(heslo);
        when(repository.findByEmail("test1@test.cz")).thenReturn(Optional.of(u));
        return u;
    }

    private Authentication prihlas(String heslo) {
        return provider().authenticate(UsernamePasswordAuthenticationToken.unauthenticated("test1@test.cz", heslo));
    }

    @Test
    void prihlaseniSeStarymHeslemVCistemTextu_uloziBcryptHash() {
        Uzivatel u = uzivatel("123");

        Authentication auth = prihlas("123");

        assertTrue(auth.isAuthenticated());
        ArgumentCaptor<Uzivatel> ulozeny = ArgumentCaptor.forClass(Uzivatel.class);
        verify(repository).save(ulozeny.capture());
        assertTrue(ulozeny.getValue().getHeslo().startsWith("{bcrypt}"));
        assertTrue(encoder.matches("123", u.getHeslo()), "po přehashování se stále přihlásí stejným heslem");
    }

    @Test
    void prihlaseniSeZahashovanymHeslem_nicNepřepisuje() {
        uzivatel(encoder.encode("tajne123"));

        assertTrue(prihlas("tajne123").isAuthenticated());

        verify(repository, never()).save(any());
    }

    @Test
    void spatneHeslo_neprojdeANicSeNezmeni() {
        Uzivatel u = uzivatel("123");

        assertThrows(BadCredentialsException.class, () -> prihlas("jine"));

        verify(repository, never()).save(any());
        assertEquals("123", u.getHeslo());
    }

    @Test
    void kdyzSeHashNevejdeDoSloupce_prihlaseniPresto_projde() {
        // sloupec HESLO měl v databázi 20 znaků, hash má 68: uložení selže, ale přihlášení nesmí
        uzivatel("123");
        when(repository.save(any())).thenThrow(new DataIntegrityViolationException("ORA-12899: hodnota je příliš velká"));

        Authentication auth = prihlas("123");

        assertTrue(auth.isAuthenticated());
        verify(repository).save(any());
    }

    @Test
    void updatePassword_vratiUzivateleSNovymHeslem() {
        uzivatel("123");

        CustomUserDetails vysledek = (CustomUserDetails) service.updatePassword(
                new CustomUserDetails(repository.findByEmail("test1@test.cz").orElseThrow()), "{bcrypt}hash");

        assertEquals("{bcrypt}hash", vysledek.getPassword());
    }
}
