# SmartExpanse

[![CI](https://github.com/aryankumarofficial/smart-expense/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/aryankumarofficial/smart-expense/actions/workflows/ci.yml)

SmartExpanse tracks shared expenses, member balances, and repayments. Each signed-in owner manages their own groups and ledger participants.

## Quick start with Docker Compose (recommended)

Start Docker with Compose v2 or later, then run these commands in PowerShell to clone the repository’s default branch and start the app.

```powershell
git clone https://github.com/aryankumarofficial/smart-expense.git
cd smart-expense
docker run --rm node:24-bookworm-slim node -e "console.log('SESSION_SECRET=' + require('node:crypto').randomBytes(32).toString('hex'))" | Set-Content -Encoding ascii .env.full
docker compose --env-file .env.full -f compose.full.yaml up --build --wait
```

In a POSIX shell, replace the `.env.full` generation line with this command.

```sh
docker run --rm node:24-bookworm-slim node -e "console.log('SESSION_SECRET=' + require('node:crypto').randomBytes(32).toString('hex'))" > .env.full
```

Once Compose reports the services healthy, open [SmartExpanse](http://127.0.0.1:8080), create a test account, and sign in. Nginx serves the app and proxies `/api` on the same origin. Express and MongoDB stay on an internal network. Compose sets `ALLOW_INSECURE_LOCAL_COOKIE=true` for loopback HTTP.

Reuse `.env.full` on later starts. This command stops the stack and keeps the MongoDB data.

```sh
docker compose --env-file .env.full -f compose.full.yaml down
```

## Native development (alternative)

Use the same checkout with Node.js 24, pnpm 11.24.0, and MongoDB. The commands use Corepack. If you already have pnpm 11.24.0, use `pnpm` directly.

If you need a local MongoDB instance, start the bundled one from the repository root. Repeat the ping until it returns `1`.

```sh
docker compose up -d mongo
docker compose exec -T mongo mongosh --quiet --eval 'db.adminCommand({ ping: 1 }).ok'
```

Copy the environment template once from the repository root.

```sh
cp server/.env.example server/.env
```

In PowerShell, use `Copy-Item server/.env.example server/.env` instead.

The [environment template](server/.env.example) uses MongoDB on port `27018` and serves the API on port `4000`. If you use an existing MongoDB instance, update `MONGODB_URI` in `server/.env`.

Generate a session secret and write it directly to the ignored `server/.env` file. The command works in PowerShell and POSIX shells.

```sh
node -e "const fs = require('node:fs'); const path = 'server/.env'; const env = fs.readFileSync(path, 'utf8'); const secret = require('node:crypto').randomBytes(32).toString('hex'); fs.writeFileSync(path, env.replace(/^SESSION_SECRET=.*$/m, 'SESSION_SECRET=' + secret))"
```

In the first terminal, start the API from the repository root.

```sh
cd server
corepack pnpm@11.24.0 install --frozen-lockfile
corepack pnpm@11.24.0 dev
```

Open [the API health endpoint](http://127.0.0.1:4000/health). A ready API returns `{"status":"OK"}`.

In a second terminal, start the client from the repository root.

```sh
cd client
corepack pnpm@11.24.0 install --frozen-lockfile
SMARTEXPANSE_API_TARGET=http://127.0.0.1:4000 corepack pnpm@11.24.0 dev --host 127.0.0.1 --port 5173 --strictPort
```

On PowerShell, set the proxy target and start Vite with these commands after installing dependencies.

```powershell
$env:SMARTEXPANSE_API_TARGET = 'http://127.0.0.1:4000'
corepack pnpm@11.24.0 dev --host 127.0.0.1 --port 5173 --strictPort
```

Open [SmartExpanse locally](http://127.0.0.1:5173). Vite forwards `/api` requests to Express so the browser can use the local session cookie.

## Tech Stack

- React and Vite for the client.
- Node.js and Express for the API, Mongoose for MongoDB access, and connect-mongo for sessions.
- Docker Compose and Nginx for the full-stack local setup.

## Walkthrough

1. Register with a synthetic test account, then sign in. Select **Create group**, enter **Goa trip**, and use **Rename group** on the ledger to change it to **Weekend in Goa**.
2. Use **Add member** to add **Asha**, **Bharat**, and **Charu**. Under **Members**, choose **Rename** on Bharat’s row and save **Bharat Rao**.
3. Add **Beachside dinner** for **₹900**, paid by **Asha**. Choose **Equally** and include all three members. **Group spending** shows **₹900**, and Asha’s row shows **₹900 Paid**, **₹300 Share**, and **+₹600 Net**.
4. Under **Who owes whom**, choose **Record** on the Bharat Rao to Asha row. Change the amount to **₹100** and save. It appears in **Repayment history**.
5. Choose **Archive** on Charu’s row and confirm. Charu remains in the original dinner split and in **Members** with an **Archived** label. Edit the dinner amount to **₹600** and keep all three members in its split. The recorded repayment stays in history.
6. Add **Airport taxi** for **₹240**, paid by **Bharat Rao**. Choose **Exact amounts** and enter **₹140** for Asha and **₹100** for Bharat Rao. The new expense form offers only the two active members.
7. Expand the dinner split to match the screenshots. **Group spending** is **₹840**. The **Members** panel shows each participant’s **Paid**, **Share**, and **Net** amounts. Asha’s net is **+₹160**, Bharat Rao’s is **+₹40**, and Charu’s is **−₹200**. Charu remains available in repayment forms, so either outstanding payment can be recorded from **Who owes whom**.

## Screenshots

[Desktop ledger](docs/screenshots/smartexpanse-desktop.png) · [Mobile ledger](docs/screenshots/smartexpanse-mobile.png)

Both screenshots use synthetic data from the walkthrough.

## Core features

- Exact-amount splits alongside equal splits. The shares in an exact split must add up to the expense amount.
- Editing and deleting saved expenses from the ledger. Recorded repayments remain in the repayment history.
- Expense history with description search, a payer filter, and pagination.
- Suggested repayments based on current net balances. **Record** pre-fills the sender, recipient, and suggested amount.

## Checks

From `server`, run `corepack pnpm@11.24.0 exec node --test`. From `client`, run `corepack pnpm@11.24.0 lint`, `corepack pnpm@11.24.0 build`, and `corepack pnpm@11.24.0 exec node --test`.

The integration tests create synthetic accounts and ledger records. To include them, run this from `server` with an API backed by a disposable test database.

```sh
SMARTEXPANSE_TEST_API_URL=http://127.0.0.1:4000 corepack pnpm@11.24.0 exec node --test
```

In PowerShell, use `$env:SMARTEXPANSE_TEST_API_URL = 'http://127.0.0.1:4000'` before running the server test command.

## Author

Built and maintained by [Aryan Kumar on GitHub](https://github.com/aryankumarofficial).

## License

SmartExpanse is licensed under the [ISC License](LICENSE).
