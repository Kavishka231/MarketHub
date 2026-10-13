# MarketHub

MarketHub is a full-stack, multi-vendor marketplace implemented as a modular monolith. It combines a Spring Boot API with a React client and includes PostgreSQL persistence, Redis-backed rate limiting, JWT authentication, role-based access control, operational monitoring, database recovery scripts, and CI verification.

## Implemented features

### Public and customer experience

- Customer registration, login, JWT session restoration, and role-protected routes
- Product browsing, search, filtering, sorting, pagination, category pages, vendor storefronts, and related products
- Product reviews and ratings, including create, update, and delete operations for eligible customers
- Cart quantity management, saved addresses during checkout, and cash-on-delivery checkout
- Order history, order details, eligible order cancellation, and stock restoration
- Wishlist management and a customer account summary

### Vendor experience

- Vendor application and profile retrieval through the API
- Vendor dashboard with product, order, and recent-page sales summaries
- Product listing, creation, editing, stock management, and archiving
- Vendor-specific order listing and details
- Controlled order-item status transitions

### Administrator experience

- Operational dashboard with user, vendor, product, order, and delivered-sales totals
- User inspection, filtering, enablement, and disablement
- Vendor application review, approval, rejection, and suspension
- Product inspection, filtering, and deactivation
- Order inspection and filtering
- Category creation, update, activation, and deactivation through the API
- Searchable audit logs and audit-log details

### Platform capabilities

- Flyway database migrations and database indexes for common query paths
- Redis-backed distributed rate limiting with a controlled fallback
- Health, readiness, build-information, and Prometheus endpoints
- Prometheus alert rules and a provisioned Grafana dashboard
- Docker images and Docker Compose orchestration
- PowerShell scripts for backup, restore, recovery verification, releases, deployment, and smoke testing
- GitHub Actions checks for backend, frontend, E2E, infrastructure, recovery, security scanning, and release artifacts

## Technology

- Backend: Java 17, Spring Boot 3, Spring Security, Spring Data JPA, PostgreSQL, Redis, Flyway, Maven
- Frontend: React 18, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS
- Testing: JUnit, Spring Boot Test, Vitest, Testing Library, Playwright
- Operations: Docker Compose, Prometheus, Grafana, GitHub Actions

## Prerequisites

For local development, install:

- Java 17 and Maven 3.9+
- Node.js 22 and npm
- Docker with Docker Compose (for PostgreSQL, Redis, or the complete stack)
- PowerShell 7 only when using the operational scripts in `scripts/`

## Environment configuration

Copy the example files before starting the relevant environment:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

The root `.env` is read by Docker Compose. Vite reads `frontend/.env.local`. Replace all development-only passwords and secrets before using a shared or deployed environment.

The backend reads these variables directly from its process environment:

| Variable | Required | Default or purpose |
| --- | --- | --- |
| `JWT_SECRET` | Yes | Base64-encoded key containing at least 32 decoded bytes |
| `DB_HOST` | No | `localhost` |
| `DB_PORT` | No | `5432` |
| `DB_NAME` | No | `markethub` |
| `DB_USERNAME` | No | `markethub` |
| `DB_PASSWORD` | No for direct local startup | `markethub`; required explicitly by Docker Compose |
| `REDIS_HOST` | No | `localhost` |
| `REDIS_PORT` | No | `6379` |
| `REDIS_PASSWORD` | No | Empty |
| `ALLOWED_ORIGINS` | No | `http://localhost:5173` for direct local startup |
| `JWT_EXPIRATION_MINUTES` | No | `60` |
| `GIT_SHA`, `BUILD_TIME`, `APP_ENVIRONMENT` | No | Runtime build metadata |

The frontend uses `VITE_API_BASE_URL`. Development defaults to `http://localhost:8080`; production builds require an absolute HTTP(S) value.

## Local development

Start PostgreSQL and Redis after creating the root `.env`:

```bash
docker compose up -d database redis
```

Export `JWT_SECRET` and any database overrides from `.env` into your shell, then start the API:

```bash
cd backend
mvn spring-boot:run
```

In another terminal, install and start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:8080`.

## Docker Compose

After copying `.env.example` to `.env`, build and start the application:

```bash
docker compose up --build -d
docker compose ps
```

The Docker frontend is available at `http://localhost:3000` and the API at `http://localhost:8080`.

Start the optional monitoring services with:

```bash
docker compose --profile monitoring up --build -d
```

Prometheus is exposed on `http://localhost:9090` and Grafana on `http://localhost:3001`.

Stop the stack without deleting persisted volumes:

```bash
docker compose --profile monitoring down
```

## Testing and builds

Run the backend test suite:

```bash
cd backend
mvn test
```

Run frontend unit and integration tests, then create a production build:

```bash
cd frontend
npm ci
npm test -- --run
VITE_API_BASE_URL=https://api.example.invalid npm run build
```

On PowerShell, set the build variable with:

```powershell
$env:VITE_API_BASE_URL = "https://api.example.invalid"
npm run build
```

Install the Playwright Chromium browser once and run the browser test:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

The Playwright configuration starts its own Vite development server on `http://127.0.0.1:4173`.

Validate the monitoring configuration and Docker Compose model from the repository root:

```powershell
./scripts/validate-infrastructure.ps1
docker compose --profile monitoring config --quiet
```

## Known limitations

- Checkout supports cash on delivery only; there is no online payment provider integration.
- Products accept a single image URL; image upload and multi-image galleries are not implemented.
- The frontend can select and create addresses during checkout, but it has no standalone address-management page.
- Vendor application and administrator category management are available through the API but do not have frontend management screens.
- Vendor store profile editing and customer profile/password management are not implemented in the frontend.
- The Playwright suite currently covers a single mocked public-discovery flow; broader browser-level customer, vendor, and administrator journeys remain to be added.
- No development users or administrator account are seeded automatically.

