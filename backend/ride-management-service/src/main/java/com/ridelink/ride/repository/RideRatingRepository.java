package com.ridelink.ride.repository;
import com.ridelink.ride.model.RideRating;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.List;
public interface RideRatingRepository extends MongoRepository<RideRating,String>{List<RideRating> findByDriverId(String driverId);boolean existsByRideId(String rideId);}
