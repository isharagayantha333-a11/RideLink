package com.ridelink.account.config;

import com.ridelink.account.model.Account;
import com.ridelink.account.model.AccountStatus;
import com.ridelink.account.model.Role;
import com.ridelink.account.repository.AccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrap {

    @Bean
    CommandLineRunner createInitialAdmin(
            AccountRepository repository,
            PasswordEncoder encoder,
            @Value("${APP_ADMIN_NAME:}") String name,
            @Value("${APP_ADMIN_EMAIL:}") String email,
            @Value("${APP_ADMIN_PHONE:}") String phone,
            @Value("${APP_ADMIN_PASSWORD:}") String password) {

        return args -> {

            if (email.isBlank() || password.isBlank()) {
                System.out.println("Super Admin bootstrap skipped: credentials not configured.");
                return;
            }

            var existingAccount = repository.findByEmail(email);

            if (existingAccount.isPresent()) {

                Account account = existingAccount.get();

                if (account.getRole() != Role.SUPER_ADMIN) {
                    account.setRole(Role.SUPER_ADMIN);
                    repository.save(account);
                    System.out.println("Configured account promoted to SUPER_ADMIN.");
                } else {
                    System.out.println("SUPER_ADMIN account already exists.");
                }

            } else {

                Account admin = new Account(
                        name.isBlank() ? "RideLink Super Administrator" : name,
                        email,
                        phone.isBlank() ? "0000000000" : phone,
                        encoder.encode(password),
                        Role.SUPER_ADMIN,
                        AccountStatus.ACTIVE
                );

                repository.save(admin);

                System.out.println("RideLink SUPER_ADMIN account created successfully.");
            }
        };
    }
}