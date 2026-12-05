/*
# Ajout du type de client "passage"

## Objectif
Permettre la création d'un client de passage (walk-in) identifié uniquement
par le numéro de reçu, sans nom ni téléphone obligatoires.

## Modification
- La contrainte CHECK sur clients.type est étendue pour accepter 'passage'
  en plus de 'particulier' et 'professionnel'.
- Le nom devient nullable pour permettre un client sans nom.
*/

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_type_check;
ALTER TABLE clients ADD CONSTRAINT clients_type_check
  CHECK (type IN ('particulier','professionnel','passage'));
ALTER TABLE clients ALTER COLUMN nom DROP NOT NULL;