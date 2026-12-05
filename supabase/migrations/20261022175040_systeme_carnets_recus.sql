/*
# Système de carnets de reçus pour clients de passage

## Objectif
Permettre l'attribution automatique et successive d'un numéro de reçu
à chaque client de passage, organisé par carnets de 100 numéros à 4 chiffres.

## Modifications
1. Table `clients` : ajout de la colonne `numero_recu` (text, nullable)
   pour stocker le numéro de reçu attribué aux clients de passage.
2. Nouvelle table `recus_carnets` :
   - `id` (uuid, PK)
   - `debut` (int, numéro de début du carnet, ex: 1 pour 0001)
   - `fin` (int, numéro de fin = debut + 99)
   - `prochain` (int, prochain numéro à attribuer)
   - `actif` (boolean, un seul carnet actif à la fois)
   - `created_at` (timestamptz)
3. Nouvelle fonction `next_numero_recu()` (SECURITY DEFINER) :
   - Attribue atomiquement le prochain numéro du carnet actif.
   - Retourne le numéro formaté sur 4 chiffres (ex: "0042").
   - Lève une exception si aucun carnet actif ou carnet épuisé.
4. Sécurité :
   - RLS activée sur `recus_carnets`.
   - CRUD pour `anon, authenticated` (application mono-tenant).
   - La fonction `next_numero_recu()` est exécutable par `anon, authenticated`.
*/

-- 1. Ajout de la colonne numero_recu sur clients
ALTER TABLE clients ADD COLUMN IF NOT EXISTS numero_recu text;

-- 2. Table des carnets de reçus
CREATE TABLE IF NOT EXISTS recus_carnets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  debut integer NOT NULL CHECK (debut >= 0 AND debut <= 9999),
  fin integer NOT NULL CHECK (fin >= 0 AND fin <= 9999),
  prochain integer NOT NULL,
  actif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (fin >= debut)
);

ALTER TABLE recus_carnets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON recus_carnets TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_recus_carnets" ON recus_carnets;
CREATE POLICY "anon_select_recus_carnets" ON recus_carnets FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_recus_carnets" ON recus_carnets;
CREATE POLICY "anon_insert_recus_carnets" ON recus_carnets FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_recus_carnets" ON recus_carnets;
CREATE POLICY "anon_update_recus_carnets" ON recus_carnets FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_recus_carnets" ON recus_carnets;
CREATE POLICY "anon_delete_recus_carnets" ON recus_carnets FOR DELETE
  TO anon, authenticated USING (true);

-- 3. Fonction d'attribution atomique du prochain numéro de reçu
CREATE OR REPLACE FUNCTION next_numero_recu()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_carnet RECORD;
  v_num integer;
BEGIN
  SELECT id, prochain, fin INTO v_carnet
  FROM recus_carnets
  WHERE actif = true
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aucun carnet de reçus actif. Veuillez créer un carnet.';
  END IF;

  IF v_carnet.prochain > v_carnet.fin THEN
    RAISE EXCEPTION 'Carnet de reçus épuisé. Veuillez démarrer un nouveau carnet.';
  END IF;

  v_num := v_carnet.prochain;

  UPDATE recus_carnets
  SET prochain = prochain + 1
  WHERE id = v_carnet.id;

  RETURN lpad(v_num::text, 4, '0');
END;
$$;

GRANT EXECUTE ON FUNCTION next_numero_recu() TO anon, authenticated;