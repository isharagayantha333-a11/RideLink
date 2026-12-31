package com.ridelink.account.controller;

import com.ridelink.account.dto.AccountResponse;
import com.ridelink.account.dto.ProfileUpdateRequest;
import com.ridelink.account.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    // Get own account or access as Super Admin
    @GetMapping("/{id}")
    @PreAuthorize(
        "hasRole('SUPER_ADMIN') or " +
        "@accountService.isOwner(#id, authentication.name)"
    )
    public AccountResponse getAccount(@PathVariable String id) {
        return accountService.getById(id);
    }

    // Update own profile or access as Super Admin
    @PutMapping("/{id}/profile")
    @PreAuthorize(
        "hasRole('SUPER_ADMIN') or " +
        "@accountService.isOwner(#id, authentication.name)"
    )
    public AccountResponse updateProfile(
            @PathVariable String id,
            @Valid @RequestBody ProfileUpdateRequest request) {

        return accountService.updateProfile(id, request);
    }
}