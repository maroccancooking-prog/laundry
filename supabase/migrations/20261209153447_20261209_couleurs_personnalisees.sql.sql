/*
# Create custom clothing colors table

1. New Tables
- `couleurs_personnalisees`: user-saved custom colors shown alongside the 16 standard colors in the order palette.
  - `id` (uuid, primary key)
  - `nom` (text, not null, unique) — display name, e.g. "Turquoise"
  - `hex` (text, not null) — color code, e.g. "#00B5AD"
  - `created_at` (timestamp, default now)

2. Security
- Enable RLS on `couleurs_personnalisees`.
- Grant full CRUD to `anon` + `authenticated`: the app is single-tenant with no sign-in, so all colors are intentionally shared across the workshop.
- Policies allow read/write to both roles (no ownership concept for shared reference data).

3. Notes
- Idempotent via CREATE TABLE IF NOT EXISTS.
- Unique constraint on `nom` prevents duplicate entries when the same custom color is added twice.
*/

CREATE TABLE IF NOT EXISTS couleurs_personnalisees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL UNIQUE,
  hex text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE couleurs_personnalisees ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON couleurs_personnalisees TO anon, authenticated;

DROP POLICY IF EXISTS "Read custom colors" ON couleurs_personnalisees;
CREATE POLICY "Read custom colors"
ON couleurs_personnalisees FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Insert custom colors" ON couleurs_personnalisees;
CREATE POLICY "Insert custom colors"
ON couleurs_personnalisees FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Delete custom colors" ON couleurs_personnalisees;
CREATE POLICY "Delete custom colors"
ON couleurs_personnalisees FOR DELETE
TO anon, authenticated
USING (true);
