package driver_vehicle_service.repository;
import driver_vehicle_service.model.AppNotification;import org.springframework.data.mongodb.repository.MongoRepository;import java.util.List;
public interface AppNotificationRepository extends MongoRepository<AppNotification,String>{List<AppNotification> findByRecipientEmailOrderByCreatedAtDesc(String email);}
