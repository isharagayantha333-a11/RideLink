# RideLink security and feature test plan

> These are test instructions, not a claim that a penetration test has been completed. The build/test environment used to prepare this archive could not download Maven or the platform-specific Vite native binding. Run the checks on the Windows development machine before relying on the result.

## 1. Build and health

1. Copy `.env.example` to `.env`, set unique `JWT_SECRET` and `INTERNAL_SERVICE_KEY`, and start Docker Desktop.
2. Run `START-RIDELINK.bat`.
3. Run `scripts\test-ridelink.ps1` from PowerShell. All four `/actuator/health` endpoints should return `UP`; unauthenticated business endpoints should return 401/403.
4. Run `mvnw.cmd clean test` in each backend service folder (or `mvn clean test` with Maven installed).
5. Run `npm ci` and `npm run build` in `frontend`.

## 2. Registration and role boundaries

- Register one Passenger, one Driver and one Vehicle Owner using the login page.
- Verify public registration cannot create `SUPER_ADMIN`, `ACCOUNT_ADMIN`, `RIDE_ADMIN`, `DRIVER_VEHICLE_ADMIN` or `FARE_PAYMENT_ADMIN`.
- Log in as each role and confirm only its navigation items and APIs are available.
- Try to access another Passenger's ride by changing the ride ID or passenger email in the URL; expect 403.
- Try to update another Driver's GPS location; expect 403. Call internal nearest/location/availability endpoints without the `X-Internal-Service-Key`; expect 403.
- Try to mark another user's notification as read; expect 403.
- Verify admin accounts cannot be changed by non-Super Admin roles.

## 3. Vehicle owner and documents

1. Register a Vehicle Owner. Submit owner name/phone from the Documents page.
2. As Driver & Vehicle Admin, open Verification and approve the owner.
3. As the owner, submit a vehicle and upload PDF/JPG/PNG documents.
4. Confirm files are written under `RIDELINK_UPLOAD_DIR`, not `frontend/public` or `frontend/src`.
5. Verify 11 MB files and unsupported MIME types are rejected.
6. As admin, download and approve/reject documents and vehicles. As a different owner, attempt download; expect 403.

## 4. GPS, assignment and ride lifecycle

1. Create a Driver account and an admin Driver record using the same email; leave `accountId` blank so the service links it to the email. Link a verified vehicle if owner earnings are being tested.
2. Log in as Driver, open GPS Location, grant browser location permission and start updates.
3. Confirm `/api/platform/drivers/nearest` returns the driver only while status is AVAILABLE and the location is less than two minutes old.
4. As Passenger, create a ride with pickup, destination and distance estimate.
5. Use the nearest-driver button. Confirm the ride becomes ASSIGNED and the driver becomes ON_RIDE.
6. As Driver, accept, start and complete the ride. Confirm the driver returns to AVAILABLE.
7. As Passenger, open Track and verify the map refreshes the assigned driver's location.

## 5. Payments, earnings and reviews

1. Configure Stripe test secret and webhook secret. Use Stripe CLI to forward `checkout.session.completed` to port 8084.
2. Complete a ride with a fare estimate, choose Pay, and complete a Stripe test checkout.
3. Confirm payment remains PENDING until the signed webhook is received, then becomes PAID.
4. Confirm driver payout and platform commission use the configured 85/15 split. If the ride has a vehicle owner linked, check owner earnings.
5. Try an invalid or stale Stripe signature; expect 400 and no payment status change.
6. Rate a completed ride from the booking Passenger account. Try rating another Passenger's ride or rating twice; expect rejection.

## 6. Production blockers to resolve

- Add atomic driver claiming/locking to prevent simultaneous rides being assigned to one driver.
- Validate payment amount, ride ownership, driver and owner references across services before creating a payment.
- Add file magic-byte inspection, malware scanning, encryption-at-rest and private object storage.
- Add rate limiting, audit logs, secret rotation, TLS, centralized exception handling, dependency scanning, Testcontainers integration tests and a CI pipeline.
- Add a real email/SMS/push provider and background notification delivery.
- Conduct an independent penetration test and load test before deployment.
