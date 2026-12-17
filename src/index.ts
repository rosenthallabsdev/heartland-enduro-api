import type { Race, Waiver } from './data'

type RaceRow = Race & { id: number }

const allowedOrigins = [
  'http://localhost:5173',
  'https://heartland-enduro-ui.rosenthallabs-dev.workers.dev',
]

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const headers = new Headers({ Vary: 'Origin' })

    const origin = request.headers.get('Origin')
    if (origin && allowedOrigins.includes(origin)) {
      headers.set('Access-Control-Allow-Origin', origin)
    }

    const waiverMatch = url.pathname.match(/^\/api\/waivers\/([^/]+)$/)

    if (url.pathname !== '/api/races' && !waiverMatch) {
      return Response.json({ error: 'Not found' }, { status: 404, headers })
    }

    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
      headers.set('Access-Control-Allow-Headers', 'Content-Type')
      return new Response(null, { status: 204, headers })
    }

    if (request.method !== 'GET') {
      headers.set('Allow', 'GET, OPTIONS')
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers })
    }

    if (url.pathname === '/api/races') {
      const { results } = await env.DB.prepare(`
        SELECT id, name, date, location, stages, status
        FROM races
        ORDER BY id`,
      ).all<RaceRow>()

      return Response.json(
        results.map(({ id: _id, ...race }) => race),
        { headers },
      )
    }

    let versionIdentifier: string
    try {
      versionIdentifier = decodeURIComponent(waiverMatch![1])
    } catch {
      return Response.json({ error: 'Not found' }, { status: 404, headers })
    }

    const waiver = await env.DB.prepare(`
      SELECT version_identifier, exact_text, effective_date, sha256_hash
      FROM waivers
      WHERE version_identifier = ?`,
    ).bind(versionIdentifier).first<Waiver>()

    if (!waiver) {
      return Response.json({ error: 'Waiver not found' }, { status: 404, headers })
    }

    return Response.json(waiver, { headers })
  },
}

export interface Env {
  DB: D1Database
}
