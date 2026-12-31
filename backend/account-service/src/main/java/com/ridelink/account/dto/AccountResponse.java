package com.ridelink.account.dto;

import com.ridelink.account.model.Account;
import com.ridelink.account.model.AccountStatus;
import com.ridelink.account.model.Role;

public record AccountResponse(
        String id,
        String name,
        String email,
        String phone,
        Role role,
        AccountStatus status
) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getName(),
                account.getEmail(),
                account.getPhone(),
                account.getRole(),
                account.getStatus()
        );
    }
}
