const allowedOrigins = [
  'http://localhost:5173',
  'https://heartland-enduro-ui.rosenthallabs-dev.workers.dev',
]

export function createHeaders(request: Request): Headers {
  const headers = new Headers({ Vary: 'Origin' })
  const origin = request.headers.get('Origin')

  if (origin && allowedOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin)
  }

  return headers
}

export function methodNotAllowed(
  headers: Headers,
  allow: string,
): Response {
  headers.set('Allow', allow)
  return Response.json(
    { error: 'Method not allowed' },
    { status: 405, headers },
  )
}
