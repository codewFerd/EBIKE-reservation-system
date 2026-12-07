# EBIKE PHP backend

The backend now runs on PHP and keeps the same API used by the React frontend.

## Requirements

- PHP 8.1 or newer
- PHP extensions: `pdo` and `pdo_mysql`
- MySQL with the existing `ebike_db` database and tables

## Run locally

From this folder:

```powershell
npm start

# Or directly, if php is on your PATH:
# php -S localhost:5000 router.php
```

The frontend already points to `http://localhost:5000/api`, so no API URL change is needed.

Optional database environment variables are `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. Defaults match the previous Node backend: `127.0.0.1`, `3306`, `ebike_db`, `root`, and an empty password.
