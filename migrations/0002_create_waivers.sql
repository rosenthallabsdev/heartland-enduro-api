CREATE TABLE waivers (
  version_identifier TEXT PRIMARY KEY,
  exact_text TEXT NOT NULL,
  effective_date TEXT NOT NULL,
  sha256_hash TEXT NOT NULL CHECK (
    length(sha256_hash) = 64
    AND sha256_hash GLOB '[0-9a-f]*'
  )
);

INSERT INTO waivers (
  version_identifier,
  exact_text,
  effective_date,
  sha256_hash
) VALUES (
  'adult-v1',
  'I acknowledge that mountain bike racing involves risks of serious injury or death. I voluntarily assume those risks and release Heartland Enduro Series, its organizers, landowners, volunteers, and sponsors from claims arising from my participation, except where prohibited by law.',
  '2026-12-17',
  'a96a4b0b124f6fba40cf67dfbf5491611fe1eb0cfbb819b8a64ef84b8b5b28d4'
), (
  'minor-v1',
  'I am the parent or legal guardian of the minor rider. I acknowledge that mountain bike racing involves risks of serious injury or death. I give permission for the minor to participate and release Heartland Enduro Series, its organizers, landowners, volunteers, and sponsors from claims arising from participation, except where prohibited by law.',
  '2026-12-17',
  '37dc69c2e17203c59cae138e2ce92fe06ef919afc69a2c5f36b2b53efdf23eb9'
);
