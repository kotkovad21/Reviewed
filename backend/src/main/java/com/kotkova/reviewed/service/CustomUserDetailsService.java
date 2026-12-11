package com.kotkova.reviewed.service;

import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.UzivatelRepository;
import com.kotkova.reviewed.model.CustomUserDetails; // Nezapomeň na import!
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsPasswordService;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService, UserDetailsPasswordService {

    private static final Logger log = LoggerFactory.getLogger(CustomUserDetailsService.class);

    private final UzivatelRepository uzivatelRepository;

    public CustomUserDetailsService(UzivatelRepository uzivatelRepository) {
        this.uzivatelRepository = uzivatelRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Uzivatel mujUzivatel = uzivatelRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Uživatel s emailem " + email + " nebyl nalezen."));

        return new CustomUserDetails(mujUzivatel);
    }

    /**
     * Spring Security to zavolá po úspěšném přihlášení, když je heslo uložené ve starém formátu (čistý text):
     * newPassword je to samé heslo už zahashované BCryptem. Uživatelé se tak postupně přehashují sami.
     *
     * Přehashování je jen bonus, takže když se hash nepodaří uložit (např. sloupec HESLO je v databázi ještě
     * příliš krátký), přihlášení to nesmí rozbít: uživatel se přihlásí a heslo zůstane ve starém formátu.
     */
    @Override
    public UserDetails updatePassword(UserDetails user, String newPassword) {
        Uzivatel uzivatel = uzivatelRepository.findByEmail(user.getUsername())
                .orElseThrow(() -> new UsernameNotFoundException("Uživatel " + user.getUsername() + " nebyl nalezen."));

        try {
            uzivatel.setHeslo(newPassword);
            uzivatelRepository.save(uzivatel);
            return new CustomUserDetails(uzivatel);
        } catch (DataAccessException e) {
            log.warn("Heslo uživatele id {} se nepodařilo přehashovat (zkontrolujte délku sloupce HESLO, viz "
                    + "PasswordColumnCheck). Přihlášení proběhne, heslo zůstává beze změny.", uzivatel.getIdUzivatele());
            return user;
        }
    }
}
