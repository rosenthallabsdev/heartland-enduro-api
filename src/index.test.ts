import { describe, expect, it } from 'vitest'
import type { Race, Waiver } from './data'
import worker, { type Env } from './index'

const raceRows: (Race & { id: number })[] = [
  {
    id: 1,
    name: 'King Kong Krusher',
    date: 'May 1-2, 2026',
    location: 'Crescent, IA',
    stages: 5,
    status: 'Registration open',
  },
  {
    id: 2,
    name: 'Ridge Runner',
    date: 'May 23, 2026',
    location: 'Lake Ozark, MO',
    stages: 6,
    status: 'Registration open',
  },
]

const waiver: Waiver = {
  version_identifier: 'adult-v1',
  exact_text: 'I acknowledge that mountain bike racing involves risks of serious injury or death.',
  effective_date: '2026-12-17',
  sha256_hash: 'a96a4b0b124f6fba40cf67dfbf5491611fe1eb0cfbb819b8a64ef84b8b5b28d4',
}

function createEnv(): Env {
  return {
    DB: {
      prepare: (query: string) => {
        if (query.includes('FROM waivers')) {
          return {
            bind: () => ({
              first: async <T>() => waiver as T,
            }),
          }
        }

        return {
          all: async <T>() => ({ results: raceRows as T[] }),
        }
      },
    } as unknown as D1Database,
  }
}

describe('GET /api/races', () => {
  it('returns the race list as JSON', async () => {
    const response = await worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: 'http://localhost:5173' },
      }),
      createEnv(),
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect(await response.json()).toEqual(
      raceRows.map(({ id: _id, ...race }) => race),
    )
  })

  describe('GET /api/waivers/:id', () => {
    it('returns the requested waiver version', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/waivers/adult-v1', {
          headers: { Origin: 'http://localhost:5173' },
        }),
        createEnv(),
      )

      expect(response.status).toBe(200)
      expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
      expect(await response.json()).toEqual(waiver)
    })

    it('returns 404 when the waiver version does not exist', async () => {
      const env = createEnv()
      env.DB.prepare = () => ({
        bind: () => ({
          first: async () => null,
        }),
      }) as unknown as D1PreparedStatement

      const response = await worker.fetch(
        new Request('https://api.example.com/api/waivers/missing-v1'),
        env,
      )

      expect(response.status).toBe(404)
      expect(await response.json()).toEqual({ error: 'Waiver not found' })
    })

    it('returns 405 for unsupported methods', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/waivers/adult-v1', {
          method: 'POST',
        }),
        createEnv(),
      )

      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('GET, OPTIONS')
    })
  })

  it('handles CORS preflight requests', async () => {
    const response = await worker.fetch(
      new Request('https://api.example.com/api/races', {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:5173' },
      }),
      createEnv(),
    )

    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect(response.headers.get('access-control-allow-methods')).toBe('GET, OPTIONS')
  })

  it('allows the deployed UI origin', async () => {
    const origin = 'https://heartland-enduro-ui.rosenthallabs-dev.workers.dev'
    const response = await worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: origin },
      }),
      createEnv(),
    )

    expect(response.headers.get('access-control-allow-origin')).toBe(origin)
  })

  it('does not allow other origins', async () => {
    const response = await worker.fetch(
      new Request('https://api.example.com/api/races', {
        headers: { Origin: 'https://other.example.com' },
      }),
      createEnv(),
    )

    expect(response.headers.has('access-control-allow-origin')).toBe(false)
  })

  it('returns 405 for unsupported methods', async () => {
    const response = await worker.fetch(
      new Request('https://api.example.com/api/races', { method: 'POST' }),
      createEnv(),
    )

    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, OPTIONS')
    expect(await response.json()).toEqual({ error: 'Method not allowed' })
  })

  it('returns 404 for unknown routes', async () => {
    const response = await worker.fetch(
      new Request('https://api.example.com/unknown'),
      createEnv(),
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
})
