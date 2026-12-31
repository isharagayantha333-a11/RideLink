package com.ridelink.ride.dto;
import jakarta.validation.constraints.NotBlank;
public class CreateRideRequest{
 @NotBlank private String passengerId; @NotBlank private String pickup; @NotBlank private String destination; private Double pickupLatitude; private Double pickupLongitude; private Double fareEstimate;
 public String getPassengerId(){return passengerId;} public void setPassengerId(String v){passengerId=v;}
 public String getPickup(){return pickup;} public void setPickup(String v){pickup=v;}
 public Double getPickupLatitude(){return pickupLatitude;} public void setPickupLatitude(Double v){pickupLatitude=v;} public Double getPickupLongitude(){return pickupLongitude;} public void setPickupLongitude(Double v){pickupLongitude=v;} public Double getFareEstimate(){return fareEstimate;} public void setFareEstimate(Double v){fareEstimate=v;} public String getDestination(){return destination;} public void setDestination(String v){destination=v;}
}