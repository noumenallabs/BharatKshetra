# Bharat Kshetra — The Living Temple Atlas

Bharat Kshetra maps attributed temple locations across India. A **place** supplies a pin, a name, location accuracy and a source. An optional **dossier** adds reviewed history with a citation for each claim. Andhra Pradesh is the first focus for dossiers.

Visitors can browse `/`, `/{state}` and `/{state}/{district}`, search at `/search` and open `/temples/{slug}` without JavaScript. MapLibre adds interactive pins from versioned PostGIS vector tiles. The drawer reads `/api/v1/places/{slug}`. Reports submitted at `/corrections` enter an editorial queue.

## Local setup

Use Node 22, pnpm 9.15.3 and PostgreSQL 17 with PostGIS 3.5. Create a disposable loopback database ending in `_test`. Use a local migration account that can install the extensions, create group roles and assume `bk_public`. Keep the URL in the shell for the TypeScript CLIs. Next.js also reads `.env.local`.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
# Edit .env.local for your local database before loading it.
set -a
. ./.env.local
set +a
pnpm db:migrate:test
pnpm db:migrate --status
pnpm db:seed
pnpm dev
```

Open [the atlas](http://localhost:3000). A new database contains reference data, including state records and Andhra Pradesh district geometry. The place list starts empty. Web startup never runs the seed. The Playwright atlas test inserts temporary places and removes them afterward.

`pnpm db:migrate:test` applies migrations twice to **the current DATABASE_URL** and checks that the second pass adds nothing. For legacy rows, use the [rollback-only rehearsal and decision log](docs/operations/place-dossier.md) on an isolated copy. The schema migration alone leaves legacy content outside the new public catalog.

## Connections and staff access

Migrations create group roles. Assign them to separate login accounts before running the services outside local development.

| Variable              | Purpose                                                                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_DATABASE_URL` | Public reader with permission to assume `bk_public`. Required in production. Development and tests can fall back to `DATABASE_URL` and still set the restricted role. |
| `DATABASE_URL`        | Application writes and staff operations using the `bk_admin` role. Supply a separate migration owner to schema and seed commands.                                     |
| `WORKER_DATABASE_URL` | Worker login with `bk_worker` and access to its Graphile Worker schema. The worker rejects logins with write access to public dossiers.                               |

Remote production connections verify TLS. Set `DATABASE_SSL_CA` to the trusted PEM bundle when a private CA is needed. Keep migration ownership separate from runtime access.

For staff sign-in, set `AUTH_URL` to the exact web origin, configure a private `AUTH_SECRET` and supply `OIDC_ISSUER`, `OIDC_CLIENT_ID` and `OIDC_CLIENT_SECRET`. Register the callback `{AUTH_URL}/api/auth/callback/oidc` with the chosen issuer. The issuer must use HTTPS. Production also requires an HTTPS web origin.

Before signing in at `/admin`, an operator must map the issuer and subject to an active `admin_users` row through `admin_identities` and grant a recognized role through `admin_user_roles`. The role names are `researcher`, `translator`, `editor`, `fact_checker`, `publisher` and `administrator`. See the [permission matrix](src/server/auth/roles.ts). Auth.js carries a session ID in an encrypted cookie. PostgreSQL enforces role grants, a 30-minute idle timeout and an eight-hour lifetime. Missing configuration makes sign-in unavailable. Production rejects `ALLOW_DEV_BYPASS=true`.

Production corrections require a Turnstile site key at build time and its secret at runtime. Use the action `correction`. Configure `TRUSTED_CLIENT_IP_HEADER` only for an ingress that overwrites the header with a single IP address on every request. Otherwise visitors share the unknown-client rate limit. Local development can exercise the queue with both challenge keys unset.

## Verification

Run the following against a disposable local test database. Integration tests and browser fixtures write data.

```sh
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:contract
pnpm openapi:check
pnpm ingest:check
pnpm build
```

For browser checks, start the local web server in a separate terminal using the same test database. Install Playwright Chromium and its dependencies or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a local Chromium executable.

```sh
CI=1 PLAYWRIGHT_BASE_URL=http://localhost:3000 pnpm exec playwright test tests/e2e tests/a11y \
  --project=B1-chromium-V1-1440x900 --project=B1-chromium-V6-360x800 --workers=1
```

The atlas test stubs the external basemap and exercises local tile delivery, selection, focus restoration and canonical HTML. The drawer accessibility check has a narrower scope than a site-wide audit.

## Ingest and current limits

Run `pnpm dev:worker` with the worker connection configured. Graphile Worker handles `import_process` and `pii_purge`. The OSM path can create attributed places. Other observations can link to existing places or produce draft suggestions. AP Endowments remains disabled while its licence allowlist is empty. The verification CLI also produces draft suggestions.

The repository includes no nationwide boundary release or complete temple dataset. Legacy admin pages coexist with the dossier workbench. External identity, challenge and CDN integrations need operator configuration and independent validation. Read [ADR 0006](docs/adr/0006-place-vs-dossier.md) and [ADR 0007](docs/adr/0007-published-read-model.md) for the data model and publication transaction.
