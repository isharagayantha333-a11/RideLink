package com.ridelink.fare.config;

import com.ridelink.fare.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth

                // Public health and Swagger endpoints
                .requestMatchers(
                    "/actuator/health",
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/v3/api-docs/**"
                ).permitAll()

                // Stripe webhook signature is verified by the webhook handler.
                .requestMatchers(HttpMethod.POST, "/api/fare/webhooks/stripe").permitAll()

                // Fare estimate: Super Admin, Fare Admin, Drivers, Passengers
                .requestMatchers(HttpMethod.POST, "/api/fare/estimate")
                .hasAnyRole(
                    "SUPER_ADMIN",
                    "FARE_PAYMENT_ADMIN",
                    "DRIVER",
                    "PASSENGER"
                )

                .requestMatchers(HttpMethod.POST, "/api/fare/payments", "/api/fare/payments/*/checkout")
                .hasAnyRole("SUPER_ADMIN","FARE_PAYMENT_ADMIN","PASSENGER","DRIVER","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.GET, "/api/fare/earnings/owner/me")
                .hasAnyRole("SUPER_ADMIN","FARE_PAYMENT_ADMIN","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.GET, "/api/fare/earnings/**")
                .hasAnyRole("SUPER_ADMIN","FARE_PAYMENT_ADMIN","DRIVER")

                // All other fare endpoints: Assigned admins only
                .requestMatchers("/api/fare/**")
                .hasAnyRole(
                    "SUPER_ADMIN",
                    "FARE_PAYMENT_ADMIN"
                )

                // All other endpoints require authentication
                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}