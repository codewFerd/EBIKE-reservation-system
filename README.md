# EBIKE Reservation System

EBIKE ride reservation platform with:

- React 19 + Vite frontend
- Native PHP 8.2 REST API
- PDO with MySQL/MariaDB
- Customer, Driver, and Admin roles
- Ride requests, driver assignment, status updates, ratings, payments, reports, and fleet management

The backend runtime is PHP. Node.js is used only to install and run the React/Vite frontend.

## Required software

Install these on the new computer:

- XAMPP with PHP 8.2+, MySQL/MariaDB, and the PDO MySQL extension
- Node.js 20+ and npm
- Git

The project was verified with PHP 8.2.12, MariaDB 10.4.32, Node.js 24.21.0, and npm 12.2.1. Newer compatible versions should work, but PHP must have `pdo_mysql` enabled.

Apache is optional for the documented development workflow. The supplied script uses PHP's built-in server. Apache can be used later with a configured virtual host.

## Clone the project

```powershell
git clone https://github.com/codewFerd/EBIKE-reservation-system.git
cd EBIKE-reservation-system
```

## Database setup

1. Open XAMPP Control Panel.
2. Start MySQL.
3. Open phpMyAdmin at `http://localhost/phpmyadmin`.
4. For a new empty installation, import `backend/Database/ride_hailing_migration.sql`.
5. Confirm that the `ebike_db` database contains `users`, `drivers`, `vehicles`, `reservations`, `payments`, `ride_driver_rejections`, and `ride_ratings`.

The SQL file creates the `ebike_db` database, creates the tables, adds ride-hailing columns, and contains sample vehicle, user, and reservation inserts. Use it for a fresh database only. Do not import it into an existing database without a backup and a schema review because it contains `ALTER TABLE`, updates, and sample records.

The application does not reset or recreate the database at runtime.

## Backend configuration

Create the local PHP configuration file:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend/.env`:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=ebike_db
DB_USER=root
DB_PASSWORD=
AUTH_SECRET=replace-with-a-random-secret-at-least-32-characters-long
APP_ORIGIN=http://localhost:5174
```

Use the MySQL username and password configured in XAMPP. Set `AUTH_SECRET` to a private random value with at least 32 characters. Never commit `backend/.env`.

To confirm that PHP can use PDO MySQL:

```powershell
php -m | Select-String pdo_mysql
```

The command must show `pdo_mysql`.

## Install frontend dependencies

```powershell
cd frontend
npm install
```

`frontend/package-lock.json` is included, so `npm install` uses the project’s locked dependency tree.

## Start the application

Open two terminals.

Terminal 1, PHP API:

```powershell
cd backend
.\start-php.ps1
```

The API runs at `http://127.0.0.1:5000`.

Terminal 2, React frontend:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5174`.

The Vite configuration proxies `/api` requests to the PHP API at `127.0.0.1:5000`. Start PHP before testing login or reservation features.

## Access from a phone on the same network

Start Vite with a network host:

```powershell
cd frontend
npm run dev -- --host 0.0.0.0
```

Find the computer’s local IPv4 address with `ipconfig`, then open `http://COMPUTER_IP:5174` on the phone. Allow Node/Vite through Windows Firewall if the phone cannot connect. The browser calls Vite, and Vite forwards API requests to PHP on the computer.

## Verification commands

From the project root:

```powershell
php -l backend\index.php
php -l backend\src\bootstrap.php
php -l backend\src\routes.php
```

From `frontend`:

```powershell
npm run lint
npm run build
```

With PHP and MySQL running:

```powershell
curl.exe -i http://127.0.0.1:5000/api/health
```

Expected result: HTTP `200` and a JSON message confirming the backend and MySQL connection.

## Troubleshooting

### `PHP was not found`

Install XAMPP or PHP, then confirm that `C:\xampp\php\php.exe` exists. The startup script checks the system `php` command first and then the standard XAMPP path.

### `could not find driver` or database connection errors

Enable the `pdo_mysql` extension in the PHP configuration used by XAMPP. Check `backend/.env`, confirm MySQL is running, and verify the database name, username, password, host, and port.

### `Address already in use`

Port 5000 is already occupied. Stop the other backend process before starting PHP. The Vite proxy currently targets port 5000, so changing the backend port also requires changing `frontend/vite.config.js`.

### The frontend loads but API requests fail

Confirm the PHP server is running, then open `http://127.0.0.1:5000/api/health`. Check that the PHP server was started through `backend/start-php.ps1`, which sets the correct working directory for `router.php`.

### A previous account appears on the phone

The frontend stores the current session in browser session storage and validates it with `/api/auth/me` when it starts. Use logout or clear site data once if an old browser session remains.

### Phone cannot open the site

Use the computer’s LAN IPv4 address, ensure both devices are on the same network, start Vite with `--host 0.0.0.0`, and allow the Vite port 5174 through Windows Firewall.

### Database import warnings or duplicate records

The SQL file is intended for a fresh database and includes sample inserts. Do not rerun it on an existing database. Back up existing data and review the schema before applying any changes.

## Manual setup still required

- Install XAMPP, Node.js, npm, and Git on the new computer.
- Start MySQL manually through XAMPP.
- Import the SQL file into a fresh database, or safely prepare an existing database separately.
- Create `backend/.env` from `.env.example` and set local credentials and a private `AUTH_SECRET`.
- Install frontend dependencies with `npm install`.
- Start the PHP backend and Vite frontend in separate terminals.
- Create or verify at least one local Admin account through the project’s approved database setup process; the SQL file’s sample users may not cover every role.
