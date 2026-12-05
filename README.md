# Form & Field — E-Commerce Frontend

A modern, responsive e-commerce web application built with React and TypeScript, providing a complete shopping experience and an administration dashboard.

**Live application:** [formandfield.dpdns.org](https://formandfield.dpdns.org)  
**Backend repository:** [shop-app-backend](https://github.com/AyoubGourstane04/shop-app-backend)

## Features

### Customer Experience

- Product catalog with search and filtering.
- Product details and shopping cart management.
- Customer registration and authentication.
- Guest and authenticated checkout.
- Simulated payment processing.
- Order tracking and purchase history.
- Profile and account security management.

### Administration

- Administration dashboard.
- Product creation, editing, publishing and archiving.
- Product image uploads to Cloudflare R2.
- Inventory management and stock adjustments.
- Order and payment monitoring.

### User Interface

- Responsive layouts for mobile, tablet and desktop.
- Light and dark themes.
- Reusable, typed React components.
- Form validation, loading states and error handling.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling and responsive design |
| Lucide React | Icons |
| Nginx | Static file serving and API reverse proxy |
| Docker | Containerization |
| Oracle Cloud Infrastructure | Cloud hosting |
| Cloudflare | DNS, HTTPS and CDN |

## Architecture

The frontend communicates with the Spring Boot REST API through a same-origin Nginx reverse proxy.

```text
Browser
   |
Cloudflare (HTTPS)
   |
OCI HTTPS Reverse Proxy
   |
Nginx
   |-------------------|
React Static Files    /api/
                       |
                  Spring Boot
```

Product images are delivered independently through Cloudflare R2 and its dedicated CDN domain.

## Getting Started

### Prerequisites

- Node.js 24
- npm
- Running Spring Boot backend

### Installation

```bash
git clone https://github.com/AyoubGourstane04/shop-app-frontend.git
cd shop-app-frontend
npm ci
npm run dev
```

The development server is available at:

`http://localhost:5173`

### Environment Configuration

Vite environment variables control application feature availability.

To enable simulated checkout during local development, create a `.env.local` file containing:

```dotenv
VITE_LOCAL_PAYMENT_ENABLED=true
```

Vite environment variables are injected at build time. Docker deployments configure these variables through build arguments.

Never store confidential credentials in frontend environment variables.

## Production Build

```bash
npm run build
npm run preview
```

The generated static files are available in the `dist/` directory.

## Docker Deployment

The frontend uses a multi-stage Docker build:

1. Node.js installs dependencies and compiles the React application.
2. Nginx serves the generated static files and proxies API requests to Spring Boot.

For full-stack deployment, clone both repositories as sibling directories and execute the following from the backend repository:

```bash
docker compose -f compose.full.yaml up -d --build
```

## Cloud Deployment

The application has been deployed on an Oracle Cloud Infrastructure ARM64 VM with:

- Docker Compose orchestration.
- Nginx reverse proxies.
- Cloudflare DNS and destination port mapping.
- Full (strict) HTTPS encryption.
- Cloudflare R2 object storage.
- CDN caching for uploaded product images.
- Container CPU and memory limits.

## Project Scope

Developed as an academic engineering project demonstrating modern frontend development, full-stack integration and cloud computing infrastructure.

All payment transactions are simulated.

## Author

**Ayoub Gourstane**

[GitHub](https://github.com/AyoubGourstane04)