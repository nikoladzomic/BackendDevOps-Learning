# TechGear

Portfolio project: an online shop with a Spring Boot REST API and a React frontend.
Payment is a demo (no real money). The focus is on engineering practice: separated
environments, database migrations, integration tests and CI.

**Live demo:** https://techgear.tail00078b.ts.net
(served from my own machine through Tailscale Funnel, so it is only up while the machine is on)

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|HTTPS| C[Caddy<br/>prod / staging]
    C --> N[nginx<br/>React SPA + /api proxy]
    N -->|/api| A[Spring Boot API]
    A --> M[(MySQL 8<br/>Flyway migrations)]
    A --> R[(Redis<br/>login rate limit)]
    A -->|email events| Q[[RabbitMQ]]
    Q --> E[Email consumer]
    E --> S[SMTP<br/>Mailpit in dev]
    A -->|chat, tool calling| G[Google Gemini API]
    U -.->|Sign in with Google| GI[Google Identity]
    A -.->|verifies ID token| GI
```

## Stack

- **Backend:** Java 21, Spring Boot 4, Spring Security (JWT + refresh cookie), JPA/Hibernate, Flyway, springdoc-openapi, bucket4j
- **Infrastructure:** MySQL 8, Redis, RabbitMQ (retry + dead-letter queue), nginx, Caddy, Docker Compose
- **Frontend:** React 19, Vite, TypeScript, Tailwind
- **Testing and CI:** JUnit + Mockito, Testcontainers (real MySQL and Redis), GitHub Actions, Dependabot

## Features

- Registration with email verification, login, refresh tokens, password reset
- Sign in with Google (ID token verified on the backend with Google public keys; new users are created as verified)
- Product catalog with search, filters and pagination
- Cart, demo checkout, order history, order status flow (Confirmed, Shipped, Delivered, Cancelled)
- Admin panel: products, categories, orders, users, audit log
- Atomic stock updates (no overselling under concurrent purchases)
- Login rate limiting per client IP, audit logging, role-based access
- AI shop assistant (Google Gemini free tier): product search and own-order status through tool calling, per-IP and daily limits. Do not enter personal data in the chat.
## Run locally (dev)

Requires Docker. Create a `.env` file in the project root:

```
DB_PASSWORD=localdev
JWT_SECRET=<at least 32 characters>
```

Then start the stack:

```
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| Mailpit (fake SMTP) | http://localhost:8025 |
| RabbitMQ UI | http://localhost:15672 (guest/guest) |

Dev starts with demo products and a local admin account (see `application.properties`, `app.admin.*`).

## Environments

| Environment | Compose files | Notes |
|---|---|---|
| dev | `docker-compose.yml` + `.dev.yml` | open ports, Swagger, Mailpit, demo data |
| staging | `docker-compose.yml` + `.prod.yml` + `.staging.yml` | Caddy HTTPS, internal-only DB/Redis/RabbitMQ, demo data |
| public demo | `docker-compose.yml` + `.prod.yml` + `.public.yml` | real SMTP, Google sign-in, AI chat, demo banner, served via Tailscale Funnel |
| prod | `docker-compose.yml` + `.prod.yml` | required secrets, no Swagger, no demo data; see `.env.prod.example` |

## Tests

```
./mvnw test      # unit tests, no Docker needed
./mvnw verify    # unit + integration tests (Testcontainers, needs Docker)
```

CI (`.github/workflows/ci.yml`) runs backend `verify`, frontend lint and build, and Docker image builds on every pull request.

## Deployment

Every merge to `main` runs CI first. When CI is green, the `Deploy` workflow builds the backend and frontend images,
pushes them to GitHub Container Registry (tagged with the commit SHA) and a self-hosted runner pulls them and
restarts the public demo with `docker compose`, then waits for the app to answer before it reports success.

## Configuration

Main environment variables (see `.env.prod.example`):

| Variable | Purpose |
|---|---|
| `DB_PASSWORD`, `JWT_SECRET` | database password, JWT signing secret (min. 32 characters) |
| `GOOGLE_CLIENT_ID` | enables the "Sign in with Google" button |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `CHAT_DAILY_LIMIT` | AI assistant and its daily request cap |
| `DEMO_MODE` | auto-verify new accounts (no email needed) |
| `DEMO_BANNER` | show the "no real payments" banner |
| `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | SMTP for verification and order emails |

Privacy policy of the demo: [/privacy.html](https://techgear.tail00078b.ts.net/privacy.html).

## Database

Schema is managed only by Flyway (`src/main/resources/db/migration`); Hibernate runs with `ddl-auto=validate`.
Applied migrations are never edited, changes go into a new version.

## Roadmap

- Screenshots
- Spring Boot 4.2 upgrade

## License

MIT, see [LICENSE](LICENSE).