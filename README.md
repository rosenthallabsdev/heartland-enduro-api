# Heartland Enduro API

A TypeScript API running on Cloudflare Workers.

## Endpoint

### `GET /api/races`

Returns the current race list as a JSON array. Each race has the following shape:

```json
{
  "name": "King Kong Krusher",
  "date": "May 1-2, 2026",
  "location": "Crescent, IA",
  "stages": 5,
  "status": "Registration open"
}
```

The race type is defined in `src/data.ts`; race records are read from D1. Unsupported routes return `404`; unsupported methods on `/api/races` return `405`.
Browser requests from `http://localhost:5173` and `https://heartland-enduro-ui.rosenthallabs-dev.workers.dev` are allowed. The endpoint responds to `OPTIONS` preflight requests for `GET` and `Content-Type`.

Race records are stored in the Cloudflare D1 database `heartland-enduro-dev`. The initial schema and race records are in `migrations/0001_create_races.sql`. Wrangler applies migrations automatically to its local D1 database when running `npm run dev`. Apply new migrations to the remote database with:

```sh
npm exec wrangler -- d1 migrations apply heartland-enduro-dev --remote
```

### `GET /api/waivers/:id`

Returns a waiver version by its version identifier. The identifier is the `id` in the route, for example `/api/waivers/adult-v1`. The response includes the exact stored text, effective date, version identifier, and SHA-256 hash:

```json
{
  "version_identifier": "adult-v1",
  "exact_text": "I acknowledge ...",
  "effective_date": "2026-12-17",
  "sha256_hash": "a96a4b0b124f6fba40cf67dfbf5491611fe1eb0cfbb819b8a64ef84b8b5b28d4"
}
```

The initial versions are `adult-v1` and `minor-v1`. Their schema and exact text are stored in `migrations/0002_create_waivers.sql`.

### `POST /api/registrations`

Accepts a rider registration as JSON:

```json
{
  "name": "Alex Rider",
  "email": "alex@example.com",
  "race": "King Kong Krusher",
  "category": "Expert",
  "signature": "Alex Rider",
  "accepted": true
}
```

`category` must be `Pro`, `Expert`, `Sport`, or `Junior`. For a `Junior`
registration, include `guardianName`, and use that name as the typed
`signature`. The endpoint validates that the signature matches the rider or
guardian name and that the waiver has been accepted.

A successful request returns `201` with the stored registration metadata,
including a generated `id`, selected waiver version, creation timestamp, and
`confirmationEmailSent` status. The API sends a registration confirmation
through Resend. If Resend is temporarily unavailable, the registration remains
saved and the response reports `confirmationEmailSent: false`.
Invalid JSON, invalid fields, and unknown race names return `400`.

The registration schema is in `migrations/0003_create_registrations.sql`.
Wrangler applies it automatically to the local D1 database during development.

Configure `RESEND_API_KEY` as a Cloudflare Worker secret and
`REGISTRATION_FROM_EMAIL` as a Worker variable using a sender address verified
in Resend. For example:

```sh
npm exec wrangler -- secret put RESEND_API_KEY
```

Set `REGISTRATION_FROM_EMAIL` in the Cloudflare dashboard under the Worker
settings, or add it to Wrangler's `vars` configuration. For local development,
put both values in `.dev.vars` (do not commit that file):

```text
RESEND_API_KEY=re_...
REGISTRATION_FROM_EMAIL=Heartland Enduro <registrations@your-verified-domain.com>
```

Registration requests return `503` without both settings.

## Development

Install dependencies and start the local Worker:

```sh
npm install
npm run dev
```

The endpoint is available at `http://localhost:8787/api/races`.

Run tests and type checking:

```sh
npm test
npm run typecheck
```

Deploy to Cloudflare Workers after authenticating Wrangler:

```sh
npm run deploy
```
