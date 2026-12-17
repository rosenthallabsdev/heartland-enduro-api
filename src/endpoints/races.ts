import type { Env, RaceRow } from '../types'

export async function getRaces(
  env: Env,
  headers: Headers,
): Promise<Response> {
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
