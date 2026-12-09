/*
# Add per-line article color on order lines

1. Modified Tables
- `commande_lignes`: new nullable column `couleur` (text) — stores the selected color name (e.g. "Blanc", "Noir") for the article on this order line. Nullable so existing lines and lines without a color choice keep working.

2. Security
- No RLS changes needed: the table already has its policies; the new column is covered by existing table-level grants.

3. Notes
- Idempotent: uses a conditional DO block so re-running is safe.
- No destructive operation.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commande_lignes'
      AND column_name = 'couleur'
  ) THEN
    ALTER TABLE public.commande_lignes ADD COLUMN couleur text;
  END IF;
END $$;
