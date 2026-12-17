import { createRegistration } from './endpoints/registrations'
import { getRaces } from './endpoints/races'
import { getWaiver } from './endpoints/waivers'
import { createHeaders, methodNotAllowed } from './http'
import type { Env } from './types'

export type { Env } from './types'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const headers = createHeaders(request)

    const waiverMatch = url.pathname.match(/^\/api\/waivers\/([^/]+)$/)
    const isRegistrationRoute = url.pathname === '/api/registrations'

    if (
      url.pathname !== '/api/races'
      && !waiverMatch
      && !isRegistrationRoute
    ) {
      return Response.json({ error: 'Not found' }, { status: 404, headers })
    }
    if (request.method === 'OPTIONS') {
      headers.set(
        'Access-Control-Allow-Methods',
        isRegistrationRoute ? 'POST, OPTIONS' : 'GET, OPTIONS',
      )
      headers.set('Access-Control-Allow-Headers', 'Content-Type')
      return new Response(null, { status: 204, headers })
    }

    if (
      (isRegistrationRoute && request.method !== 'POST')
      || (!isRegistrationRoute && request.method !== 'GET')
    ) {
      return methodNotAllowed(
        headers,
        isRegistrationRoute ? 'POST, OPTIONS' : 'GET, OPTIONS',
      )
    }

    if (isRegistrationRoute) {
      return createRegistration(request, env, headers)
    }

    if (url.pathname === '/api/races') {
      return getRaces(env, headers)
    }

    return getWaiver(waiverMatch![1], env, headers)
  },
}
