# Form & Field

A responsive clothing storefront and admin portal built with React, TypeScript, Vite, and Tailwind CSS. It connects to the Spring Boot shop API and supports light, dark, and system themes.

## Features

- **Storefront** — browse products, check stock, manage a shopping bag, and try simulated checkout locally.
- **Customer accounts** — register, sign in, edit profiles, change passwords, view orders, and cancel eligible unpaid orders.
- **Administration** — view dashboard statistics, manage products and inventory, and browse read-only order and payment records.

## Local setup

Use Node.js 24 and npm. Start the Spring Boot backend with PostgreSQL and Redis on port 8080, then run:

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to Spring. Use a backend-provisioned ADMIN account for `/admin`.

Change your password at `/account/profile`, then sign in again with the new password.

For local checkout, set `VITE_LOCAL_PAYMENT_ENABLED=true` in `.env.local` and restart Vite. `CARD` simulates approval, `FAIL_CARD` a decline, and `TIMEOUT` gateway unavailability.

## Checks

```sh
npm run typecheck
npm test
npm run build
```

Contract tests use stubbed API responses. The production bundle is written to `dist/`.

## Docker deployment

```sh
docker build -t form-field-frontend .
```

Run the image on the private network shared with Spring and set `BACKEND_UPSTREAM` to the Spring service address. It defaults to `backend:8080`. Nginx serves the frontend, supports direct navigation to nested routes, and forwards `/api/` to Spring. Put an HTTPS ingress in front of Nginx for cloud deployment.

Public payments and production replay remain gated pending HTTPS checkout verification.
