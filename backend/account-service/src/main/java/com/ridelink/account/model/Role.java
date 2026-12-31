package com.ridelink.account.model;

public enum Role {
    PASSENGER,
    DRIVER,
    VEHICLE_OWNER,

    ACCOUNT_ADMIN,
    DRIVER_VEHICLE_ADMIN,
    FARE_PAYMENT_ADMIN,
    RIDE_ADMIN,

    SUPER_ADMIN,

    // Backward compatibility with existing accounts
    ADMIN
}