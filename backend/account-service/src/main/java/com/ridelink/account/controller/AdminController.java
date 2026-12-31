package com.ridelink.account.controller;

import com.ridelink.account.dto.PasswordResetRequest;
import com.ridelink.account.dto.AccountResponse;
import com.ridelink.account.dto.RegisterRequest;
import com.ridelink.account.dto.RoleUpdateRequest;
import com.ridelink.account.dto.StatusUpdateRequest;
import com.ridelink.account.service.AccountService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/accounts")
public class AdminController {

    private final AccountService accountService;

    public AdminController(AccountService accountService) {
        this.accountService = accountService;
    }

    // ==========================================
    // GET ALL ACCOUNTS
    // SUPER_ADMIN and ACCOUNT_ADMIN
    // ==========================================

    @GetMapping
    public List<AccountResponse> all() {
        return accountService.all();
    }

    // ==========================================
    // CREATE ADMIN ACCOUNT
    // SUPER_ADMIN ONLY
    // ==========================================

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AccountResponse createAdminAccount(
            @Valid @RequestBody RegisterRequest request) {

        return accountService.createAdminAccount(request);
    }

    // ==========================================
    // UPDATE ACCOUNT STATUS
    // ==========================================

    @PatchMapping("/{id}/status")
    public AccountResponse updateStatus(
            @PathVariable String id,
            @Valid @RequestBody StatusUpdateRequest request) {

        return accountService.updateStatus(id, request);
    }

    // ==========================================
    // UPDATE ACCOUNT ROLE
    // ==========================================

    @PatchMapping("/{id}/role")
    public AccountResponse updateRole(
            @PathVariable String id,
            @Valid @RequestBody RoleUpdateRequest request) {

        return accountService.updateRole(id, request);
    }
        // ==========================================
    // RESET ACCOUNT ADMIN PASSWORD
    // SUPER ADMIN ONLY
    // ==========================================

    @PatchMapping("/{id}/reset-password")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AccountResponse resetAdminPassword(
            @PathVariable String id,
            @Valid @RequestBody PasswordResetRequest request) {

        return accountService.resetAdminPassword(id, request);
    }
}