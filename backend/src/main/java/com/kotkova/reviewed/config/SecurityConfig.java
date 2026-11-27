package com.kotkova.reviewed.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests((requests) -> requests
                        .requestMatchers("/", "/reviews/**", "/place/**", "/error", "/review/**", "/register", "/profil/**", "/places/**").permitAll()

                        // REST API pro React: nejdřív endpointy jen pro přihlášené, pak veřejné
                        .requestMatchers(HttpMethod.GET, "/api/reviews/mine", "/api/users/search").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/health", "/api/lookups", "/api/home", "/api/me",
                                "/api/places/**", "/api/reviews/**", "/api/users/*", "/api/users/*/reviews").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/login", "/api/register", "/api/logout").permitAll()

                        .requestMatchers("/css/**", "/js/**","/*.css", "/*.js", "/*.png", "/*.jpg", "/image/**").permitAll()
                        .anyRequest().authenticated()
                )

                // API má vracet 401 (JSON klient), ne přesměrování na přihlašovací stránku
                .exceptionHandling((ex) -> ex
                        .defaultAuthenticationEntryPointFor(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                                request -> request.getRequestURI().startsWith("/api/")))

                // React posílá požadavky přes proxy ze stejné adresy a session cookie; CSRF token pro API nepoužíváme
                .csrf((csrf) -> csrf.ignoringRequestMatchers("/api/**"))

                .formLogin((form) -> form
                        .loginPage("/login")
                        .defaultSuccessUrl("/", true) // Po přihlášení jdeme domů
                        .permitAll()
                )

                .logout((logout) -> logout
                        .logoutSuccessUrl("/")
                        .permitAll()
                );

        return http.build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return vytvorPasswordEncoder();
    }

    /**
     * Nová hesla se ukládají jako BCrypt: "{bcrypt}" + 60 znaků, takže se vejdou do sloupce HESLO (80 znaků).
     * Stará hesla v čistém textu (bez předpony) se pořád dají ověřit, aby se nikdo nezamkl, a po prvním
     * úspěšném přihlášení se automaticky přehashují (viz CustomUserDetailsService.updatePassword).
     * Je to samostatná metoda, aby šla otestovat bez spuštění celé aplikace.
     */
    public static PasswordEncoder vytvorPasswordEncoder() {
        Map<String, PasswordEncoder> encoders = new HashMap<>();
        encoders.put("bcrypt", new BCryptPasswordEncoder());

        DelegatingPasswordEncoder encoder = new DelegatingPasswordEncoder("bcrypt", encoders);
        encoder.setDefaultPasswordEncoderForMatches(new StarePlainTextHeslo());
        return encoder;
    }

    /** Ověřuje jen hesla uložená v čistém textu před zavedením BCrypt. Nová hesla už takhle neukládá nikdy. */
    static class StarePlainTextHeslo implements PasswordEncoder {
        @Override
        public String encode(CharSequence rawPassword) {
            throw new UnsupportedOperationException("Hesla se v čistém textu už neukládají");
        }

        @Override
        public boolean matches(CharSequence rawPassword, String encodedPassword) {
            if (rawPassword == null || encodedPassword == null) return false;
            // porovnání v konstantním čase (nezáleží, kolik prvních znaků se shoduje)
            return MessageDigest.isEqual(
                    rawPassword.toString().getBytes(StandardCharsets.UTF_8),
                    encodedPassword.getBytes(StandardCharsets.UTF_8));
        }
    }
}
