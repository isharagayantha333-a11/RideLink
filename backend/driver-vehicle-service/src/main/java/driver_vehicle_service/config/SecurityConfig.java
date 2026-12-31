package driver_vehicle_service.config;

import driver_vehicle_service.security.JwtAuthenticationFilter;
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
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth

                .requestMatchers(
                    "/actuator/health",
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/v3/api-docs/**"
                ).permitAll()

                .requestMatchers(HttpMethod.GET, "/api/drivers/me")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN","DRIVER")
                .requestMatchers(HttpMethod.GET, "/api/drivers/**", "/api/vehicles/**")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/platform/documents/mine", "/api/platform/owners/me", "/api/platform/owners/vehicles/mine")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.GET, "/api/platform/drivers/nearest", "/api/platform/drivers/*/location")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.GET, "/api/platform/notifications")
                .hasAnyRole("SUPER_ADMIN","ACCOUNT_ADMIN","DRIVER_VEHICLE_ADMIN","RIDE_ADMIN","FARE_PAYMENT_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.POST, "/api/platform/owners/register", "/api/platform/owners/vehicles", "/api/platform/documents")
                .hasAnyRole("SUPER_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers(HttpMethod.PATCH, "/api/platform/drivers/*/location", "/api/platform/notifications/*/read")
                .hasAnyRole("SUPER_ADMIN","ACCOUNT_ADMIN","DRIVER_VEHICLE_ADMIN","RIDE_ADMIN","FARE_PAYMENT_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers("/api/platform/owners", "/api/platform/owners/*/verify", "/api/platform/owners/vehicles/*/verify", "/api/platform/documents", "/api/platform/documents/*/verify", "/api/platform/notifications")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/platform/owners", "/api/platform/documents")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/drivers/**", "/api/vehicles/**")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN","DRIVER","PASSENGER","VEHICLE_OWNER")
                .requestMatchers("/api/drivers/**", "/api/vehicles/**")
                .hasAnyRole("SUPER_ADMIN","DRIVER_VEHICLE_ADMIN")

                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}