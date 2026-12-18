import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './index'
import type { Env, Race, Waiver } from './types'

afterEach(() => {
  vi.unstubAllGlobals()
})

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

function createRegistrationEnv() {
  let raceBindings: unknown[] = []
  let registrationBindings: unknown[] = []

  const env: Env = {
    RESEND_API_KEY: 'test-resend-key',
    REGISTRATION_FROM_EMAIL: 'Heartland Enduro <races@example.com>',
    DB: {
      prepare: (query: string) => {
        if (query.includes('SELECT id') && query.includes('FROM races')) {
          return {
            bind: (...bindings: unknown[]) => {
              raceBindings = bindings
              return {
                first: async <T>() => ({ id: 7 }) as T,
              }
            },
          }
        }

        if (query.includes('INSERT INTO registrations')) {
          return {
            bind: (...bindings: unknown[]) => {
              registrationBindings = bindings
              return {
                first: async <T>() => ({
                  id: 42,
                  rider_name: bindings[0],
                  email: bindings[1],
                  race_id: bindings[2],
                  category: bindings[3],
                  guardian_name: bindings[4],
                  waiver_version: bindings[6],
                  accepted: 1,
                  created_at: '2026-12-17 15:30:00',
                }) as T,
              }
            },
          }
        }

        throw new Error(`Unexpected query: ${query}`)
      },
    } as unknown as D1Database,
  }

  return {
    env,
    getRaceBindings: () => raceBindings,
    getRegistrationBindings: () => registrationBindings,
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

})

describe('POST /api/registrations', () => {
    it('stores and returns a rider registration', async () => {
      const emailFetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
      vi.stubGlobal('fetch', emailFetch)
      const registrationEnv = createRegistrationEnv()
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: {
            Origin: 'http://localhost:5173',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'Alex Rider',
            email: 'alex@example.com',
            race: 'King Kong Krusher',
            category: 'Expert',
            signature: 'Alex Rider',
            accepted: true,
          }),
        }),
        registrationEnv.env,
      )

      expect(response.status).toBe(201)
      expect(response.headers.get('access-control-allow-origin')).toBe(
        'http://localhost:5173',
      )
      expect(await response.json()).toEqual({
        id: 42,
        name: 'Alex Rider',
        email: 'alex@example.com',
        race: 'King Kong Krusher',
        category: 'Expert',
        guardianName: null,
        waiverVersion: 'adult-v1',
        accepted: true,
        createdAt: '2026-12-17 15:30:00',
        confirmationEmailSent: true,
      })
      expect(emailFetch).toHaveBeenCalledWith(
        'https://api.resend.com/emails',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-resend-key',
          }),
          body: expect.stringContaining('"to":["alex@example.com"]'),
        }),
      )
      expect(registrationEnv.getRaceBindings()).toEqual(['King Kong Krusher'])
      expect(registrationEnv.getRegistrationBindings()).toEqual([
        'Alex Rider',
        'alex@example.com',
        7,
        'Expert',
        null,
        'Alex Rider',
        'adult-v1',
      ])
    })

    it('requires email service configuration before storing a registration', async () => {
      const registrationEnv = createRegistrationEnv()
      registrationEnv.env.RESEND_API_KEY = undefined
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Alex Rider',
            email: 'alex@example.com',
            race: 'King Kong Krusher',
            category: 'Expert',
            signature: 'Alex Rider',
            accepted: true,
          }),
        }),
        registrationEnv.env,
      )

      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({
        error: 'Registration email service is not configured',
      })
      expect(registrationEnv.getRegistrationBindings()).toEqual([])
    })

    it('keeps the registration when Resend rejects the confirmation email', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
      )
      const registrationEnv = createRegistrationEnv()
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Alex Rider',
            email: 'alex@example.com',
            race: 'King Kong Krusher',
            category: 'Expert',
            signature: 'Alex Rider',
            accepted: true,
          }),
        }),
        registrationEnv.env,
      )

      expect(response.status).toBe(201)
      expect(await response.json()).toMatchObject({
        id: 42,
        confirmationEmailSent: false,
      })
    })

    it('requires guardian details and a matching signature for Junior', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Alex Rider',
            email: 'alex@example.com',
            race: 'King Kong Krusher',
            category: 'Junior',
            signature: 'Alex Rider',
            accepted: true,
          }),
        }),
        createEnv(),
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: 'Invalid registration',
        details: [
          'guardianName is required for Junior',
          'signature must match guardianName',
        ],
      })
    })

    it('returns 400 for malformed JSON', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{',
        }),
        createEnv(),
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: 'Invalid JSON' })
    })

    it('returns 400 when the selected race does not exist', async () => {
      const env: Env = {
        DB: {
          prepare: () => ({
            bind: () => ({
              first: async () => null,
            }),
          }),
        } as unknown as D1Database,
      }
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Alex Rider',
            email: 'alex@example.com',
            race: 'Missing Race',
            category: 'Sport',
            signature: 'Alex Rider',
            accepted: true,
          }),
        }),
        env,
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: 'Invalid registration',
        details: ['race does not exist'],
      })
    })

    it('supports CORS preflight requests', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations', {
          method: 'OPTIONS',
          headers: { Origin: 'http://localhost:5173' },
        }),
        createEnv(),
      )

      expect(response.status).toBe(204)
      expect(response.headers.get('access-control-allow-origin')).toBe(
        'http://localhost:5173',
      )
      expect(response.headers.get('access-control-allow-methods')).toBe(
        'POST, OPTIONS',
      )
    })

    it('returns 405 for unsupported methods', async () => {
      const response = await worker.fetch(
        new Request('https://api.example.com/api/registrations'),
        createEnv(),
      )

      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('POST, OPTIONS')
    })
})

describe('GET /api/races', () => {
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
