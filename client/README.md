# Rento client

The client is a React application built with Vite. It includes public bike listings and detail pages, registration and login, customer bike and booking management, and an admin review dashboard.

## Local setup

```sh
npm install
cp .env.example .env.local
npm run dev
```

The Vite development server proxies `/api` to the backend at `http://localhost:5000`. Set `VITE_DEV_API_TARGET` in `.env.local` if the backend uses another local URL. Set `VITE_API_BASE_URL` only when the API base URL differs from `/api`.

The Axios client sends the session's bearer JWT to protected API routes. Registration creates a customer account; sign in after registering to receive a token.

## Checks

```sh
npm run lint
npm run build
```

For production builds, configure `VITE_API_BASE_URL` at build time. The template `.env.production.example` shows the separate-API-origin format; use `/api` when the frontend and API share an origin. See the [Rento project README](../README.md) for server setup, API overview, and deployment configuration.
