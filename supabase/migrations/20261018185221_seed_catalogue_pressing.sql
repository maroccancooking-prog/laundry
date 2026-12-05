/*
# Données initiales du catalogue pressing

## Objectif
Pré-remplir le catalogue d'articles, prestations et tarifs avec un jeu standard
exploitable immédiatement au comptoir. Évite une configuration manuelle fastidieuse
lors de la première utilisation.

## Données insérées
- 12 articles courants (chemise, pantalon, veste, robe, manteau, drap, etc.)
- 6 prestations (nettoyage à sec, lavage, repassage, détachage, blanchiment, pliage)
- Tarifs indicatifs associant certains articles à des prestations.
*/

INSERT INTO articles (nom, description) VALUES
  ('Chemise', 'Chemise homme ou femme'),
  ('Pantalon', 'Pantalon classique ou jean'),
  ('Veste', 'Veste ou blazer'),
  ('Robe', 'Robe légère ou habillée'),
  ('Manteau', 'Manteau ou caban'),
  ('Costume 2 pièces', 'Veste et pantalon'),
  ('Drap', 'Drap de lit simple'),
  ('Couverture', 'Couverture ou plaid'),
  ('T-shirt', 'T-shirt ou polo'),
  ('Jupe', 'Jupe courte ou longue'),
  ('Nappe', 'Nappe de table'),
  ('Rideau', 'Rideau ou voilage')
ON CONFLICT DO NOTHING;

INSERT INTO prestations (nom, description) VALUES
  ('Nettoyage à sec', 'Nettoyage à sec solvant'),
  ('Lavage', 'Lavage en machine'),
  ('Repassage', 'Repassage seul'),
  ('Détachage', 'Détachage ciblé'),
  ('Blanchiment', 'Blanchiment blanc éclatant'),
  ('Pliage & emballage', 'Pliage et emballage final')
ON CONFLICT DO NOTHING;

-- Insérer des tarifs indicatifs pour les combinaisons les plus courantes.
-- On utilise une CTE pour récupérer les ids par nom.
WITH a AS (SELECT id, nom FROM articles),
     p AS (SELECT id, nom FROM prestations)
INSERT INTO tarifs (article_id, prestation_id, prix)
SELECT a.id, p.id, t.prix
FROM (VALUES
  ('Chemise', 'Nettoyage à sec', 1500.00),
  ('Chemise', 'Repassage', 500.00),
  ('Pantalon', 'Nettoyage à sec', 2000.00),
  ('Pantalon', 'Repassage', 700.00),
  ('Veste', 'Nettoyage à sec', 3500.00),
  ('Robe', 'Nettoyage à sec', 3000.00),
  ('Manteau', 'Nettoyage à sec', 5000.00),
  ('Costume 2 pièces', 'Nettoyage à sec', 6000.00),
  ('Drap', 'Lavage', 2500.00),
  ('Couverture', 'Lavage', 4000.00),
  ('T-shirt', 'Lavage', 1000.00),
  ('Jupe', 'Nettoyage à sec', 2500.00),
  ('Nappe', 'Lavage', 3000.00),
  ('Rideau', 'Lavage', 3500.00),
  ('T-shirt', 'Repassage', 400.00),
  ('Drap', 'Repassage', 1500.00)
) AS t(article, prestation, prix)
JOIN a ON a.nom = t.article
JOIN p ON p.nom = t.prestation
ON CONFLICT (article_id, prestation_id) DO NOTHING;