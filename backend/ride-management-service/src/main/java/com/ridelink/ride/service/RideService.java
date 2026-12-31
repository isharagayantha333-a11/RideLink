package com.ridelink.ride.service;
import com.ridelink.ride.dto.*; import com.ridelink.ride.exception.RideException; import com.ridelink.ride.model.*; import com.ridelink.ride.repository.RideRepository; import org.springframework.stereotype.Service; import java.util.List;
@Service
public class RideService{
 private final RideRepository repository;
 public RideService(RideRepository repository){this.repository=repository;}
 public List<Ride> all(){return repository.findAll();}
 public Ride create(CreateRideRequest r){Ride ride=new Ride(r.getPassengerId(),r.getPickup(),r.getDestination());ride.setPickupLatitude(r.getPickupLatitude());ride.setPickupLongitude(r.getPickupLongitude());ride.setFareEstimate(r.getFareEstimate());return repository.save(ride);}
 public Ride get(String id){return repository.findById(id).orElseThrow(()->new RideException("Ride not found: "+id));}
 public Ride assign(String id,AssignDriverRequest r){Ride x=get(id); if(x.getStatus()!=RideStatus.REQUESTED)throw new RideException("Driver can only be assigned to a requested ride"); x.setDriverId(r.getDriverId());x.setDriverEmail(r.getDriverEmail());x.setOwnerEmail(r.getOwnerEmail());x.setStatus(RideStatus.ASSIGNED);return repository.save(x);}
 public Ride updateStatus(String id,StatusRequest r){Ride x=get(id);if(!valid(x.getStatus(),r.getStatus()))throw new RideException("Invalid ride status transition: "+x.getStatus()+" -> "+r.getStatus());x.setStatus(r.getStatus());return repository.save(x);}
 public List<Ride> byPassenger(String id){return repository.findByPassengerId(id);}
 public List<Ride> byDriver(String id){return repository.findByDriverId(id);}
 private boolean valid(RideStatus a,RideStatus b){return switch(a){case REQUESTED->b==RideStatus.ASSIGNED||b==RideStatus.CANCELLED;case ASSIGNED->b==RideStatus.ACCEPTED||b==RideStatus.CANCELLED;case ACCEPTED->b==RideStatus.IN_PROGRESS||b==RideStatus.CANCELLED;case IN_PROGRESS->b==RideStatus.COMPLETED;case COMPLETED,CANCELLED->false;};}
}