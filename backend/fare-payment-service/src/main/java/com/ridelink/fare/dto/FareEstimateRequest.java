package com.ridelink.fare.dto;
import jakarta.validation.constraints.NotBlank;import jakarta.validation.constraints.PositiveOrZero;
public class FareEstimateRequest{
 @NotBlank private String pickup;@NotBlank private String destination;@PositiveOrZero private double distanceKm;
 public String getPickup(){return pickup;}public void setPickup(String v){pickup=v;}public String getDestination(){return destination;}public void setDestination(String v){destination=v;}public double getDistanceKm(){return distanceKm;}public void setDistanceKm(double v){distanceKm=v;}
}