# EBIKE Ride-Hailing Node backend

The backend runs on Node/Express with MySQL and supports customer, driver, and admin ride operations. The PHP files are legacy and are not part of the active application.

## Requirements

- Node.js 20 or newer
- MySQL/MariaDB with the existing `ebike_db` database and tables

## Run locally

From this folder:

```powershell
npm start

# Development mode:
# npm run dev
```

The frontend already points to `http://localhost:5000/api`, so no API URL change is needed.

For a fresh setup, run the single complete schema file `Database/ride_hailing_migration.sql` against MySQL/MariaDB. It includes the original EBIKE tables plus driver profiles, verification and availability, ride assignments, rejection history, and ratings. Back up an existing database before rerunning it.

Environment variables are `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `PORT`, `AUTH_SECRET`, and `APP_ORIGIN`. Set a strong `AUTH_SECRET` and a restricted `APP_ORIGIN` in any deployed environment.

The main workflows are:

- Customer: register/login, choose an EBIKE and driver, request/cancel rides, follow status, view receipts, and rate completed rides.
- Driver: register/login, wait for approval, go online, accept/reject requests, update ride status, manage profile, and view history.
- Admin: approve/suspend drivers, assign EBIKES, assign rides, monitor statuses, manage fleet, and view operational reports.
