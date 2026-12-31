package com.ridelink.ride.dto;
import com.ridelink.ride.model.RideStatus;
import jakarta.validation.constraints.NotNull;
public class StatusRequest{
 @NotNull private RideStatus status;
 public RideStatus getStatus(){return status;} public void setStatus(RideStatus v){status=v;}
}