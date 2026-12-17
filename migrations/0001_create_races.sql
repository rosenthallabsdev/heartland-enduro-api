CREATE TABLE races (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  location TEXT NOT NULL,
  stages INTEGER NOT NULL CHECK (stages > 0),
  status TEXT NOT NULL CHECK (
    status IN ('Registration open', 'Coming soon', 'Registration closed')
  )
);

INSERT INTO races (name, date, location, stages, status) VALUES
  ('King Kong Krusher', 'May 1-2, 2026', 'Crescent, IA', 5, 'Registration open'),
  ('Ridge Runner', 'May 23, 2026', 'Lake Ozark, MO', 6, 'Registration open'),
  ('Loess Hills Classic', 'July 11, 2026', 'Harrison County, IA', 5, 'Coming soon'),
  ('River Bluff Rally', 'August 22, 2026', 'Perry, KS', 6, 'Coming soon'),
  ('Heartland Finale', 'October 3, 2026', 'Brown County, NE', 7, 'Coming soon');
