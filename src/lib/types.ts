export type StatutCommande =
  | 'recu'
  | 'production'
  | 'lavage'
  | 'repassage'
  | 'pret'
  | 'partiel'
  | 'retire'
  | 'annule';

export type StatutLigne =
  | 'recu'
  | 'lavage'
  | 'repassage'
  | 'pret'
  | 'retire';

export type ModePaiement =
  | 'especes'
  | 'carte'
  | 'cheque'
  | 'virement'
  | 'mobile';

export type TypeClient = 'particulier' | 'professionnel' | 'passage';

export interface Client {
  id: string;
  nom: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  type: TypeClient;
  notes: string | null;
  numero_recu: string | null;
  created_at: string;
}

export interface Article {
  id: string;
  nom: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
}

export interface ArticleOption {
  id: string;
  article_id: string;
  nom: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
}

export interface Prestation {
  id: string;
  nom: string;
  description: string | null;
  created_at: string;
}

export interface Tarif {
  id: string;
  article_id: string;
  prestation_id: string;
  prix: number;
  created_at: string;
  article?: Article;
  prestation?: Prestation;
}

export interface Commande {
  id: string;
  numero: string;
  client_id: string;
  date_depot: string;
  date_retrait_prevue: string;
  statut: StatutCommande;
  urgence: boolean;
  notes: string | null;
  remise: number;
  montant_total: number;
  montant_paye: number;
  created_at: string;
  client?: Client;
  lignes?: CommandeLigne[];
  paiements?: Paiement[];
}

export interface CommandeLigne {
  id: string;
  commande_id: string;
  article_id: string;
  article_option_id: string | null;
  article_option_nom: string | null;
  prestation_id: string;
  prix_unitaire: number;
  quantite: number;
  reserves: string | null;
  couleur: string | null;
  statut: StatutLigne;
  created_at: string;
  article?: Article;
  prestation?: Prestation;
}

export interface Paiement {
  id: string;
  commande_id: string;
  montant: number;
  mode: ModePaiement;
  date_paiement: string;
  created_at: string;
}

export interface CaisseSession {
  id: string;
  fond_caisse: number;
  operateur: string;
  date_ouverture: string;
  date_cloture: string | null;
  total_theorique: number | null;
  total_reel: number | null;
  ecart: number | null;
  statut: 'ouverte' | 'cloturee';
  created_at: string;
}

export interface Depense {
  id: string;
  caisse_session_id: string;
  montant: number;
  motif: string;
  date_depense: string;
  created_at: string;
}

export interface LigneDraft {
  article_id: string;
  article_option_id: string;
  article_option_nom: string;
  prestation_id: string;
  prix_unitaire: number;
  quantite: number;
  reserves: string;
  couleurs: string[];
}

export interface RecuCarnet {
  id: string;
  debut: number;
  fin: number;
  prochain: number;
  actif: boolean;
  created_at: string;
}
