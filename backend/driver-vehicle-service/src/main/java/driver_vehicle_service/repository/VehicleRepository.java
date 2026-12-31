package driver_vehicle_service.repository;
import driver_vehicle_service.model.Vehicle;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.List;import java.util.Optional;
public interface VehicleRepository extends MongoRepository<Vehicle,String>{List<Vehicle> findByDriverId(String driverId);Optional<Vehicle> findByVehicleNumber(String vehicleNumber);boolean existsByVehicleNumber(String vehicleNumber);}
