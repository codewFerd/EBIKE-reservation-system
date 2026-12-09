# EBIKE PHP backend

The backend runtime is a native PHP REST API using PDO and MySQL. Node.js is not used to run the backend.

## Requirements

- XAMPP Apache and MySQL/MariaDB
- PHP 8.2 or newer with `pdo_mysql`
- MySQL/MariaDB with the existing `ebike_db` database and tables

## Run locally

From this folder:

```powershell
.\start-php.ps1
```

The API runs at `http://localhost:5000`. The frontend already proxies `/api` to this port.

For a fresh setup, run the single complete schema file `Database/ride_hailing_migration.sql` against MySQL/MariaDB. It includes the original EBIKE tables plus driver profiles, verification and availability, ride assignments, rejection history, and ratings. Back up an existing database before rerunning it.

Copy `.env.example` to `.env` and set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `AUTH_SECRET`, and `APP_ORIGIN`. Set a random `AUTH_SECRET` with at least 32 characters.

The main workflows are:

- Customer: register/login, choose an EBIKE and driver, request/cancel rides, follow status, view receipts, and rate completed rides.
- Driver: register/login, wait for approval, go online, accept/reject requests, update ride status, manage profile, and view history.
- Admin: approve/suspend drivers, assign EBIKES, assign rides, monitor statuses, manage fleet, and view operational reports.

Do not run `node server.js` or `npm start` from this directory. Use `start-php.ps1` instead.
