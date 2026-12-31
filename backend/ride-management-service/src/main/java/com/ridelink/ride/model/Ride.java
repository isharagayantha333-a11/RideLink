package com.ridelink.ride.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
@Document(collection="rides")
public class Ride {
 @Id private String id; private String passengerId; private String driverId; private String driverEmail; private String ownerEmail; private String pickup; private String destination; private Double pickupLatitude; private Double pickupLongitude; private Double fareEstimate; private RideStatus status;
 public Ride(){}
 public Ride(String passengerId,String pickup,String destination){this.passengerId=passengerId;this.pickup=pickup;this.destination=destination;this.status=RideStatus.REQUESTED;}
 public String getId(){return id;} public void setId(String v){id=v;}
 public String getPassengerId(){return passengerId;} public void setPassengerId(String v){passengerId=v;}
 public String getDriverId(){return driverId;} public void setDriverId(String v){driverId=v;} public String getDriverEmail(){return driverEmail;} public void setDriverEmail(String v){driverEmail=v;} public String getOwnerEmail(){return ownerEmail;} public void setOwnerEmail(String v){ownerEmail=v;}
 public String getPickup(){return pickup;} public void setPickup(String v){pickup=v;}
 public String getDestination(){return destination;} public void setDestination(String v){destination=v;}
 public Double getPickupLatitude(){return pickupLatitude;} public void setPickupLatitude(Double v){pickupLatitude=v;} public Double getPickupLongitude(){return pickupLongitude;} public void setPickupLongitude(Double v){pickupLongitude=v;} public Double getFareEstimate(){return fareEstimate;} public void setFareEstimate(Double v){fareEstimate=v;} public RideStatus getStatus(){return status;} public void setStatus(RideStatus v){status=v;}
}