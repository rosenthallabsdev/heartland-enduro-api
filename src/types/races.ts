export type Race = {
  name: string
  date: string
  location: string
  stages: number
  status: 'Registration open' | 'Coming soon' | 'Registration closed'
}

export type RaceRow = Race & { id: number }
