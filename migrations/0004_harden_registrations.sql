CREATE UNIQUE INDEX registrations_race_email_name_unique
ON registrations (
  race_id,
  lower(trim(email)),
  lower(trim(rider_name))
);

CREATE UNIQUE INDEX races_name_unique
ON races (name);
