package com.ridelink.ride.dto;
import jakarta.validation.constraints.NotBlank;
public class AssignDriverRequest{
 @NotBlank private String driverId; private String driverEmail; private String ownerEmail;
 public String getDriverId(){return driverId;} public void setDriverId(String v){driverId=v;} public String getDriverEmail(){return driverEmail;} public void setDriverEmail(String v){driverEmail=v;} public String getOwnerEmail(){return ownerEmail;} public void setOwnerEmail(String v){ownerEmail=v;}
}