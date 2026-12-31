# RideLink Ride Management Service

Service 3: ride request creation, driver assignment and ride lifecycle.

Java 21 + Spring Boot + MongoDB + Swagger/OpenAPI.

Port: 8083
Swagger: http://localhost:8083/swagger-ui.html

Endpoints:
- POST /api/rides
- GET /api/rides/{id}
- PATCH /api/rides/{id}/assign
- PATCH /api/rides/{id}/status
- GET /api/rides/passenger/{id}
- GET /api/rides/driver/{id}

Lifecycle:
REQUESTED -> ASSIGNED -> ACCEPTED -> IN_PROGRESS -> COMPLETED
Cancellation is allowed from REQUESTED, ASSIGNED and ACCEPTED.
