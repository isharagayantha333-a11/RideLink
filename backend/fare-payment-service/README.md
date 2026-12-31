# RideLink Fare & Payment Service

Service 4: fare estimation, final fare/payment recording, payment status and receipt retrieval.

Java 21 + Spring Boot + MongoDB + Swagger/OpenAPI.

Fare rule: LKR 150 base + LKR 80 per km.

Port: 8084
Swagger: http://localhost:8084/swagger-ui.html

Endpoints:
- POST /api/fare/estimate
- POST /api/fare/payments
- GET /api/fare/payments/{id}
- GET /api/fare/payments/ride/{rideId}

Payments are simulated; no real payment gateway is used.
