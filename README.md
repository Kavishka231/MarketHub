# MarketHub

MarketHub is a full-stack, multi-vendor marketplace built as a modular monolith. It is an internship-level portfolio project focused on clear role-based workflows, transactional correctness, practical security, automated testing, and straightforward deployment.

The application combines a Spring Boot API, a React client, PostgreSQL persistence, Flyway migrations, JWT authentication, local rate limiting, Docker Compose, recovery tooling, and continuous integration.

## Architecture

```text
React + TypeScript client
          |
          | JSON over HTTP with JWT authentication
          v
Spring Boot modular monolith
  auth | users | vendors | products | cart | orders | reviews | admin
          |
          v
PostgreSQL + Flyway migrations
```

The backend is a single deployable service organized by business module. Spring Security enforces customer, vendor, and administrator permissions. Checkout and cancellation use database transactions and row locking to preserve inventory consistency. The frontend uses route-level role protection and TanStack Query for server state.

## Implemented features

### Public and customer

- Customer registration, login, JWT session restoration, and protected routes
- Product browsing, search, filtering, sorting, pagination, category pages, vendor storefronts, and related products
- Product review and rating creation, editing, and deletion for eligible customers
- Customer profile and saved-address management
- Cart quantity management and availability validation
- Cash-on-delivery checkout with transactional stock updates
- Order history, order details, eligible cancellation, and stock restoration
- Wishlist management and customer account summary
- Vendor application submission and application-status display

### Vendor

- Administrator-reviewed vendor onboarding
- Vendor dashboard with product, order, and sales summaries
- Product creation, editing, stock management, and archiving
- Vendor-specific order listing and order details
- Controlled order-item status transitions

### Administrator

- Dashboard with user, vendor, product, order, and delivered-sales totals
- User inspection, filtering, enablement, and disablement
- Vendor application approval, rejection, and suspension
- Product inspection, filtering, and deactivation
- Order inspection and filtering
- Category creation, editing, activation, and deactivation
- Searchable audit logs and audit-log details
- Secure first-administrator bootstrap during application startup

### Platform

- PostgreSQL schema management through Flyway
- Database constraints, optimistic versioning, and query-path indexes
- In-process fixed-window rate limits for sensitive mutation endpoints
- Health, readiness, and build-information endpoints
- Docker images and Docker Compose orchestration
- Database backup, restore, and recovery-verification scripts
- GitHub Actions verification for backend, frontend, E2E, infrastructure, recovery, security scanning, and release artifacts

## Technology stack

- Backend: Java 17, Spring Boot 3, Spring Security, Spring Data JPA, Flyway, Maven
- Database: PostgreSQL 16; H2 for automated backend tests
- Frontend: React 18, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS
- Testing: JUnit, Spring Boot Test, Vitest, Testing Library, Playwright
- Operations: Docker Compose, PowerShell, GitHub Actions

## Prerequisites

- Java 17
- Maven 3.9+
- Node.js 22 and npm
- Docker with Docker Compose
- PowerShell 7 only for the scripts under `scripts/`

## Environment configuration

Create local environment files:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item frontend/.env.example frontend/.env.local
```

Never commit `.env` or `frontend/.env.local`. Replace the example development values before using a shared environment.

| Variable | Required | Purpose/default |
| --- | --- | --- |
| `JWT_SECRET` | Yes | Base64 key containing at least 32 decoded bytes |
| `DB_HOST` | No | PostgreSQL host; defaults to `localhost` |
| `DB_PORT` | No | Defaults to `5432` |
| `DB_NAME` | No | Defaults to `markethub` |
| `DB_USERNAME` | No | Defaults to `markethub` |
| `DB_PASSWORD` | Docker: yes | Direct startup defaults to `markethub`; Compose requires an explicit value |
| `ALLOWED_ORIGINS` | No | Comma-separated browser origins; direct startup defaults to `http://localhost:5173` |
| `JWT_EXPIRATION_MINUTES` | No | Defaults to `60` |
| `INITIAL_ADMIN_EMAIL` | No | One-time administrator bootstrap email |
| `INITIAL_ADMIN_PASSWORD` | No | One-time administrator bootstrap password |
| `VITE_API_BASE_URL` | Production build: yes | Browser-visible API base URL |
| `GIT_SHA`, `BUILD_TIME`, `APP_ENVIRONMENT` | No | Build metadata shown by the info endpoint |

## First administrator

Public registration always creates a customer. Administrator registration is not exposed through the API.

For the first application start, set both bootstrap variables:

```text
INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=replace-with-a-unique-password
```

The password must contain 12–72 characters with at least one letter and one digit. At startup, MarketHub creates an active administrator only when no administrator exists. It refuses to elevate an existing customer or vendor account. Later starts skip creation once an administrator exists.

After the first successful start and login, remove both variables from the environment. If only one variable is supplied or the values are invalid, startup fails with a configuration error instead of creating an insecure account.

## Local development

Start only PostgreSQL through Docker:

```bash
docker compose up -d database
```

Set `JWT_SECRET` and the database variables in the backend process environment, then start the API:

```bash
cd backend
mvn spring-boot:run
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:8080`.

Useful unauthenticated diagnostics:

- `GET http://localhost:8080/api/health`
- `GET http://localhost:8080/api/readiness`
- `GET http://localhost:8080/actuator/health`
- `GET http://localhost:8080/actuator/info`

## Docker Compose

After configuring `.env`, build and start the complete application:

```bash
docker compose up --build -d
docker compose ps
```

- Frontend: `http://localhost:3000`
- API: `http://localhost:8080`

Check readiness:

```bash
curl --fail http://localhost:8080/api/readiness
curl --fail http://localhost:3000/healthz
```

Stop containers without deleting database data:

```bash
docker compose down
```

To deliberately remove local database data, run `docker compose down --volumes` only when that data is no longer needed.

## Testing

Backend tests:

```bash
cd backend
mvn test
```

Frontend unit and integration tests:

```bash
cd frontend
npm ci
npm test -- --run
```

Production frontend build:

```bash
VITE_API_BASE_URL=https://api.example.invalid npm run build
```

PowerShell equivalent:

```powershell
$env:VITE_API_BASE_URL = "https://api.example.invalid"
npm run build
```

Browser tests:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

The Playwright configuration starts an isolated Vite server on `http://127.0.0.1:4173` and uses mocked API responses for deterministic public-discovery tests.

Infrastructure and recovery script validation:

```powershell
./scripts/validate-infrastructure.ps1
./scripts/test-database-recovery-tools.ps1
./scripts/test-release-tools.ps1
```

## Operational scripts

The `scripts/` directory contains explicit PowerShell commands for database backup, restore, disposable recovery verification, staging deployment, release manifests, and smoke testing. Review script parameters before running commands against a non-local database.

## Known limitations and future improvements

- Checkout supports cash on delivery only.
- Products use a single external image URL; file upload and image galleries are intentionally out of scope.
- The local rate limiter protects one application instance and is not intended for horizontally scaled deployments.
- Vendor store profile editing and customer password-change/reset flows are not implemented in the frontend.
- Email verification, notifications, returns, refunds, tax calculation, and shipping-provider integrations are not implemented.
- Playwright coverage focuses on public discovery; authenticated customer, vendor, and administrator browser journeys are covered primarily by frontend integration and backend workflow tests.
- No sample marketplace data is seeded automatically.

These limitations are deliberate to keep the project focused on a reliable marketplace core without introducing payment services, distributed infrastructure, or operational complexity that the current scope does not require.
