package driver_vehicle_service.repository;
import driver_vehicle_service.model.VehicleOwner;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.Optional;
public interface VehicleOwnerRepository extends MongoRepository<VehicleOwner,String>{Optional<VehicleOwner> findByAccountEmail(String email);}
