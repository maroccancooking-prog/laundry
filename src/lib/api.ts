import { supabase } from './supabase';
import {
  Article,
  Client,
  Commande,
  CommandeLigne,
  CaisseSession,
  Depense,
  LigneDraft,
  ModePaiement,
  Paiement,
  Prestation,
  RecuCarnet,
  Tarif,
  ArticleOption,
} from './types';

export async function fetchArticles(): Promise<Article[]> {
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .order('nom');
  if (error) throw error;
  return data ?? [];
}

export async function creerArticle(input: {
  nom: string;
  description?: string | null;
  image_url?: string | null;
  tarifs: { prestation_id: string; prix: number }[];
}): Promise<Article> {
  const { data, error } = await supabase
    .from('articles')
    .insert({
      nom: input.nom,
      description: input.description || null,
      image_url: input.image_url || null,
    })
    .select('*')
    .single();
  if (error) throw error;

  if (input.tarifs.length > 0) {
    const rows = input.tarifs.map((t) => ({
      article_id: data.id,
      prestation_id: t.prestation_id,
      prix: t.prix,
    }));
    const { error: errTarif } = await supabase.from('tarifs').insert(rows);
    if (errTarif) throw errTarif;
  }

  return data;
}

const PHOTO_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function uploadArticlePhoto(file: File): Promise<string> {
  const extension = PHOTO_EXTENSIONS[file.type];
  if (!extension) throw new Error('Format de photo non accepté (JPEG, PNG ou WebP)');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from('article-photos')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  const { data } = supabase.storage.from('article-photos').getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchPrestations(): Promise<Prestation[]> {
  const { data, error } = await supabase
    .from('prestations')
    .select('*')
    .order('nom');
  if (error) throw error;
  return data ?? [];
}

export interface CouleurPersonnalisee {
  id: string;
  nom: string;
  hex: string;
}

export async function fetchCouleursPersonnalisees(): Promise<CouleurPersonnalisee[]> {
  const { data, error } = await supabase
    .from('couleurs_personnalisees')
    .select('*')
    .order('nom');
  if (error) throw error;
  return data ?? [];
}

export async function creerCouleurPersonnalisee(
  nom: string,
  hex: string
): Promise<CouleurPersonnalisee> {
  const { data, error } = await supabase
    .from('couleurs_personnalisees')
    .upsert(
      { nom, hex },
      { onConflict: 'nom', ignoreDuplicates: false }
    )
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function supprimerCouleurPersonnalisee(id: string): Promise<void> {
  const { error } = await supabase
    .from('couleurs_personnalisees')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

export async function fetchTarifs(): Promise<Tarif[]> {
  const { data, error } = await supabase
    .from('tarifs')
    .select('*, article:articles(*), prestation:prestations(*)')
    .order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function fetchArticleOptions(articleId: string): Promise<ArticleOption[]> {
  const { data, error } = await supabase
    .from('article_options')
    .select('*')
    .eq('article_id', articleId)
    .order('nom');
  if (error) throw error;
  return data ?? [];
}

export async function creerArticleOption(input: {
  article_id: string;
  nom: string;
  description?: string | null;
  image_url?: string | null;
}): Promise<ArticleOption> {
  const { data, error } = await supabase
    .from('article_options')
    .insert({
      article_id: input.article_id,
      nom: input.nom,
      description: input.description || null,
      image_url: input.image_url || null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function modifierArticleOption(
  id: string,
  patch: { nom?: string; description?: string | null; image_url?: string | null }
): Promise<void> {
  const { error } = await supabase
    .from('article_options')
    .update({
      ...(patch.nom !== undefined ? { nom: patch.nom } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.image_url !== undefined ? { image_url: patch.image_url } : {}),
    })
    .eq('id', id);
  if (error) throw error;
}

export async function supprimerArticleOption(id: string): Promise<void> {
  const { error } = await supabase.from('article_options').delete().eq('id', id);
  if (error) throw error;
}

export async function uploadArticleOptionPhoto(file: File): Promise<string> {
  const extension = PHOTO_EXTENSIONS[file.type];
  if (!extension) throw new Error('Format de photo non accepté (JPEG, PNG ou WebP)');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from('article-option-photos')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  const { data } = supabase.storage.from('article-option-photos').getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function searchClients(q: string): Promise<Client[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .or(`nom.ilike.%${q}%,telephone.ilike.%${q}%`)
    .order('nom')
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

export async function createClient(input: {
  nom?: string | null;
  telephone?: string | null;
  email?: string | null;
  adresse?: string | null;
  type?: 'particulier' | 'professionnel' | 'passage';
  notes?: string | null;
}): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .insert({
      nom: input.nom || null,
      telephone: input.telephone || null,
      email: input.email || null,
      adresse: input.adresse || null,
      type: input.type || 'particulier',
      notes: input.notes || null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateClient(
  id: string,
  patch: Partial<Client>
): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function fetchClient(id: string): Promise<Client | null> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchCommandesByClient(clientId: string): Promise<Commande[]> {
  const { data, error } = await supabase
    .from('commandes')
    .select('*, client:clients(*), lignes:commande_lignes(*, article:articles(*), prestation:prestations(*)), paiements:paiements(*)')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchCommandes(filters?: {
  statut?: string;
  urgence?: boolean;
  recherche?: string;
  limit?: number;
}): Promise<Commande[]> {
  let q = supabase
    .from('commandes')
    .select('*, client:clients(*), lignes:commande_lignes(*), paiements:paiements(*)')
    .order('created_at', { ascending: false });
  if (filters?.statut) q = q.eq('statut', filters.statut);
  if (filters?.urgence) q = q.eq('urgence', true);
  if (filters?.limit) q = q.limit(filters.limit);
  if (filters?.recherche) {
    q = q.or(`numero.ilike.%${filters.recherche}%`);
  }
  const { data, error } = await q;
  if (error) throw error;
  let rows = data ?? [];
  if (filters?.recherche) {
    const r = filters.recherche.toLowerCase();
    rows = rows.filter(
      (c) =>
        c.numero.toLowerCase().includes(r) ||
        (c.client?.nom || '').toLowerCase().includes(r) ||
        (c.client?.telephone || '').includes(r)
    );
  }
  return rows;
}

export async function fetchCommande(id: string): Promise<Commande | null> {
  const { data, error } = await supabase
    .from('commandes')
    .select('*, client:clients(*), lignes:commande_lignes(*, article:articles(*), prestation:prestations(*)), paiements:paiements(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchSuiviCommande(id: string): Promise<Pick<Commande, 'id' | 'numero' | 'statut' | 'date_retrait_prevue' | 'urgence'> | null> {
  const { data, error } = await supabase
    .from('commandes')
    .select('id, numero, statut, date_retrait_prevue, urgence')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function genererNumeroCommande(): Promise<string> {
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const { data, error } = await supabase
    .from('commandes')
    .select('numero')
    .like('numero', `${prefix}%`)
    .order('numero', { ascending: false })
    .limit(1);
  if (error) throw error;
  let seq = 1;
  if (data && data.length > 0) {
    const last = data[0].numero;
    const parts = last.split('-');
    const n = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(n)) seq = n + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

export async function creerCommande(input: {
  client_id: string;
  date_retrait_prevue: string;
  urgence: boolean;
  notes?: string | null;
  remise: number;
  lignes: LigneDraft[];
}): Promise<Commande> {
  const montant_total = input.lignes.reduce(
    (sum, l) => sum + l.prix_unitaire * l.quantite,
    0
  );
  const numero = await genererNumeroCommande();

  const { data: commande, error: errCmd } = await supabase
    .from('commandes')
    .insert({
      numero,
      client_id: input.client_id,
      date_retrait_prevue: input.date_retrait_prevue,
      urgence: input.urgence,
      notes: input.notes || null,
      remise: input.remise,
      montant_total,
      montant_paye: 0,
      statut: 'recu',
    })
    .select('*')
    .single();
  if (errCmd) throw errCmd;
  if (!commande) throw new Error('Impossible de créer la commande');

  const lignes = input.lignes.map((l) => ({
    commande_id: commande.id,
    article_id: l.article_id,
    article_option_id: l.article_option_id || null,
    article_option_nom: l.article_option_nom || null,
    prestation_id: l.prestation_id,
    prix_unitaire: l.prix_unitaire,
    quantite: l.quantite,
    reserves: l.reserves || null,
    couleur: l.couleurs.join(', ') || null,
    statut: 'recu',
  }));
  const { error: errLignes } = await supabase
    .from('commande_lignes')
    .insert(lignes);
  if (errLignes) throw errLignes;

  await logAudit('creation_commande', commande.numero, {
    client_id: input.client_id,
    montant_total,
    lignes: lignes.length,
  });

  return fetchCommande(commande.id) as Promise<Commande>;
}

export async function encaisserPaiement(input: {
  commande_id: string;
  montant: number;
  mode: ModePaiement;
}): Promise<Paiement> {
  const { data, error } = await supabase
    .from('paiements')
    .insert({
      commande_id: input.commande_id,
      montant: input.montant,
      mode: input.mode,
    })
    .select('*')
    .single();
  if (error) throw error;

  const { data: cmd } = await supabase
    .from('commandes')
    .select('montant_paye')
    .eq('id', input.commande_id)
    .maybeSingle();
  if (cmd) {
    const nouveau = (cmd.montant_paye || 0) + input.montant;
    await supabase
      .from('commandes')
      .update({ montant_paye: nouveau })
      .eq('id', input.commande_id);
  }

  await logAudit('encaissement', input.commande_id, {
    montant: input.montant,
    mode: input.mode,
  });

  return data;
}

export async function changerStatutCommande(
  id: string,
  statut: Commande['statut']
): Promise<void> {
  const { error } = await supabase.from('commandes').update({ statut }).eq('id', id);
  if (error) throw error;
  await logAudit('changement_statut', id, { statut });
}

export async function changerStatutLigne(
  id: string,
  statut: CommandeLigne['statut']
): Promise<void> {
  const { error } = await supabase
    .from('commande_lignes')
    .update({ statut })
    .eq('id', id);
  if (error) throw error;
}

export async function retirerCommande(id: string): Promise<void> {
  const { error: err1 } = await supabase
    .from('commande_lignes')
    .update({ statut: 'retire' })
    .eq('commande_id', id);
  if (err1) throw err1;
  const { error: err2 } = await supabase
    .from('commandes')
    .update({ statut: 'retire' })
    .eq('id', id);
  if (err2) throw err2;
  await logAudit('retrait_commande', id, {});
}

export async function logAudit(
  action: string,
  cible: string | null,
  details: Record<string, unknown>
): Promise<void> {
  await supabase.from('audit_log').insert({
    action,
    cible,
    details,
  });
}

export async function fetchDashboardStats(): Promise<{
  caJour: number;
  commandesJour: number;
  enCours: number;
  pretes: number;
  enRetard: number;
  impayes: number;
  urgence: number;
  topPrestations: { nom: string; total: number; count: number }[];
  evolution: { date: string; total: number }[];
}> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const { data: cmdJour } = await supabase
    .from('commandes')
    .select('id, montant_total, montant_paye, statut, date_depot')
    .gte('date_depot', startOfDay.toISOString())
    .lte('date_depot', endOfDay.toISOString());

  const { data: paiementsJour } = await supabase
    .from('paiements')
    .select('montant, date_paiement')
    .gte('date_paiement', startOfDay.toISOString())
    .lte('date_paiement', endOfDay.toISOString());

  const { data: actives } = await supabase
    .from('commandes')
    .select('id, statut, date_retrait_prevue, urgence, montant_total, montant_paye')
    .in('statut', ['recu', 'production', 'lavage', 'repassage', 'pret', 'partiel']);

  const { data: lignes } = await supabase
    .from('commande_lignes')
    .select('id, prestation_id, prix_unitaire, quantite, prestation:prestations(nom)');

  const caJour = (paiementsJour ?? []).reduce((s, p) => s + Number(p.montant), 0);
  const commandesJour = cmdJour?.length ?? 0;
  const activesList = actives ?? [];
  const enCours = activesList.filter((c) =>
    ['recu', 'production', 'lavage', 'repassage'].includes(c.statut)
  ).length;
  const pretes = activesList.filter((c) => c.statut === 'pret').length;
  const urgence = activesList.filter((c) => c.urgence).length;
  const enRetard = activesList.filter((c) => {
    if (c.statut === 'pret') return false;
    return new Date(c.date_retrait_prevue) < new Date();
  }).length;
  const impayes = activesList.filter(
    (c) => Number(c.montant_total) - Number(c.montant_paye) > 0
  ).length;

  const parPrestation = new Map<string, { total: number; count: number }>();
  (lignes ?? []).forEach((l: any) => {
    const nom = l.prestation?.nom || 'Inconnue';
    const key = nom;
    const cur = parPrestation.get(key) || { total: 0, count: 0 };
    cur.total += Number(l.prix_unitaire) * Number(l.quantite);
    cur.count += 1;
    parPrestation.set(key, cur);
  });
  const topPrestations = Array.from(parPrestation.entries())
    .map(([nom, v]) => ({ nom, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const evolution: { date: string; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const total = (paiementsJour ?? [])
      .filter((p) => {
        const pd = new Date(p.date_paiement);
        return pd >= d && pd < next;
      })
      .reduce((s, p) => s + Number(p.montant), 0);
    evolution.push({
      date: d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' }),
      total,
    });
  }

  return {
    caJour,
    commandesJour,
    enCours,
    pretes,
    enRetard,
    impayes,
    urgence,
    topPrestations,
    evolution,
  };
}

export async function fetchCaisseActive(): Promise<CaisseSession | null> {
  const { data, error } = await supabase
    .from('caisse_sessions')
    .select('*')
    .eq('statut', 'ouverte')
    .order('date_ouverture', { ascending: false })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function ouvrirCaisse(fond: number, operateur: string): Promise<CaisseSession> {
  const { data, error } = await supabase
    .from('caisse_sessions')
    .insert({ fond_caisse: fond, operateur, statut: 'ouverte' })
    .select('*')
    .single();
  if (error) throw error;
  await logAudit('ouverture_caisse', data.id, { fond, operateur });
  return data;
}

export async function clôturerCaisse(
  id: string,
  totalReel: number
): Promise<CaisseSession> {
  const { data: session } = await supabase
    .from('caisse_sessions')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!session) throw new Error('Session introuvable');

  const { data: paiements } = await supabase
    .from('paiements')
    .select('montant, mode, date_paiement')
    .gte('date_paiement', session.date_ouverture);
  const { data: depenses } = await supabase
    .from('depenses')
    .select('montant')
    .eq('caisse_session_id', id);

  const totalEspeces = (paiements ?? [])
    .filter((p) => p.mode === 'especes')
    .reduce((s, p) => s + Number(p.montant), 0);
  const totalDepenses = (depenses ?? []).reduce((s, d) => s + Number(d.montant), 0);
  const totalTheorique = Number(session.fond_caisse) + totalEspeces - totalDepenses;
  const ecart = totalReel - totalTheorique;

  const { data, error } = await supabase
    .from('caisse_sessions')
    .update({
      statut: 'cloturee',
      date_cloture: new Date().toISOString(),
      total_theorique: totalTheorique,
      total_reel: totalReel,
      ecart,
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  await logAudit('cloture_caisse', id, { totalReel, totalTheorique, ecart });
  return data;
}

export async function ajouterDepense(
  caisseSessionId: string,
  montant: number,
  motif: string
): Promise<Depense> {
  const { data, error } = await supabase
    .from('depenses')
    .insert({ caisse_session_id: caisseSessionId, montant, motif })
    .select('*')
    .single();
  if (error) throw error;
  await logAudit('depense', caisseSessionId, { montant, motif });
  return data;
}

export async function fetchDepenses(sessionId: string): Promise<Depense[]> {
  const { data, error } = await supabase
    .from('depenses')
    .select('*')
    .eq('caisse_session_id', sessionId)
    .order('date_depense', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPaiementsDepuis(date: string): Promise<
  (Paiement & { commande: { numero: string } | null })[]
> {
  const { data, error } = await supabase
    .from('paiements')
    .select('*, commande:commandes(numero)')
    .gte('date_paiement', date)
    .order('date_paiement', { ascending: false });
  if (error) throw error;
  return (data ?? []) as any;
}

export async function fetchCarnetsRecus(): Promise<RecuCarnet[]> {
  const { data, error } = await supabase
    .from('recus_carnets')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchCarnetActif(): Promise<RecuCarnet | null> {
  const { data, error } = await supabase
    .from('recus_carnets')
    .select('*')
    .eq('actif', true)
    .order('created_at', { ascending: false })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function creerCarnetRecus(debut: number): Promise<RecuCarnet> {
  const fin = debut + 99;
  const { error: updErr } = await supabase
    .from('recus_carnets')
    .update({ actif: false })
    .eq('actif', true);
  if (updErr) throw updErr;
  const { data, error } = await supabase
    .from('recus_carnets')
    .insert({ debut, fin, prochain: debut, actif: true })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function activerCarnetRecus(id: string): Promise<void> {
  const { error: updErr } = await supabase
    .from('recus_carnets')
    .update({ actif: false })
    .eq('actif', true);
  if (updErr) throw updErr;
  const { error } = await supabase
    .from('recus_carnets')
    .update({ actif: true })
    .eq('id', id);
  if (error) throw error;
}

export async function nextNumeroRecu(): Promise<string> {
  const { data, error } = await supabase.rpc('next_numero_recu');
  if (error) throw error;
  return data as string;
}

export async function creerClientPassage(): Promise<Client> {
  const numeroRecu = await nextNumeroRecu();
  const { data, error } = await supabase
    .from('clients')
    .insert({
      nom: null,
      telephone: null,
      type: 'passage',
      numero_recu: numeroRecu,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
