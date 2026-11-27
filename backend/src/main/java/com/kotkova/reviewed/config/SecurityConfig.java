package com.kotkova.reviewed.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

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
        return NoOpPasswordEncoder.getInstance();
    }
}
