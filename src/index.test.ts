import { describe, expect, it } from 'vitest'
import { races } from './data'
import worker from './index'

describe('GET /api/races', () => {
  it('returns the race list as JSON', async () => {
    const response = worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: 'http://localhost:5173' },
      }),
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect(await response.json()).toEqual(races)
  })

  it('handles CORS preflight requests', async () => {
    const response = worker.fetch(
      new Request('https://api.example.com/api/races', {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:5173' },
      }),
    )

    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect(response.headers.get('access-control-allow-methods')).toBe('GET, OPTIONS')
  })

  it('allows the deployed UI origin', async () => {
    const origin = 'https://heartland-enduro-ui.rosenthallabs-dev.workers.dev'
    const response = worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: origin },
      }),
    )

    expect(response.headers.get('access-control-allow-origin')).toBe(origin)
  })

  it('does not allow other origins', async () => {
    const response = worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: 'https://other.example.com' },
      }),
    )

    expect(response.headers.has('access-control-allow-origin')).toBe(false)
  })

  it('returns 405 for unsupported methods', async () => {
    const response = worker.fetch(
      new Request('https://api.example.com/api/races', { method: 'POST' }),
    )

    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, OPTIONS')
    expect(await response.json()).toEqual({ error: 'Method not allowed' })
  })

  it('returns 404 for unknown routes', async () => {
    const response = worker.fetch(new Request('https://api.example.com/unknown'))

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
})
