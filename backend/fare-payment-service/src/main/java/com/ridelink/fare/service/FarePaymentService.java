package com.ridelink.fare.service;
import com.ridelink.fare.dto.*;import com.ridelink.fare.exception.FareException;import com.ridelink.fare.model.*;import com.ridelink.fare.repository.PaymentRepository;import org.springframework.stereotype.Service;import java.util.UUID;
@Service public class FarePaymentService{
 private static final double BASE_FARE=150.0,PER_KM=80.0;private final PaymentRepository repository;
 public FarePaymentService(PaymentRepository repository){this.repository=repository;}
 public java.util.List<Payment> all(){return repository.findAll();}
 public FareEstimateResponse estimate(FareEstimateRequest r){double fare=BASE_FARE+r.getDistanceKm()*PER_KM;fare=Math.round(fare*100.0)/100.0;return new FareEstimateResponse(r.getPickup(),r.getDestination(),r.getDistanceKm(),fare,"Base fare LKR 150 + LKR 80 per km");}
 public Payment record(PaymentRequest r){if(repository.findByRideId(r.getRideId()).isPresent())throw new FareException("Payment already exists for this ride");Payment p=new Payment(r.getRideId(),r.getAmount());p.setStatus(PaymentStatus.PENDING);p.setDriverId(r.getDriverId());p.setOwnerEmail(r.getOwnerEmail());p.setPlatformFee(Math.round(r.getAmount()*0.15*100.0)/100.0);p.setDriverEarnings(Math.round(r.getAmount()*0.85*100.0)/100.0);p.setReceiptNumber("RL-"+UUID.randomUUID().toString().substring(0,8).toUpperCase());return repository.save(p);}
 public Payment markPaid(String id){Payment p=get(id);p.setStatus(PaymentStatus.PAID);return repository.save(p);}
 public Payment get(String id){return repository.findById(id).orElseThrow(()->new FareException("Payment not found: "+id));}
 public Payment getByRide(String id){return repository.findByRideId(id).orElseThrow(()->new FareException("Payment not found for ride: "+id));}
}