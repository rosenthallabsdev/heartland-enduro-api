import { races } from './data'

const allowedOrigins = [
  'http://localhost:5173',
  'https://heartland-enduro-ui.rosenthallabs-dev.workers.dev',
]

export default {
  fetch(request: Request): Response {
    const url = new URL(request.url)
    const headers = new Headers({ Vary: 'Origin' })

    const origin = request.headers.get('Origin')
    if (origin && allowedOrigins.includes(origin)) {
      headers.set('Access-Control-Allow-Origin', origin)
    }

    if (url.pathname !== '/api/races') {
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

    return Response.json(races, { headers })
  },
}
