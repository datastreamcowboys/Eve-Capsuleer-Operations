# Eve-Capsuleer-Operations
# Capsuleer Operations — installation

This source package contains the current dashboard: Ratting, Mining, PI diagrams, Industry, Projects, Fueling, and monthly Fueling Reports. It includes SQL migrations, the locked dependency list, and static EVE catalogs. It does not include account connections, saved projects/runs, inventory, database files, or credentials.

## 1. Requirements

- Node.js 22.13 or newer and npm (included with Node).
- Windows PowerShell, macOS Terminal, or a Linux shell.
- Internet access for dependency installation and EVE APIs.
- For live EVE data: your own EVE developer application and character authorization.

Extract the ZIP into a writable folder. Open a terminal in the extracted `Capsuleer-Operations-2026-11-27` folder (the folder containing package.json). Check `node --version` and `npm --version`.

## 2. Install and prepare local storage

Run these commands in order:

```text
npm run install:ci
node scripts/setup-local.mjs
node node_modules/wrangler/bin/wrangler.js d1 migrations apply DB --local --config wrangler.local.json --persist-to .wrangler/state
npm run dev -- --host 127.0.0.1
```

Accept Wrangler's confirmation to apply the included migrations if prompted. Do not generate replacement migrations. Keep the terminal open while using the dashboard. Open http://localhost:5173 and use the local sign-in if prompted. Local sign-in uses the development identity `seedy@sites.test`; this is not your EVE character. Demo mode is available without connecting EVE. Stop the server with Ctrl+C.

`setup-local.mjs` creates a fresh .env and encryption key only when .env does not exist. It never overwrites an existing key. Local data is stored under .wrangler/state. Do not share that directory or .env.

## 3. Connect live EVE data

At https://developers.eveonline.com/applications create your own application using Authentication & API Access. For local development, set the callback exactly to:

```text
http://localhost:5173/api/eve/callback
```

Use localhost consistently, not 127.0.0.1 in the browser. The callback must match the application configuration character for character. The callback's state cookie is Secure; modern browsers treat localhost specially. If your browser or EVE application configuration rejects local HTTP OAuth, use the HTTPS Sites deployment below rather than disabling cookie security.

Enable these scopes in your EVE application:

```text
esi-wallet.read_character_wallet.v1
esi-planets.manage_planets.v1
esi-industry.read_character_jobs.v1
esi-assets.read_assets.v1
esi-characters.read_blueprints.v1
esi-fleets.read_fleet.v1
esi-industry.read_character_mining.v1
```

For player-owned station names, also enable:

```text
esi-universe.read_structures.v1
```

In the dashboard, open Manage characters / Connection settings, save your own Client ID and Secret Key, then authorize each character. For structure names choose **Connect with structure names**. The character must have access to the structure. Choose View my data, then Refresh EVE data. In Projects, refresh inventory separately to load assets, blueprints, and location names.

APP_ORIGIN in .env must match the browser origin with no trailing slash. Restart the development server after editing .env. Keep TOKEN_ENCRYPTION_KEY unchanged: changing it makes stored EVE credentials unreadable.

## 4. Build and checks

```text
node node_modules/typescript/bin/tsc --noEmit
npm run build
node --experimental-strip-types --test lib/locations.test.ts lib/pi-flow.test.ts lib/fueling.test.ts
```

The production output is under dist. A successful build does not set up production authentication or hosting. Use `npm run dev` for local development; the `npm start` Worker preview does not provide the Vite local-sign-in middleware.

## 5. Deploy a new private copy through Sites

Open this extracted folder in Codex with the Sites plugin. Ask it to register and publish this source as a **new private Site**, provision the D1 binding named DB, and apply the included drizzle migrations. The original Site ID has deliberately been removed from .openai/hosting.json so a recipient does not publish over the original dashboard. Let Sites create and persist the new ID and source repository.

Configure these runtime values for the new Site:

- APP_ORIGIN: the exact HTTPS origin Sites assigns to the new deployment.
- TOKEN_ENCRYPTION_KEY: a new, permanent secret containing 32 random bytes encoded as base64. Keep a private backup. Generate it locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"` and enter it as a secret runtime setting; never commit it.
- EVE_CLIENT_ID: your application's public Client ID (the dashboard also stores your application configuration when saved through its settings).

Set your EVE application's callback to `<APP_ORIGIN>/api/eve/callback`, then connect characters from that new Site. New installations begin empty. Publishing this source does not transfer the original owner's records or connections.

### Hosting elsewhere

This is a Cloudflare Workers/D1 application, not static HTML and not a turnkey VPS or ordinary Node web server. Production identity currently trusts Sites-provided authenticated-user headers. Independent hosting requires a real authentication integration and an ingress that strips untrusted identity headers, plus D1 provisioning, migration deployment, secrets, and HTTPS. Do not expose the development server or deploy the Worker publicly without replacing that authentication boundary. EVE OAuth connects characters; it is not a replacement for dashboard user authentication.

## 6. Operation and troubleshooting

- Automatic refresh runs about every 15 minutes while the page is open; browser suspension and EVE caching can delay it. This is not a background server scheduler. Snapshot refreshes have a five-minute reuse window.
- PI charts use inventory snapshots and configured recipe capacity, not measured production. Amber inputs indicate under six estimated hours of connected stock. Catalogs in this package are dated September 23, 2026.
- A station shown as name unavailable may need structure-read authorization, docking access, or another inventory/data refresh. The ID remains a fallback so you can identify it.
- Fuel use is manually recorded. Fleet member import does not measure jump fuel consumption.
- Redirect mismatch: compare APP_ORIGIN and the complete callback registered in EVE. Restart the server after a configuration edit and begin a fresh login.
- Missing tables: stop the server and rerun the local migration command from step 2, in this same folder and with the same persistence path.
- Port 5173 occupied: stop the other server. If you change the port, change APP_ORIGIN and the EVE callback together.
- Decryption errors after changing the key: restore the original key from backup; do not repeatedly generate new keys.

## 7. Backups and redistribution

For a local backup, stop the server and securely back up .env and .wrangler/state together. Hosted Sites backups require its database export/backup facilities plus the encryption key; the source ZIP is not a data backup.

For redistribution, send this clean source ZIP. Never include .env, .dev.vars, .wrangler, .sites-runtime, node_modules, Git credentials, or exported user data. Keep bundled third-party license notices. No blanket license for the application is granted by this package; arrange any redistribution rights with its owner. EVE Online names and data belong to CCP and their use remains subject to CCP's applicable terms.

