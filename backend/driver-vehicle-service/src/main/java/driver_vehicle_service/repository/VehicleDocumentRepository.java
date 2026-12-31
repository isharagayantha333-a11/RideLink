package driver_vehicle_service.repository;
import driver_vehicle_service.model.VehicleDocument;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.List;
public interface VehicleDocumentRepository extends MongoRepository<VehicleDocument,String>{List<VehicleDocument> findByOwnerEmail(String email);}
