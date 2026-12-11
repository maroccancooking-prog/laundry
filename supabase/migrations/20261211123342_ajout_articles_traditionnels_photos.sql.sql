/*
# Ajout de 8 nouveaux articles traditionnels avec photos

## Objectif
Enrichir le catalogue d'articles avec des vêtements traditionnels marocains et
d'autres pièces courantes, chacun avec sa photo pour la grille de sélection
visuelle du dépôt.

## Données insérées (table `articles`)
- Jalaba femme, Jalaba homme, Kaftan, Jabadore, Jacket doudoune,
  Foulard, Labssa 2 pièces, Dara3iya homme
- Chaque article a une `image_url` (photo Pexels) et une description.

## Tarifs (table `tarifs`)
- Tarifs indicatifs en MAD pour les prestations les plus courantes
  (Lavage, Repassage, Nettoyage à sec) selon le type d'article.

## Sécurité
- Aucun changement de schéma ni de policy : simple insertion de données
  idempotente (INSERT ... WHERE NOT EXISTS).
*/

INSERT INTO articles (nom, description, image_url)
SELECT v.nom, v.description, v.image_url
FROM (VALUES
  ('Jalaba femme', 'Jalaba traditionnelle femme',
   'https://images.pexels.com/photos/33408992/pexels-photo-33408992.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Jalaba homme', 'Jalaba traditionnelle homme',
   'https://images.pexels.com/photos/36591030/pexels-photo-36591030.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Kaftan', 'Kaftan traditionnel brodé',
   'https://images.pexels.com/photos/30457747/pexels-photo-30457747.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Jabadore', 'Jabadore traditionnel',
   'https://images.pexels.com/photos/35790409/pexels-photo-35790409.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Jacket doudoune', 'Doudoune ou jacket matelassé',
   'https://images.pexels.com/photos/16430970/pexels-photo-16430970.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Foulard', 'Foulard ou voile',
   'https://images.pexels.com/photos/30992409/pexels-photo-30992409.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Labssa 2 pièces', 'Labssa en deux pièces',
   'https://images.pexels.com/photos/33203841/pexels-photo-33203841.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  ('Dara3iya homme', 'Dara3iya traditionnelle homme',
   'https://images.pexels.com/photos/19853518/pexels-photo-19853518.jpeg?auto=compress&cs=tinysrgb&h=650&w=940')
) AS v(nom, description, image_url)
WHERE NOT EXISTS (SELECT 1 FROM articles a WHERE a.nom = v.nom);

WITH v(article, prestation, prix) AS (VALUES
  ('Jalaba femme', 'Lavage', 15.00),
  ('Jalaba femme', 'Repassage', 8.00),
  ('Jalaba femme', 'Nettoyage à sec', 30.00),
  ('Jalaba homme', 'Lavage', 15.00),
  ('Jalaba homme', 'Repassage', 8.00),
  ('Jalaba homme', 'Nettoyage à sec', 30.00),
  ('Kaftan', 'Nettoyage à sec', 60.00),
  ('Kaftan', 'Repassage', 15.00),
  ('Jabadore', 'Nettoyage à sec', 50.00),
  ('Jabadore', 'Lavage', 20.00),
  ('Jacket doudoune', 'Lavage', 25.00),
  ('Jacket doudoune', 'Nettoyage à sec', 40.00),
  ('Foulard', 'Lavage', 5.00),
  ('Foulard', 'Repassage', 3.00),
  ('Labssa 2 pièces', 'Lavage', 20.00),
  ('Labssa 2 pièces', 'Repassage', 10.00),
  ('Labssa 2 pièces', 'Nettoyage à sec', 40.00),
  ('Dara3iya homme', 'Lavage', 15.00),
  ('Dara3iya homme', 'Repassage', 8.00),
  ('Dara3iya homme', 'Nettoyage à sec', 30.00)
)
INSERT INTO tarifs (article_id, prestation_id, prix)
SELECT a.id, p.id, v.prix
FROM v
JOIN articles a ON a.nom = v.article
JOIN prestations p ON p.nom = v.prestation
WHERE NOT EXISTS (
  SELECT 1 FROM tarifs t
  WHERE t.article_id = a.id AND t.prestation_id = p.id
);
