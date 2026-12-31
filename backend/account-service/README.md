# RideLink Account Service

Account Service is Microservice 1 of the RideLink backend assignment.

## Responsibilities

- Passenger and driver account registration
- Login and JWT token issuance
- Role management
- Profile viewing and updating
- Account status management

## Technology

- Java 21
- Spring Boot
- Spring Web
- Spring Data MongoDB
- Spring Security
- JWT
- Bean Validation
- OpenAPI / Swagger UI
- Maven

## Requirements

- JDK 21
- MongoDB running locally, or a MongoDB connection URI
- Maven 3.9+ or Maven Wrapper

## Configuration

The service runs on port `8081`.

Default local MongoDB:
`mongodb://localhost:27017/ridelink_accounts`

Environment variables can be used:

```text
MONGODB_URI
MONGODB_DATABASE
JWT_SECRET
JWT_EXPIRATION_MS
```

Do not commit real secrets.

## Run

```powershell
.\mvnw.cmd spring-boot:run
```

or:

```powershell
mvn spring-boot:run
```

## Swagger

After starting the service:

`http://localhost:8081/swagger-ui.html`

OpenAPI JSON:

`http://localhost:8081/v3/api-docs`

## Main endpoints

### Public

`POST /api/auth/register`

Example:

```json
{
  "name": "Kamal Perera",
  "email": "kamal@gmail.com",
  "phone": "0771234567",
  "password": "password123",
  "role": "PASSENGER"
}
```

`POST /api/auth/login`

```json
{
  "email": "kamal@gmail.com",
  "password": "password123"
}
```

The login response contains a JWT token.

### Authenticated

`GET /api/accounts/{id}`

`PUT /api/accounts/{id}/profile`

### Admin

`PATCH /api/admin/accounts/{id}/status`

`PATCH /api/admin/accounts/{id}/role`

Admin endpoints require a JWT whose account role is `ADMIN`.

## Notes

This service owns only the account data. Other RideLink services should communicate with it through APIs rather than directly accessing this MongoDB database.
