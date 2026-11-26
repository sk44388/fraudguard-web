# FraudGuard web app

The web front end of FraudGuard. It checks text messages, one-time codes, links, UPI payments, photos, videos and social profiles for signs of fraud, and shows the risk, the reasons and what to do next.

This repository is the front end only. Checks, accounts and history come from the FraudGuard API, which isn't included here.

## Run it

Needs Node 20 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173.

Without an API running, the app opens on the sign-in page and shows "Can't reach FraudGuard" until it can connect.

## Point it at an API

For local development, the dev server forwards `/api` to the address in `FG_API`:

```
# PowerShell
$env:FG_API="https://your-api.example"; npm run dev
# macOS or Linux
FG_API=https://your-api.example npm run dev
```

For a production build, copy `apps/web/.env.example` to `apps/web/.env` and fill it in, then run `npm run build`. The site is written to `apps/web/dist`. Serving the site and the API from the same domain works best, because sign-in uses a secure cookie.

## Layout

- `apps/web` React app (Vite, React Router, TanStack Query)
- `packages/schemas` request and result types shared with the API
- `packages/api-client` typed client for the API
- `packages/tokens` colours and fonts
