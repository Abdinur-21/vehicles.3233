# GIIRGIIR Transport

GIIRGIIR Transport is a private fleet-management portal built with Node.js. It uses SQLite locally and PostgreSQL when `DATABASE_URL` is configured. Use Node.js 22.13 or newer.

## Run locally

On the first start, create the owner account by entering a unique password of at least 12 characters:

```powershell
$securePassword = Read-Host "Choose the owner password" -AsSecureString
$env:GIIRGIIR_BOOTSTRAP_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
node server.js
Remove-Item Env:\GIIRGIIR_BOOTSTRAP_PASSWORD
```

Open <http://127.0.0.1:8765> and sign in as `owner`. The bootstrap password is used only when the database has no accounts. Keep it private; do not put it in source control. The server will refuse to start if a new database has no owner password configured.

Later starts do not need the bootstrap password. The owner can create manager and driver accounts and reset their passwords from **Account**. The account password can be changed there as well.

## Records and privacy

The local database is `data\giirgiir.sqlite`. The app creates its schema and seeds the 13 supplied vehicle/driver assignments and all 47 counties on first start. Seeding does not duplicate or overwrite existing vehicle and driver records. Back up the database before making changes.

The owner and manager can manage business records. Driver accounts are read-only and restricted to their own trips and currently assigned vehicle information; they do not receive business/financial records or uploaded trip documents. All `/api/*` data endpoints require an authenticated session except sign-in and session status. Passwords are scrypt-hashed; session cookies are HttpOnly and requests that change data require same-origin and CSRF checks.

Financial amounts are displayed in Kenyan shillings (KSh); this does not convert stored numeric values.

## Road routing

Manual road-distance entry is always available. To enable automatic road routing, configure a Google Routes API key in the server environment:

```powershell
$env:GOOGLE_MAPS_API_KEY = "your-server-side-key"
node server.js
```

The key is used only by the server and is not sent to the browser. Without a key, the trip form explains that automatic calculation is unavailable and does not substitute straight-line distance.

## Photos

Vehicle photo uploads are stored byte-for-byte; the application does not resize or replace uploaded files. The original photos for KDQ-890L and KDW-391G were not present in the project when this feature was implemented, so those records remain marked as needing their originals.

## Prepare a free Render and PostgreSQL deployment

The Render Blueprint is in `render.yaml`. It configures a free Node web service, a health check, manual deploys, and PostgreSQL storage supplied through `DATABASE_URL`. The app initializes its schema and baseline fleet/counties in the empty PostgreSQL database on first boot. It does not migrate the local SQLite database.

The existing `data\giirgiir.sqlite` working copy is excluded from the deployment source. PostgreSQL setup starts with fresh data and does not import it. Git history is left unchanged.

1. Use a **private** Git repository. Keep the local SQLite database and environment files out of the deployment source.
2. Create a free PostgreSQL project with a provider such as Supabase. Copy its PostgreSQL **session pooler** connection string and ensure it uses TLS (`sslmode=require`). Keep the connection string private.
3. In Render, create a free web service from the private repository using `vehicles/render.yaml` as the Blueprint file and `vehicles` as the root directory. The build command is `npm run check`; the start command is `npm start`. Do not add a disk.
4. Set `DATABASE_URL` to the PostgreSQL connection string and `GIIRGIIR_BOOTSTRAP_PASSWORD` to a new, unique password of at least 12 characters in Render's secret environment settings. Do not put either value in the repository or send secrets in chat. The Blueprint keeps automatic deploys disabled.
5. Deploy the service. The first boot creates the schema, seeds the baseline fleet and counties, and creates the owner account. Check the `/healthz` endpoint and sign in at the provided `onrender.com` address.
6. Confirm account access, English/Somali switching, and mobile layout. Create manager/driver accounts only for authorized staff, and keep a separate encrypted database backup.

Without `DATABASE_URL`, the app continues to use its local SQLite database. In production, PostgreSQL connection strings must enable TLS. The public service URL is reachable over the internet, but application records remain behind sign-in. Free-tier availability, quotas, and sleep/pausing behavior depend on the providers' current terms. No deployment has been made from this project.

## Checks

```powershell
npm run check
```
