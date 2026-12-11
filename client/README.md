# SmartExpanse client

Run the existing Express API with MongoDB and a session secret. The Vite development server proxies `/api` to `http://127.0.0.1:3000` by default. Set `SMARTEXPANSE_API_TARGET` in the shell running Vite if the API uses a different local address. The browser makes same-origin requests and uses the API’s session cookie.

From `client`:

```sh
pnpm install
pnpm dev
```

Open the URL printed by Vite. Register, then sign in to create a group. Add participants before recording expenses.

Checks:

```sh
pnpm lint
pnpm build
pnpm exec node --test
```
