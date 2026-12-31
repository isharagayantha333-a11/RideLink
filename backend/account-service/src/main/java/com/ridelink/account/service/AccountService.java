package com.ridelink.account.service;

import com.ridelink.account.dto.*;
import com.ridelink.account.exception.BadRequestException;
import com.ridelink.account.exception.ResourceNotFoundException;
import com.ridelink.account.model.Account;
import com.ridelink.account.model.AccountStatus;
import com.ridelink.account.model.Role;
import com.ridelink.account.repository.AccountRepository;
import com.ridelink.account.security.JwtService;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AccountService {

    private final AccountRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AccountService(
            AccountRepository repository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // ==========================================
    // PUBLIC REGISTRATION
    // ==========================================

    public AccountResponse register(RegisterRequest request) {

        Role requestedRole = request.getRole();

        if (requestedRole == null) {
            requestedRole = Role.PASSENGER;
        }

        if (requestedRole != Role.PASSENGER
                && requestedRole != Role.DRIVER
                && requestedRole != Role.VEHICLE_OWNER) {

            throw new BadRequestException(
                    "You are not authorized to register with this role"
            );
        }

        if (repository.existsByEmail(request.getEmail())) {
            throw new BadRequestException(
                    "An account with this email already exists"
            );
        }

        Account account = new Account(
                request.getName(),
                request.getEmail(),
                request.getPhone(),
                passwordEncoder.encode(request.getPassword()),
                requestedRole,
                AccountStatus.ACTIVE
        );

        return AccountResponse.from(repository.save(account));
    }

    // ==========================================
    // CREATE ADMIN ACCOUNT - SUPER ADMIN ONLY
    // ==========================================

    public AccountResponse createAdminAccount(RegisterRequest request) {

        if (!isSuperAdmin()) {
            throw new AccessDeniedException(
                    "Only Super Admin can create administrator accounts."
            );
        }

        Role requestedRole = request.getRole();

        if (requestedRole == null) {
            throw new BadRequestException(
                    "Administrator role is required."
            );
        }

        if (requestedRole != Role.ACCOUNT_ADMIN
                && requestedRole != Role.DRIVER_VEHICLE_ADMIN
                && requestedRole != Role.RIDE_ADMIN
                && requestedRole != Role.FARE_PAYMENT_ADMIN) {

            throw new BadRequestException(
                    "Invalid administrator role."
            );
        }

        if (repository.existsByEmail(request.getEmail())) {
            throw new BadRequestException(
                    "An account with this email already exists."
            );
        }

        Account account = new Account(
                request.getName(),
                request.getEmail(),
                request.getPhone(),
                passwordEncoder.encode(request.getPassword()),
                requestedRole,
                AccountStatus.ACTIVE
        );

        return AccountResponse.from(repository.save(account));
    }

    // ==========================================
    // LOGIN
    // ==========================================

    public LoginResponse login(LoginRequest request) {

        Account account = repository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new BadRequestException(
                                "Invalid email or password"
                        )
                );

        if (!passwordEncoder.matches(
                request.getPassword(),
                account.getPassword())) {

            throw new BadRequestException(
                    "Invalid email or password"
            );
        }

        if (account.getStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException(
                    "Account is not active"
            );
        }

        String token = jwtService.generateToken(
                account.getEmail(),
                account.getRole().name()
        );

        return new LoginResponse(
                token,
                account.getId(),
                account.getRole().name(),
                account.getStatus().name()
        );
    }

    // ==========================================
    // GET ALL ACCOUNTS
    // ==========================================

    public List<AccountResponse> all() {

        return repository.findAll()
                .stream()
                .map(AccountResponse::from)
                .toList();
    }

    // ==========================================
    // GET ACCOUNT BY ID
    // ==========================================

    public AccountResponse getById(String id) {

        return AccountResponse.from(findAccount(id));
    }

    // ==========================================
    // GET ACCOUNT BY EMAIL
    // ==========================================

    public AccountResponse getByEmail(String email) {

        return AccountResponse.from(
                repository.findByEmail(email)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Account not found"
                                )
                        )
        );
    }

    // ==========================================
    // UPDATE PROFILE
    // ==========================================

    public AccountResponse updateProfile(
            String id,
            ProfileUpdateRequest request) {

        Account account = findAccount(id);

        if (!account.getEmail().equals(request.getEmail())
                && repository.existsByEmail(request.getEmail())) {

            throw new BadRequestException(
                    "An account with this email already exists"
            );
        }

        account.setName(request.getName());
        account.setEmail(request.getEmail());
        account.setPhone(request.getPhone());

        return AccountResponse.from(
                repository.save(account)
        );
    }

    // ==========================================
    // UPDATE ACCOUNT STATUS
    // ==========================================

    public AccountResponse updateStatus(
            String id,
            StatusUpdateRequest request) {

        Account account = findAccount(id);

        boolean superAdmin = isSuperAdmin();

        if (!superAdmin
                && account.getRole() != Role.PASSENGER
                && account.getRole() != Role.DRIVER
                && account.getRole() != Role.VEHICLE_OWNER) {

            throw new AccessDeniedException(
                    "You cannot modify administrator accounts."
            );
        }

        account.setStatus(request.getStatus());

        return AccountResponse.from(
                repository.save(account)
        );
    }

    // ==========================================
    // UPDATE ACCOUNT ROLE
    // ==========================================

    public AccountResponse updateRole(
            String id,
            RoleUpdateRequest request) {

        Account account = findAccount(id);

        boolean superAdmin = isSuperAdmin();

        if (!superAdmin) {

            if (account.getRole() != Role.PASSENGER
                    && account.getRole() != Role.DRIVER
                && account.getRole() != Role.VEHICLE_OWNER) {

                throw new AccessDeniedException(
                        "You cannot modify administrator accounts."
                );
            }

            if (request.getRole() != Role.PASSENGER
                    && request.getRole() != Role.DRIVER) {

                throw new AccessDeniedException(
                        "You cannot assign administrator roles."
                );
            }
        }

        account.setRole(request.getRole());

        return AccountResponse.from(
                repository.save(account)
        );
    }
    // ==========================================
    // RESET ADMIN PASSWORD - SUPER ADMIN ONLY
    // ==========================================

    public AccountResponse resetAdminPassword(
            String id,
            PasswordResetRequest request) {

        if (!isSuperAdmin()) {
            throw new AccessDeniedException(
                    "Only Super Admin can reset administrator passwords."
            );
        }

        Account account = findAccount(id);

        if (account.getRole() != Role.ACCOUNT_ADMIN) {
            throw new BadRequestException(
                    "This operation is only for Account Service Admin accounts."
            );
        }

        account.setPassword(
                passwordEncoder.encode(request.getNewPassword())
        );

        return AccountResponse.from(repository.save(account));
    }
    // ==========================================
    // CHECK ACCOUNT OWNERSHIP
    // ==========================================

    public boolean isOwner(String id, String email) {

        return repository.findById(id)
                .map(account ->
                        account.getEmail().equalsIgnoreCase(email))
                .orElse(false);
    }

    // ==========================================
    // CHECK SUPER ADMIN
    // ==========================================

    private boolean isSuperAdmin() {

        return SecurityContextHolder.getContext()
                .getAuthentication()
                .getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority()
                                .equals("ROLE_SUPER_ADMIN"));
    }

    // ==========================================
    // FIND ACCOUNT
    // ==========================================

    private Account findAccount(String id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Account not found: " + id
                        )
                );
    }
}