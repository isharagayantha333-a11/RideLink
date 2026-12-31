package driver_vehicle_service.repository;
import driver_vehicle_service.model.Driver;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.List;import java.util.Optional;
public interface DriverRepository extends MongoRepository<Driver,String>{List<Driver> findByStatus(String status);Optional<Driver> findByEmail(String email);boolean existsByEmail(String email);Optional<Driver> findByAccountId(String accountId);}
