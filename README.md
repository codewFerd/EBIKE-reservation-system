# EBIKE Reservation System

React + Vite frontend with a native PHP REST API, PDO, and MySQL/MariaDB.

## Requirements

- XAMPP with Apache, MySQL/MariaDB, PHP 8.2+, and the `pdo_mysql` extension
- Node.js 20+ and npm for the React frontend

## Database

Start Apache and MySQL in XAMPP. Create or select the existing `ebike_db` database in phpMyAdmin. The project includes `backend/Database/ride_hailing_migration.sql` for schema setup, but do not run it against a database containing records unless you have reviewed and backed up the database first.

## Backend configuration

Copy `backend/.env.example` to `backend/.env` and configure the database connection. Set a random `AUTH_SECRET` with at least 32 characters. Never commit `backend/.env`.

## Start the PHP API

```powershell
cd backend
.\start-php.ps1
```

The API runs at `http://localhost:5000`.

## Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5174`. Vite proxies `/api` requests to the PHP API on port 5000.

## Checks

```powershell
php -l backend\index.php
php -l backend\src\bootstrap.php
php -l backend\src\routes.php
cd frontend
npm run build
```

The backend runtime is PHP. Do not start `backend/server.js`; Node.js is used only by the React/Vite frontend.
