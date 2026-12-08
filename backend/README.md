# EBIKE Node backend

The backend runs on Node/Express and keeps the existing `/api` contract used by the React frontend. The PHP files are retained as legacy files but are no longer the package entry point.

## Requirements

- Node.js 20 or newer
- MySQL with the existing `ebike_db` database and tables

## Run locally

From this folder:

```powershell
npm start

# Development mode:
# npm run dev
```

The frontend already points to `http://localhost:5000/api`, so no API URL change is needed.

Optional database environment variables are `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `PORT`, and `AUTH_SECRET`. Defaults are `127.0.0.1`, `3306`, `ebike_db`, `root`, an empty password, `5000`, and a development-only token secret. Set `AUTH_SECRET` in any deployed environment.
