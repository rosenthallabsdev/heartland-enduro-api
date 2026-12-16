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

The race data is maintained in `src/data.ts`. Unsupported routes return `404`; unsupported methods on `/api/races` return `405`.
Browser requests from `http://localhost:5173` and `https://heartland-enduro-ui.rosenthallabs-dev.workers.dev` are allowed. The endpoint responds to `OPTIONS` preflight requests for `GET` and `Content-Type`.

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
