/*
# Article options (variants like sleeve length, cut)

1. New Tables
- `article_options`: one-to-many with `articles`. One article can have multiple options (e.g. Chemise → Manches longues / Manches courtes; Pantalon → Jean / Short / Pantalon classique).
  - `id` (uuid, primary key)
  - `article_id` (uuid, not null, foreign key to articles, ON DELETE CASCADE — deleting an article removes its options)
  - `nom` (text, not null) — e.g. "Manches longues"
  - `description` (text, nullable)
  - `image_url` (text, nullable) — photo of the variant
  - `created_at` (timestamp, default now)
- Index on `article_id` for fast lookups.

2. Modified Tables
- `commande_lignes`: new nullable column `article_option_id` (uuid, foreign key to article_options, ON DELETE SET NULL) — stores which option was chosen for the line. `article_option_nom` (text) — snapshot of the option name so old tickets stay accurate even if the option is renamed or deleted later.

3. Storage
- New public bucket `article-option-photos` (JPEG/PNG/WebP, 5 MB max), same access model as article photos: public read, authenticated/anon upload.

4. Security
- Enable RLS on `article_options`.
- Grant SELECT/INSERT/UPDATE/DELETE to anon + authenticated (single-tenant app, no sign-in; same model as the rest of the catalog).
- Policies: full CRUD for anon + authenticated, scoped to nothing else (public shared catalog data).

5. Notes
- Idempotent: CREATE TABLE IF NOT EXISTS, conditional column add, DROP POLICY IF EXISTS.
- No destructive operations; existing data untouched.
*/

CREATE TABLE IF NOT EXISTS article_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  nom text NOT NULL,
  description text,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_article_options_article ON article_options(article_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commande_lignes'
      AND column_name = 'article_option_id'
  ) THEN
    ALTER TABLE public.commande_lignes
      ADD COLUMN article_option_id uuid REFERENCES article_options(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commande_lignes'
      AND column_name = 'article_option_nom'
  ) THEN
    ALTER TABLE public.commande_lignes ADD COLUMN article_option_nom text;
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'article-option-photos',
  'article-option-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "anon_select_article_option_photos" ON storage.objects;
CREATE POLICY "anon_select_article_option_photos" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'article-option-photos');

DROP POLICY IF EXISTS "anon_insert_article_option_photos" ON storage.objects;
CREATE POLICY "anon_insert_article_option_photos" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'article-option-photos');

ALTER TABLE article_options ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON article_options TO anon, authenticated;

DROP POLICY IF EXISTS "select_article_options" ON article_options;
CREATE POLICY "select_article_options"
ON article_options FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "insert_article_options" ON article_options;
CREATE POLICY "insert_article_options"
ON article_options FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "update_article_options" ON article_options;
CREATE POLICY "update_article_options"
ON article_options FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "delete_article_options" ON article_options;
CREATE POLICY "delete_article_options"
ON article_options FOR DELETE
TO anon, authenticated
USING (true);
