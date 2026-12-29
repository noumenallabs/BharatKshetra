# Bharat Kshetra — The Living Temple Atlas

An evidence-governed sacred geography atlas platform preserving the distinction between epigraphical history, scholarly interpretation, living ritual, oral traditions, and practical visit planning across India's temple landscape.

## Technical Architecture

- **Web Application**: Next.js 16 (App Router), React 19, TypeScript strict mode, Tailwind CSS.
- **Data & Spatial Store**: PostgreSQL 17 + PostGIS 3.5 managed through Kysely typed query builder.
- **Background Processing**: Graphile Worker executing media derivatives, retention cleanups, search indexing, and freshness monitors.
- **Authentication & RBAC**: Auth.js with OIDC for administrative workbench access.
- **Observability**: OpenTelemetry structured traces and CloudWatch metrics.
- **Infrastructure**: Terraform provisioning ECS Fargate, Multi-AZ RDS, S3, and CloudFront in AWS Mumbai (`ap-south-1`).

---

## Local Development Setup

### Prerequisites

- **Node.js**: `22.x` (see `.nvmrc`)
- **pnpm**: `9.15.3` (`corepack enable pnpm`)
- **PostgreSQL**: `17` with `postgis` 3.5 extension

### 1. Environment Configuration

Copy the sample environment variables:
```bash
cp .env.example .env.local
```

Configure your local database connection string in `.env.local`:
```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/dvara_dev"
```

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Database Migrations & Seeds
Run database schema migrations and seed launch content:
```bash
pnpm db:migrate
pnpm db:seed
```

### 4. Running Web and Worker Processes
Run the Next.js local development server:
```bash
pnpm dev
```

Run the background job worker (in a separate terminal):
```bash
pnpm dev:worker
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## Production Invariants & Governance

1. **PostgreSQL as Single Source of Truth**: No client-side `localStorage` or in-memory mock fallback is permitted in production runtime paths.
2. **Immutable Revisions**: Public reads and searches fail closed to approved, published revisions.
3. **Claim-Level Evidence Attribution**: Every published historical assertion is classified under *Inscription / Official Record*, *Scholarly Interpretation*, or *Oral Tradition* with traceable source citations.
4. **Resilient Public Availability**: Server-rendered canonical HTML guarantees full information access even when client JavaScript or MapLibre fails.

---

## Deployment

`git.deploymentEnabled` in `vercel.json` decides which branches Vercel publishes by itself. Only `main` does, so every merge to `main` goes live. To pause automatic publishing, set `"main"` to `false`; a deployment can still be started by hand in Vercel. `ignoreCommand` is `exit 1`, which means "always build": it overrides the Ignored Build Step in Vercel's project settings, so this file is the only control.

Deploying does not migrate or load the production database; those are separate steps.

---

## Command Reference

| Command | Description |
|---|---|
| `pnpm dev` | Starts Next.js development server |
| `pnpm dev:worker` | Starts background worker process |
| `pnpm build` | Compiles optimized Next.js production build |
| `pnpm typecheck` | Validates TypeScript types across the project |
| `pnpm lint` | Runs ESLint rules |
| `pnpm db:migrate` | Applies pending PostgreSQL / PostGIS migrations |
| `pnpm db:seed` | Seeds verified launch content and taxonomy |
| `pnpm test:unit` | Executes unit tests |
| `pnpm test:integration` | Executes database and service integration tests |
| `pnpm test:contract` | Verifies OpenAPI 3.1 contract compliance |
| `pnpm test:e2e` | Runs Playwright browser end-to-end flows |
| `pnpm test:a11y` | Runs accessibility test suite (WCAG 2.2 AA) |
| `pnpm security:scan` | Audits dependencies and scans for vulnerabilities |
| `pnpm terraform:validate` | Validates AWS infrastructure declarations |

---

## Documentation Index

- [Architecture Decision Records (ADRs)](docs/adr/)
- [Content Governance & Admission Ledger](docs/editorial/)
- [Operational Runbooks & Incident Response](docs/operations/)
- [Public Beta Release Gates & Evidence](docs/release/)
