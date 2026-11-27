package com.kotkova.reviewed.service;

import com.kotkova.reviewed.model.Uzivatel;
import com.kotkova.reviewed.repository.UzivatelRepository;
import com.kotkova.reviewed.model.CustomUserDetails; // Nezapomeň na import!
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsPasswordService;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService, UserDetailsPasswordService {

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
     */
    @Override
    public UserDetails updatePassword(UserDetails user, String newPassword) {
        Uzivatel uzivatel = uzivatelRepository.findByEmail(user.getUsername())
                .orElseThrow(() -> new UsernameNotFoundException("Uživatel " + user.getUsername() + " nebyl nalezen."));

        uzivatel.setHeslo(newPassword);
        uzivatelRepository.save(uzivatel);
        return new CustomUserDetails(uzivatel);
    }
}
