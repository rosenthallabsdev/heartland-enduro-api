export type Race = {
  name: string
  date: string
  location: string
  stages: number
  status: 'Registration open' | 'Coming soon' | 'Registration closed'
}

export type Waiver = {
  version_identifier: string
  exact_text: string
  effective_date: string
  sha256_hash: string
}
