CREATE TABLE registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rider_name TEXT NOT NULL,
  email TEXT NOT NULL,
  race_id INTEGER NOT NULL REFERENCES races(id),
  category TEXT NOT NULL CHECK (
    category IN ('Pro', 'Expert', 'Sport', 'Junior')
  ),
  guardian_name TEXT,
  signature TEXT NOT NULL,
  waiver_version TEXT NOT NULL CHECK (
    waiver_version IN ('adult-v1', 'minor-v1')
  ),
  accepted INTEGER NOT NULL DEFAULT 1 CHECK (accepted = 1),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (category = 'Junior' AND guardian_name IS NOT NULL)
    OR (category != 'Junior' AND guardian_name IS NULL)
  ),
  CHECK (
    (category = 'Junior' AND waiver_version = 'minor-v1')
    OR (category != 'Junior' AND waiver_version = 'adult-v1')
  )
);
