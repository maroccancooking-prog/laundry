/*
# Ajustement des tarifs du catalogue vers MAD (Dirham marocain)

## Objectif
Les tarifs initialement saisis en FCFA sont réalignés sur des prix réalistes
pour un pressing au Maroc (en MAD). Le catalogue existant est mis à jour
à partir des noms d'article et de prestation.
*/

WITH a AS (SELECT id, nom FROM articles),
     p AS (SELECT id, nom FROM prestations)
UPDATE tarifs t
SET prix = v.prix
FROM (VALUES
  ('Chemise', 'Nettoyage à sec', 15.00),
  ('Chemise', 'Repassage', 8.00),
  ('Pantalon', 'Nettoyage à sec', 20.00),
  ('Pantalon', 'Repassage', 10.00),
  ('Veste', 'Nettoyage à sec', 35.00),
  ('Robe', 'Nettoyage à sec', 30.00),
  ('Manteau', 'Nettoyage à sec', 50.00),
  ('Costume 2 pièces', 'Nettoyage à sec', 60.00),
  ('Drap', 'Lavage', 25.00),
  ('Couverture', 'Lavage', 40.00),
  ('T-shirt', 'Lavage', 10.00),
  ('Jupe', 'Nettoyage à sec', 25.00),
  ('Nappe', 'Lavage', 30.00),
  ('Rideau', 'Lavage', 35.00),
  ('T-shirt', 'Repassage', 5.00),
  ('Drap', 'Repassage', 15.00)
) AS v(article, prestation, prix)
JOIN a ON a.nom = v.article
JOIN p ON p.nom = v.prestation
WHERE t.article_id = a.id AND t.prestation_id = p.id;