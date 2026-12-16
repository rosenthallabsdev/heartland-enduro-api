export type Race = {
  name: string
  date: string
  location: string
  stages: number
  status: 'Registration open' | 'Coming soon' | 'Registration closed'
}

export const races: Race[] = [
  {
    name: 'King Kong Krusher',
    date: 'May 1-2, 2026',
    location: 'Crescent, IA',
    stages: 5,
    status: 'Registration open',
  },
  {
    name: 'Ridge Runner',
    date: 'May 23, 2026',
    location: 'Lake Ozark, MO',
    stages: 6,
    status: 'Registration open',
  },
  {
    name: 'Loess Hills Classic',
    date: 'July 11, 2026',
    location: 'Harrison County, IA',
    stages: 5,
    status: 'Coming soon',
  },
  {
    name: 'River Bluff Rally',
    date: 'August 22, 2026',
    location: 'Perry, KS',
    stages: 6,
    status: 'Coming soon',
  },
  {
    name: 'Heartland Finale',
    date: 'October 3, 2026',
    location: 'Brown County, NE',
    stages: 7,
    status: 'Coming soon',
  },
]
