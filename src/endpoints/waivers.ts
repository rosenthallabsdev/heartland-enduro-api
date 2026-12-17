import type { Env, Waiver } from '../types'

export async function getWaiver(
  versionIdentifier: string,
  env: Env,
  headers: Headers,
): Promise<Response> {
  let decodedVersionIdentifier: string
  try {
    decodedVersionIdentifier = decodeURIComponent(versionIdentifier)
  } catch {
    return Response.json({ error: 'Not found' }, { status: 404, headers })
  }

  const waiver = await env.DB.prepare(`
    SELECT version_identifier, exact_text, effective_date, sha256_hash
    FROM waivers
    WHERE version_identifier = ?`,
  ).bind(decodedVersionIdentifier).first<Waiver>()

  if (!waiver) {
    return Response.json(
      { error: 'Waiver not found' },
      { status: 404, headers },
    )
  }

  return Response.json(waiver, { headers })
}
