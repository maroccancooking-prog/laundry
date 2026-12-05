/*
# Schéma initial de l'application de gestion de pressing

## Objectif
Créer le schéma de base pour une application de caisse et gestion de pressing/blanchisserie:
clients, catalogue d'articles et prestations avec tarifs, commandes de dépôt/retrait,
lignes d'articles par commande, paiements, caisse (sessions, dépenses) et audit log.

## Tables créées
1. `clients` — fiches clients (particulier/professionnel), téléphone, email, adresse, notes.
2. `articles` — catalogue d'articles (chemise, pantalon, manteau, drap, couverture...).
3. `prestations` — catalogue de prestations (nettoyage à sec, lavage, repassage, détachage...).
4. `tarifs` — prix unitaire par couple article+prestation (unique).
5. `commandes` — numéro unique, client, dates dépôt/retrait prévue, statut, urgence, remise, totaux.
6. `commande_lignes` — détail article+prestation par commande, prix historisé, réserves, statut article.
7. `paiements` — encaissements (espèces/carte/chèque/virement/mobile) liés à une commande.
8. `caisse_sessions` — ouverture/clôture de caisse (fond, totaux, écart).
9. `depenses` — dépenses de caisse liées à une session.
10. `audit_log` — traçabilité des actions sensibles.

## Sécurité
- Application mono-tenant sans authentification (caisse de comptoir).
- RLS activée sur toutes les tables.
- Politiques CRUD pour `anon, authenticated` (données partagées/poste de caisse).

## Notes
- Les prix sont historisés dans `commande_lignes.prix_unitaire` au moment du dépôt.
- Les statuts de commande: recu, production, lavage, repassage, pret, partiel, retire, annule.
- Le numéro de commande est généré automatiquement au format ANNÉE-MOIS-SÉQUENCE.
*/

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  telephone text,
  email text,
  adresse text,
  type text NOT NULL DEFAULT 'particulier' CHECK (type IN ('particulier','professionnel')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prestations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tarifs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  prestation_id uuid NOT NULL REFERENCES prestations(id) ON DELETE CASCADE,
  prix numeric(10,2) NOT NULL CHECK (prix >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, prestation_id)
);

CREATE TABLE IF NOT EXISTS commandes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero text UNIQUE NOT NULL,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  date_depot timestamptz NOT NULL DEFAULT now(),
  date_retrait_prevue timestamptz NOT NULL,
  statut text NOT NULL DEFAULT 'recu' CHECK (statut IN ('recu','production','lavage','repassage','pret','partiel','retire','annule')),
  urgence boolean NOT NULL DEFAULT false,
  notes text,
  remise numeric(10,2) NOT NULL DEFAULT 0 CHECK (remise >= 0),
  montant_total numeric(10,2) NOT NULL DEFAULT 0,
  montant_paye numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commande_lignes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id uuid NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES articles(id) ON DELETE RESTRICT,
  prestation_id uuid NOT NULL REFERENCES prestations(id) ON DELETE RESTRICT,
  prix_unitaire numeric(10,2) NOT NULL CHECK (prix_unitaire >= 0),
  quantite integer NOT NULL DEFAULT 1 CHECK (quantite > 0),
  reserves text,
  statut text NOT NULL DEFAULT 'recu' CHECK (statut IN ('recu','lavage','repassage','pret','retire')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS paiements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id uuid NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  montant numeric(10,2) NOT NULL CHECK (montant > 0),
  mode text NOT NULL CHECK (mode IN ('especes','carte','cheque','virement','mobile')),
  date_paiement timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS caisse_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fond_caisse numeric(10,2) NOT NULL DEFAULT 0 CHECK (fond_caisse >= 0),
  operateur text NOT NULL DEFAULT 'Caissier',
  date_ouverture timestamptz NOT NULL DEFAULT now(),
  date_cloture timestamptz,
  total_theorique numeric(10,2),
  total_reel numeric(10,2),
  ecart numeric(10,2),
  statut text NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte','cloturee')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS depenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caisse_session_id uuid NOT NULL REFERENCES caisse_sessions(id) ON DELETE CASCADE,
  montant numeric(10,2) NOT NULL CHECK (montant > 0),
  motif text NOT NULL,
  date_depense timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  cible text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index pour les recherches fréquentes
CREATE INDEX IF NOT EXISTS idx_commandes_client ON commandes(client_id);
CREATE INDEX IF NOT EXISTS idx_commandes_statut ON commandes(statut);
CREATE INDEX IF NOT EXISTS idx_commandes_numero ON commandes(numero);
CREATE INDEX IF NOT EXISTS idx_lignes_commande ON commande_lignes(commande_id);
CREATE INDEX IF NOT EXISTS idx_paiements_commande ON paiements(commande_id);
CREATE INDEX IF NOT EXISTS idx_clients_telephone ON clients(telephone);

-- Activation RLS sur toutes les tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE prestations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarifs ENABLE ROW LEVEL SECURITY;
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE commande_lignes ENABLE ROW LEVEL SECURITY;
ALTER TABLE paiements ENABLE ROW LEVEL SECURITY;
ALTER TABLE caisse_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE depenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Fonction helper pour appliquer les 4 politiques CRUD à une table (mono-tenant)
-- On génère les politiques manuellement ci-dessous.

-- clients
DROP POLICY IF EXISTS "anon_select_clients" ON clients;
CREATE POLICY "anon_select_clients" ON clients FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_clients" ON clients;
CREATE POLICY "anon_insert_clients" ON clients FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_clients" ON clients;
CREATE POLICY "anon_update_clients" ON clients FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_clients" ON clients;
CREATE POLICY "anon_delete_clients" ON clients FOR DELETE TO anon, authenticated USING (true);

-- articles
DROP POLICY IF EXISTS "anon_select_articles" ON articles;
CREATE POLICY "anon_select_articles" ON articles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_articles" ON articles;
CREATE POLICY "anon_insert_articles" ON articles FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_articles" ON articles;
CREATE POLICY "anon_update_articles" ON articles FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_articles" ON articles;
CREATE POLICY "anon_delete_articles" ON articles FOR DELETE TO anon, authenticated USING (true);

-- prestations
DROP POLICY IF EXISTS "anon_select_prestations" ON prestations;
CREATE POLICY "anon_select_prestations" ON prestations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_prestations" ON prestations;
CREATE POLICY "anon_insert_prestations" ON prestations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_prestations" ON prestations;
CREATE POLICY "anon_update_prestations" ON prestations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_prestations" ON prestations;
CREATE POLICY "anon_delete_prestations" ON prestations FOR DELETE TO anon, authenticated USING (true);

-- tarifs
DROP POLICY IF EXISTS "anon_select_tarifs" ON tarifs;
CREATE POLICY "anon_select_tarifs" ON tarifs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_tarifs" ON tarifs;
CREATE POLICY "anon_insert_tarifs" ON tarifs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_tarifs" ON tarifs;
CREATE POLICY "anon_update_tarifs" ON tarifs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_tarifs" ON tarifs;
CREATE POLICY "anon_delete_tarifs" ON tarifs FOR DELETE TO anon, authenticated USING (true);

-- commandes
DROP POLICY IF EXISTS "anon_select_commandes" ON commandes;
CREATE POLICY "anon_select_commandes" ON commandes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_commandes" ON commandes;
CREATE POLICY "anon_insert_commandes" ON commandes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_commandes" ON commandes;
CREATE POLICY "anon_update_commandes" ON commandes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_commandes" ON commandes;
CREATE POLICY "anon_delete_commandes" ON commandes FOR DELETE TO anon, authenticated USING (true);

-- commande_lignes
DROP POLICY IF EXISTS "anon_select_lignes" ON commande_lignes;
CREATE POLICY "anon_select_lignes" ON commande_lignes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_lignes" ON commande_lignes;
CREATE POLICY "anon_insert_lignes" ON commande_lignes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_lignes" ON commande_lignes;
CREATE POLICY "anon_update_lignes" ON commande_lignes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_lignes" ON commande_lignes;
CREATE POLICY "anon_delete_lignes" ON commande_lignes FOR DELETE TO anon, authenticated USING (true);

-- paiements
DROP POLICY IF EXISTS "anon_select_paiements" ON paiements;
CREATE POLICY "anon_select_paiements" ON paiements FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_paiements" ON paiements;
CREATE POLICY "anon_insert_paiements" ON paiements FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_paiements" ON paiements;
CREATE POLICY "anon_update_paiements" ON paiements FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_paiements" ON paiements;
CREATE POLICY "anon_delete_paiements" ON paiements FOR DELETE TO anon, authenticated USING (true);

-- caisse_sessions
DROP POLICY IF EXISTS "anon_select_caisse" ON caisse_sessions;
CREATE POLICY "anon_select_caisse" ON caisse_sessions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_caisse" ON caisse_sessions;
CREATE POLICY "anon_insert_caisse" ON caisse_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_caisse" ON caisse_sessions;
CREATE POLICY "anon_update_caisse" ON caisse_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_caisse" ON caisse_sessions;
CREATE POLICY "anon_delete_caisse" ON caisse_sessions FOR DELETE TO anon, authenticated USING (true);

-- depenses
DROP POLICY IF EXISTS "anon_select_depenses" ON depenses;
CREATE POLICY "anon_select_depenses" ON depenses FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_depenses" ON depenses;
CREATE POLICY "anon_insert_depenses" ON depenses FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_depenses" ON depenses;
CREATE POLICY "anon_update_depenses" ON depenses FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_depenses" ON depenses;
CREATE POLICY "anon_delete_depenses" ON depenses FOR DELETE TO anon, authenticated USING (true);

-- audit_log (lecture/insertion uniquement, pas de modification)
DROP POLICY IF EXISTS "anon_select_audit" ON audit_log;
CREATE POLICY "anon_select_audit" ON audit_log FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_audit" ON audit_log;
CREATE POLICY "anon_insert_audit" ON audit_log FOR INSERT TO anon, authenticated WITH CHECK (true);