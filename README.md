<<<<<<< HEAD
# RideLink — Smart Mobility Platform

## One-click startup (Windows)

Install Java JDK 21, Apache Maven, Node.js 20.19+ (or 22.12+), and Docker Desktop. Start Docker Desktop, then double-click `START-RIDELINK.bat` in the project root. The launcher starts MongoDB, installs frontend packages, and opens separate terminals for all four backend microservices and the React frontend. Keep those terminals open and visit `http://localhost:5173`. The first run requires internet access to download dependencies and the MongoDB image.

RideLink is a portfolio-oriented ride-hailing operations platform assembled from the four supplied backend service projects and the supplied React/Vite frontend. The four service boundaries are retained and the previously empty Driver & Vehicle service has been implemented with CRUD APIs.

## Architecture

| Service | Port | Database | Main responsibility |
|---|---:|---|---|
| Account Service | 8081 | `ridelink_accounts` | Registration, login, JWT, account/profile and admin account operations |
| Driver & Vehicle Service | 8082 | `ridelink_driver_vehicle` | Driver and vehicle records, availability, CRUD |
| Ride Management Service | 8083 | `ridelink_rides` | Ride requests, assignment, ride status lifecycle, passenger/driver history |
| Fare & Payment Service | 8084 | `ridelink_fare_payment` | Fare estimate, payment records and receipts |
| React frontend | 5173 | — | Operations dashboard and API-backed management screens |
| MongoDB | 27017 | Four logical DBs | Persistent service-owned data |

Each backend service owns a separate MongoDB database. This is a local development / portfolio baseline, not a claim of production-grade deployment. The original service APIs and models have been retained where possible; the Driver & Vehicle module has been added to the original starter project.

## Requirements

- JDK 21
- Maven 3.9+
- Node.js 20.19+ or 22.12+
- Docker Desktop (for MongoDB) or a local MongoDB 7 instance

## Run on Windows

1. Start MongoDB:
   ```powershell
   docker compose up -d mongodb
   ```
2. Open four terminals and run `mvn spring-boot:run` in each folder:
   - `backend/account-service` (8081)
   - `backend/driver-vehicle-service` (8082)
   - `backend/ride-management-service` (8083)
   - `backend/fare-payment-service` (8084)

   Or run `scripts/start-backend.ps1` from PowerShell. The script opens one terminal per service.
3. Start the frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

Swagger UI is available at `http://localhost:<port>/swagger-ui.html` for each service (subject to the service's OpenAPI configuration).

## Main API endpoints

### Account Service — `http://localhost:8081`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/accounts/{id}`
- `PUT /api/accounts/{id}/profile`
- `GET /api/admin/accounts` (ADMIN role)
- `PATCH /api/admin/accounts/{id}/status` (ADMIN role)
- `PATCH /api/admin/accounts/{id}/role` (ADMIN role)

Registration request example:
```json
{"name":"Demo Passenger","email":"passenger@example.com","phone":"0771234567","password":"ChangeMe123!","role":"PASSENGER"}
```
To create the first administrator, set these environment variables **before starting Account Service** (use a unique password and never commit it):
```powershell
$env:APP_ADMIN_NAME="RideLink Admin"
$env:APP_ADMIN_EMAIL="admin@example.com"
$env:APP_ADMIN_PHONE="0770000000"
$env:APP_ADMIN_PASSWORD="Use-A-Long-Unique-Password"
$env:JWT_SECRET="Use-A-Random-Secret-At-Least-32-Characters"
```
The bootstrap creates the admin only if that email does not already exist. Public registration rejects the `ADMIN` role.

Login request example:
```json
{"email":"passenger@example.com","password":"ChangeMe123!"}
```

### Driver & Vehicle Service — `http://localhost:8082`
- `GET/POST /api/drivers`
- `GET /api/drivers/available`
- `GET/PUT/DELETE /api/drivers/{id}`
- `GET/POST /api/vehicles`
- `GET/PUT/DELETE /api/vehicles/{id}`

Driver example:
```json
{"accountId":"ACCOUNT_ID","name":"Nimal Silva","email":"nimal@example.com","phone":"0771234567","licenseNumber":"B1234567","status":"AVAILABLE","rating":4.8}
```
Vehicle example:
```json
{"driverId":"DRIVER_ID","make":"Toyota","model":"Prius","vehicleNumber":"ABC-1234","type":"CAR","year":2022,"colour":"White","seats":4,"status":"ACTIVE"}
```

### Ride Management Service — `http://localhost:8083`
- `GET/POST /api/rides`
- `GET /api/rides/{id}`
- `PATCH /api/rides/{id}/assign`
- `PATCH /api/rides/{id}/status`
- `GET /api/rides/passenger/{id}`
- `GET /api/rides/driver/{id}`

Ride example:
```json
{"passengerId":"ACCOUNT_ID","pickup":"Colombo 07","destination":"Kandy"}
```

### Fare & Payment Service — `http://localhost:8084`
- `POST /api/fare/estimate`
- `GET/POST /api/fare/payments`
- `GET /api/fare/payments/{id}`
- `GET /api/fare/payments/ride/{rideId}`

Fare estimate example:
```json
{"pickup":"Colombo 07","destination":"Kandy","distanceKm":115}
```
Payment example:
```json
{"rideId":"RIDE_ID","amount":9350}
```

## Important implementation notes / known limitations

- All four backend services now include JWT verification filters and role-based route rules. This is a useful local baseline, but it has not undergone an independent penetration test or production security certification.
- Public registration supports `PASSENGER`, `DRIVER` and `VEHICLE_OWNER`; administrator roles are created only by Super Admin workflows.
- Stripe Checkout is integrated in test-mode capable form. Payments stay `PENDING` until a valid signed `checkout.session.completed` webhook is received. Configure Stripe test keys and a reachable webhook before testing payments.
- Ride management includes nearest-driver assignment using fresh GPS coordinates and a private internal service key for driver availability changes. It does not yet provide atomic distributed dispatch/locking under concurrent load.
- Document files are stored on a private local filesystem path, not public static assets. Production deployments should move to encrypted private object storage, scan files for malware and use signed download URLs.
- Google Maps and browser GPS require user consent and provider configuration.
- Notifications are persisted in-app notifications. Email/SMS/push delivery is not configured.
- CORS is restricted to local Vite development origins (`localhost:5173`, `127.0.0.1:5173`). Update it deliberately for a deployed frontend.
- No production TLS termination, API gateway, rate limiting, centralized audit logging, CI/CD, cloud deployment, or load/penetration testing is included.

## Suggested portfolio description

**RideLink — Microservices-based Ride Management Platform**
Built a React ride-hailing platform backed by four Spring Boot microservices for accounts, driver/fleet operations, ride lifecycle and fare/payment. Includes JWT role-based APIs, vehicle-owner onboarding and document review, GPS-based driver matching, live ride tracking, Stripe Checkout/webhooks, in-app notifications and ratings. Uses Java 21, Spring Boot, React, MongoDB and Docker Compose.

## Before publishing

1. Change the JWT secret and remove demo credentials / personal data.
2. Add JWT validation or an API gateway to every protected service.
3. Restrict public role registration and create a secure admin bootstrap.
4. Add cross-service validation (passenger, driver, vehicle, ride and payment references).
5. Add integration tests with Testcontainers, CI workflow, and deployment configuration.
6. Add screenshots and a short demo video; use Stripe test mode for payment demonstrations until the production account and compliance setup are approved.


# RideLink feature expansion (December 2026)

This branch adds the following API surfaces to the existing four-service platform:

## Added features

- `VEHICLE_OWNER` public account role.
- Vehicle-owner profile: `POST /api/platform/owners/register`, `GET /api/platform/owners/me`. Owners can submit vehicles with `POST /api/platform/owners/vehicles` after profile approval and list their fleet with `GET /api/platform/owners/vehicles/mine`; fleet admins verify with `PATCH /api/platform/owners/vehicles/{id}/verify?status=APPROVED|REJECTED|PENDING`.
- Secure vehicle document upload: `POST /api/platform/documents` (multipart: `documentType`, optional `vehicleId`, `file`). Supported types: PDF/JPG/PNG, max 10 MB. Files are stored in `RIDELINK_UPLOAD_DIR` (outside the public frontend directory); document metadata is stored in MongoDB. Owner or authorized fleet admin can download a document using `GET /api/platform/documents/{id}/download`.
- Document and owner verification endpoints for fleet admins: `GET /api/platform/documents`, `PATCH /api/platform/documents/{id}/verify?status=APPROVED|REJECTED|PENDING`, `GET /api/platform/owners`, `PATCH /api/platform/owners/{id}/verify?status=...`.
- Passenger live ride tracking: `GET /api/rides/{rideId}/tracking` checks ride ownership and polls the assigned driver location through the Driver & Vehicle Service. The dashboard refreshes the map every 5 seconds.
- Driver GPS location updates: `PATCH /api/platform/drivers/{driverId}/location` with `{"latitude":6.9271,"longitude":79.8617}`. A driver can update only their own profile (the Driver record `accountId` must equal the signed-in account email); fleet admins can update any. When an admin creates a Driver record without an explicit `accountId`, the service links it to the Driver record email automatically. That email must match the registered Driver account email; `/api/drivers/me` uses it to resolve driver ride history and status changes. Fresh locations expire from matching after 2 minutes.
- Nearest available driver lookup: `GET /api/platform/drivers/nearest?latitude=...&longitude=...`. Returns the 10 nearest available drivers with fresh GPS positions.
- Ride auto-assignment: `POST /api/rides/{rideId}/auto-assign?latitude=...&longitude=...`. It forwards the caller's JWT plus the private `INTERNAL_SERVICE_KEY` to Driver & Vehicle Service and assigns the nearest eligible driver. The internal key is also used to claim/release driver availability and protect direct GPS/nearest-driver service calls.
- Driver earnings: `GET /api/fare/earnings/{driverId}` (the driver identity is checked against `/api/drivers/me`); owner settlement summary: `GET /api/fare/earnings/owner/me`. Paid payments are split into an 85% provider/owner settlement share and 15% platform commission.
- Stripe Checkout integration: create a pending payment using `POST /api/fare/payments`, then call `POST /api/fare/payments/{paymentId}/checkout`. Stripe webhook endpoint: `POST /api/fare/webhooks/stripe` (configure webhook for `checkout.session.completed`). Payments remain pending until the signed webhook confirms completion.
- In-app notifications: `GET /api/platform/notifications`, admin/service notification creation with `POST /api/platform/notifications`, mark read with `PATCH /api/platform/notifications/{id}/read`.
- Ride rating/reviews: `POST /api/ratings` (only completed rides, 1–5 score, one review per ride); `GET /api/ratings/driver/{driverId}`.
- Google Maps pickup selector in the ride modal. It loads only when a browser-restricted Google Maps JavaScript API key is configured. Browser geolocation is also available.
- Registration screen supports Passenger, Driver and Vehicle Owner accounts.

## Configuration

Copy `.env.example` to `.env` and configure values before running. The existing startup scripts load environment variables from the shell; export the variables in PowerShell before running `START-RIDELINK.bat`, for example:

```powershell
$env:JWT_SECRET = 'replace-with-a-long-random-secret-at-least-32-characters'
$env:STRIPE_SECRET_KEY = 'sk_test_...'
$env:STRIPE_WEBHOOK_SECRET = 'whsec_...'
$env:VITE_GOOGLE_MAPS_API_KEY = 'your-restricted-browser-key'
$env:RIDELINK_UPLOAD_DIR = 'F:\RideLinkSecureUploads'
```

For Vite, put `VITE_GOOGLE_MAPS_API_KEY=...` in `frontend/.env` before starting the frontend (Vite environment variables are not read from the repository-root `.env` by default). Restrict the Google key to your local/deployed frontend origins and only the Maps JavaScript API. Enable billing in Google Cloud.

Configure a Stripe webhook to point to `http://localhost:8084/api/fare/webhooks/stripe` during local development (use Stripe CLI forwarding), subscribe to `checkout.session.completed`, and set `STRIPE_WEBHOOK_SECRET`. Use Stripe test credentials first. Never commit secrets or use live credentials during local testing.

## Important test notes / integration boundaries

- Google Maps requires a valid API key, enabled Maps JavaScript API and billing. Without it, the ride modal shows a configuration message and browser geolocation can still provide coordinates.
- Stripe Checkout requires test-mode credentials and a reachable webhook. A redirect to the success page alone does not mark a payment paid; only a valid signed webhook does.
- Live tracking is currently implemented as authenticated GPS position updates and fresh-location lookup/polling APIs; it is not a persistent WebSocket stream. A production mobile app should send updates periodically while a driver is on an active ride.
- Secure upload currently uses local filesystem storage. For multi-instance production deployment, move the storage adapter to private object storage (S3-compatible) with encryption, malware scanning, retention policy and signed downloads.
- Driver assignment is nearest-driver matching based on recent GPS coordinates and AVAILABLE status. Assignment marks the selected driver ON_RIDE; completion/cancellation releases them to AVAILABLE using the internal service key. Production dispatch should additionally use atomic database claims/locks and handle timeout/reassignment.
- Notification persistence and read status are implemented; email/SMS/push delivery requires provider credentials and a delivery worker.
- Driver earnings are calculated from paid payment records at a fixed 85/15 split. Configure the commercial commission rate and payout provider before production.
- This project has not been production-certified. Run the build and integration test steps below in the target Windows environment before using real customer data.

## Local build checks

From each backend service directory, run `mvn clean test` (the Driver & Vehicle service also includes `mvnw.cmd`). From `frontend`, run `npm ci` then `npm run build`. Start MongoDB first, then the four services, then Vite. Open each service's Swagger UI at ports 8081–8084 to exercise the APIs.
=======
# RideLink
RideLink is a smart ride-hailing platform featuring passenger and driver management, vehicle management, GPS-based driver matching, live tracking, fare estimation, payments, and reviews. Service 3 handles ride request creation, driver assignment, and ride lifecycle management. Built with Java 21, Spring Boot, MongoDB, and Swagger/OpenAPI.
>>>>>>> a4231ee73c386c3642b44547d7e65ca77f86f662
