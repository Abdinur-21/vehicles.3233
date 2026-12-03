# GIIRGIIR Transport

GIIRGIIR Transport is a private fleet-management portal built with Node.js and SQLite. It has no third-party runtime packages. Use Node.js 22.13 or newer.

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

## Prepare a private Render deployment

The Render Blueprint is in `render.yaml`. It configures one Node web service, a persistent SQLite disk at `/var/data`, a health check, and manual deploys. A persistent disk is not available on Render's free web-service plan; select and review the current paid service and disk pricing before continuing. SQLite must remain on one service instance.

1. Create a **private** Git repository and add this project. The `.gitignore` excludes the local SQLite database and environment files; never force-add either.
2. In Render, create a Blueprint from that private repository and review the settings from `render.yaml`. Leave automatic deploys disabled until you have verified the service.
3. Before the first deploy, set `GIIRGIIR_BOOTSTRAP_PASSWORD` in the Render dashboard to a new, unique password of at least 12 characters. Do not place the password in the repository or `render.yaml`.
4. Deploy the service. The first boot seeds the supplied fleet and counties onto the persistent disk and creates the owner account. Check the Render health check, then open the provided `onrender.com` address and sign in.
5. Confirm the fleet, account access, English/Somali switching, and mobile layout. Create manager/driver accounts only for authorized staff. Keep a separate encrypted database backup; a persistent disk is not a backup.

The public service URL is reachable over the internet, but application records remain behind sign-in. Do not share the owner password. No deployment has been made from this project.

## Checks

```powershell
npm run check
```
