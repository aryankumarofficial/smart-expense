# SmartExpanse

SmartExpanse is a local MERN app for tracking group expenses and repayments. Each account manages its own groups. Group members are ledger participants.

## Prerequisites

- Node.js 24 and pnpm 11.24.0. The commands below use Corepack to run that pnpm version.
- Docker Engine or Docker Desktop with Docker Compose v2 or later.
- A browser and local ports `27018` (MongoDB), `4000` (API), and `5173` (Vite).

## Run locally

From the repository root, start MongoDB:

```sh
docker compose up -d mongo
docker compose exec -T mongo mongosh --quiet --eval 'db.adminCommand({ ping: 1 }).ok'
```

The ping returns `1` once MongoDB is ready. Compose maps host port `27018` to container port `27017`. The URI in [`server/.env.example`](server/.env.example) uses the host port. MongoDB is the only Compose service needed for this run.

Create the local environment file. Run the copy command once in a fresh checkout.

```sh
cp server/.env.example server/.env
```

In PowerShell, use `Copy-Item server/.env.example server/.env` instead.

Generate a session secret and write it directly to the ignored `server/.env` file. The command works in PowerShell and POSIX shells.

```sh
node -e "const fs = require('node:fs'); const path = 'server/.env'; const env = fs.readFileSync(path, 'utf8'); const secret = require('node:crypto').randomBytes(32).toString('hex'); fs.writeFileSync(path, env.replace(/^SESSION_SECRET=.*$/m, 'SESSION_SECRET=' + secret))"
```

If pnpm 11.24.0 is already on your PATH, you can use `pnpm` in place of `corepack pnpm@11.24.0`.

In the first terminal, from the repository root:

```sh
cd server
corepack pnpm@11.24.0 install --frozen-lockfile
corepack pnpm@11.24.0 dev
```

Open [the API health endpoint](http://127.0.0.1:4000/health). A ready API returns `{"status":"OK"}`.

In a second terminal, from the repository root:

```sh
cd client
corepack pnpm@11.24.0 install --frozen-lockfile
SMARTEXPANSE_API_TARGET=http://127.0.0.1:4000 corepack pnpm@11.24.0 dev --host 127.0.0.1 --port 5173 --strictPort
```

On PowerShell, set the proxy target and start Vite with these commands after installing dependencies:

```powershell
$env:SMARTEXPANSE_API_TARGET = 'http://127.0.0.1:4000'
corepack pnpm@11.24.0 dev --host 127.0.0.1 --port 5173 --strictPort
```

Open [SmartExpanse locally](http://127.0.0.1:5173). Vite forwards `/api` requests to Express so the browser can use the local session cookie.

## Walkthrough

1. Register with a synthetic test account, then sign in.
2. Select **Create group** and name it **Weekend in Goa**. Add **Asha**, **Bharat**, and **Charu** using **Add member**.
3. Select **Add expense** and enter **Beachside dinner** for **₹900**, paid by **Asha**. Choose **Equally** and include all three members. The ledger shows **+₹600**, **−₹300**, and **−₹300**, respectively.
4. Under **Who owes whom**, choose **Record** on the Bharat-to-Asha row. Change the amount to **₹100**, then save. **Repayment history** shows the recorded ₹100. The remaining suggested payments are **Bharat → Asha ₹200** and **Charu → Asha ₹300**.
5. To reproduce the screenshots, edit the dinner expense to **₹600**. The recorded repayment stays in history. The net balances become **+₹300**, **−₹100**, and **−₹200**.

## Screenshots

[Desktop ledger](docs/screenshots/smartexpanse-desktop.png) · [Mobile ledger](docs/screenshots/smartexpanse-mobile.png)

Both screenshots use synthetic data from the walkthrough.

## Assessment coverage

| Requirement | What the current UI exposes | Gaps |
| --- | --- | --- |
| Group management | Create, list, open, and rename groups. | Group archive and deletion are unavailable. |
| Member management | Add, rename, and archive participants. Archived participants stay in ledger history and can still take part in repayments. | Participants do not receive group access. |
| Group and individual expense summaries | Group spending across saved expenses, Paid, Share, and Net per member, and expense and repayment history. | — |

## Checks

From `server`, run `corepack pnpm@11.24.0 exec node --test`. From `client`, run `corepack pnpm@11.24.0 lint`, `corepack pnpm@11.24.0 build`, and `corepack pnpm@11.24.0 exec node --test`.

For the group management integration test, set `SMARTEXPANSE_TEST_API_URL` to the origin of a running API backed by a disposable test database, then run the server tests. The test creates synthetic accounts and ledger records.
