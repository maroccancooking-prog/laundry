/*
# Ajout des images aux articles

## Changements
- Nouvelle colonne optionnelle `image_url` (texte) sur la table `articles`, utilisée pour afficher une photo de chaque article dans la galerie de sélection.
- Renseignement des photos pour les 12 articles existants du catalogue.

## Sécurité
- Aucun changement de droits ni de politiques : la table `articles` garde ses règles actuelles.

## Notes
- Les articles créés sans photo continuent de fonctionner et s'affichent avec une icône de remplacement.
*/

ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_url text;

UPDATE articles SET image_url = 'https://images.pexels.com/photos/13381986/pexels-photo-13381986.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Chemise';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/13094233/pexels-photo-13094233.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Costume 2 pièces';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/6462892/pexels-photo-6462892.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Couverture';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/31034512/pexels-photo-31034512.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Drap';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/6061727/pexels-photo-6061727.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Jupe';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/8743972/pexels-photo-8743972.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Manteau';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/28937080/pexels-photo-28937080.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Nappe';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/18533669/pexels-photo-18533669.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Pantalon';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/38241320/pexels-photo-38241320.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Rideau';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/8743972/pexels-photo-8743972.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Robe';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/8146450/pexels-photo-8146450.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'T-shirt';
UPDATE articles SET image_url = 'https://images.pexels.com/photos/13094233/pexels-photo-13094233.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE nom = 'Veste';
