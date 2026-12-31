package com.ridelink.account.dto;

public record LoginResponse(
        String token,
        String accountId,
        String role,
        String status
) {
}
