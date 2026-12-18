export type RegistrationCategory = 'Pro' | 'Expert' | 'Sport' | 'Junior'

export type RegistrationRequest = {
  name: string
  email: string
  race: string
  category: RegistrationCategory
  guardianName?: string
  signature: string
  accepted: true
}

export type Registration = {
  id: number
  name: string
  email: string
  race: string
  category: RegistrationCategory
  guardianName: string | null
  waiverVersion: 'adult-v1' | 'minor-v1'
  accepted: true
  createdAt: string
  confirmationEmailSent: boolean
}

export type RegistrationRow = {
  id: number
  rider_name: string
  email: string
  race_id: number
  category: RegistrationCategory
  guardian_name: string | null
  waiver_version: 'adult-v1' | 'minor-v1'
  accepted: number
  created_at: string
}
