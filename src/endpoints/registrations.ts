import type {
  Env,
  Registration,
  RegistrationCategory,
  RegistrationRequest,
  RegistrationRow,
} from '../types'

const registrationCategories: RegistrationCategory[] = [
  'Pro',
  'Expert',
  'Sport',
  'Junior',
]

export async function createRegistration(
  request: Request,
  env: Env,
  headers: Headers,
): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: 'Invalid JSON' },
      { status: 400, headers },
    )
  }

  const details = validateRegistration(body)
  if (details.length > 0) {
    return Response.json(
      { error: 'Invalid registration', details },
      { status: 400, headers },
    )
  }

  const registration = body as RegistrationRequest
  const race = await env.DB.prepare(`
    SELECT id
    FROM races
    WHERE name = ?`,
  ).bind(registration.race).first<{ id: number }>()

  if (!race) {
    return Response.json(
      {
        error: 'Invalid registration',
        details: ['race does not exist'],
      },
      { status: 400, headers },
    )
  }

  if (!env.RESEND_API_KEY || !env.REGISTRATION_FROM_EMAIL) {
    return Response.json(
      { error: 'Registration email service is not configured' },
      { status: 503, headers },
    )
  }

  const waiverVersion = registration.category === 'Junior'
    ? 'minor-v1'
    : 'adult-v1'
  const guardianName = registration.category === 'Junior'
    ? registration.guardianName!.trim()
    : null

  const row = await env.DB.prepare(`
    INSERT INTO registrations (
      rider_name,
      email,
      race_id,
      category,
      guardian_name,
      signature,
      waiver_version,
      accepted
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    RETURNING
      id,
      rider_name,
      email,
      race_id,
      category,
      guardian_name,
      waiver_version,
      accepted,
      created_at`,
  ).bind(
    registration.name.trim(),
    registration.email.trim(),
    race.id,
    registration.category,
    guardianName,
    registration.signature.trim(),
    waiverVersion,
  ).first<RegistrationRow>()

  if (!row) {
    throw new Error('Registration insert returned no row')
  }

  const response: Registration = {
    id: row.id,
    name: row.rider_name,
    email: row.email,
    race: registration.race,
    category: row.category,
    guardianName: row.guardian_name,
    waiverVersion: row.waiver_version,
    accepted: true,
    createdAt: row.created_at,
    confirmationEmailSent: false,
  }
  response.confirmationEmailSent = await sendRegistrationConfirmation(
    env,
    response,
  )

  return Response.json(response, { status: 201, headers })
}

async function sendRegistrationConfirmation(
  env: Env,
  registration: Registration,
): Promise<boolean> {
  const text = [
    `Hi ${registration.name},`,
    '',
    `Your registration for ${registration.race} has been received.`,
    `Rider: ${registration.name}`,
    `Category: ${registration.category}`,
    '',
    'We look forward to seeing you at the race.',
    '',
    'Heartland Enduro',
  ].join('\n')
  const html = `
    <p>Hi ${escapeHtml(registration.name)},</p>
    <p>Your registration for <strong>${escapeHtml(registration.race)}</strong> has been received.</p>
    <p>Rider: ${escapeHtml(registration.name)}<br>
    Category: ${escapeHtml(registration.category)}</p>
    <p>We look forward to seeing you at the race.</p>
    <p>Heartland Enduro</p>
  `

  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.REGISTRATION_FROM_EMAIL,
        to: [registration.email],
        subject: 'Registration confirmation - Heartland Enduro',
        text,
        html,
      }),
    })

    if (!result.ok) {
      console.error('Registration confirmation email failed', {
        status: result.status,
      })
      return false
    }

    return true
  } catch (error) {
    console.error('Registration confirmation email request failed', error)
    return false
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

function validateRegistration(body: unknown): string[] {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['request body must be a JSON object']
  }

  const registration = body as Partial<RegistrationRequest>
  const details: string[] = []

  if (typeof registration.name !== 'string' || !registration.name.trim()) {
    details.push('name is required')
  }

  if (
    typeof registration.email !== 'string'
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email.trim())
  ) {
    details.push('email must be a valid email address')
  }

  if (typeof registration.race !== 'string' || !registration.race.trim()) {
    details.push('race is required')
  }

  if (
    typeof registration.category !== 'string'
    || !registrationCategories.includes(registration.category as RegistrationCategory)
  ) {
    details.push('category must be Pro, Expert, Sport, or Junior')
  }

  if (
    typeof registration.signature !== 'string'
    || !registration.signature.trim()
  ) {
    details.push('signature is required')
  }

  if (registration.accepted !== true) {
    details.push('accepted must be true')
  }

  if (
    registration.category === 'Junior'
    && (
      typeof registration.guardianName !== 'string'
      || !registration.guardianName.trim()
    )
  ) {
    details.push('guardianName is required for Junior')
  }

  if (
    typeof registration.signature === 'string'
    && registration.signature.trim()
  ) {
    const signerName = registration.category === 'Junior'
      ? registration.guardianName
      : registration.name

    if (
      typeof signerName !== 'string'
      || normalize(registration.signature) !== normalize(signerName)
    ) {
      details.push(
        registration.category === 'Junior'
          ? 'signature must match guardianName'
          : 'signature must match name',
      )
    }
  }

  return details
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase()
}
