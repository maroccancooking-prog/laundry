import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Search,
  Shirt,
  Printer,
  Check,
  UserPlus,
  UserCheck,
  Clock,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
  Badge,
} from '@/components/ui';
import {
  fetchArticles,
  fetchPrestations,
  fetchTarifs,
  searchClients,
  createClient,
  creerClientPassage as apiCreerClientPassage,
  fetchCarnetActif,
  creerCommande,
  encaisserPaiement,
} from '@/lib/api';
import { ArticlePhotoGrid } from '@/components/ArticlePicker';
import { ArticleOptionModal } from '@/components/ArticleOptionPicker';
import { ColorPalette } from '@/components/ColorPalette';
import { Article, Client, LigneDraft, Prestation, RecuCarnet, Tarif } from '@/lib/types';
import { formatMAD } from '@/lib/format';
import { Page } from '@/components/Navigation';
import { Ticket } from '@/components/Ticket';

export function Depot({ setPage }: { setPage: (p: Page) => void }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [prestations, setPrestations] = useState<Prestation[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [loading, setLoading] = useState(true);

  const [client, setClient] = useState<Client | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [clientResults, setClientResults] = useState<Client[]>([]);
  const [searching, setSearching] = useState(false);
  const [showNewClient, setShowNewClient] = useState(false);
  const [creatingPassage, setCreatingPassage] = useState(false);
  const [carnetActif, setCarnetActif] = useState<RecuCarnet | null>(null);
  const carnetAlerteDejaJouee = useRef(false);

  const [lignes, setLignes] = useState<LigneDraft[]>([]);
  const [dateRetrait, setDateRetrait] = useState('');
  const [heureRetrait, setHeureRetrait] = useState('18:00');
  const [urgence, setUrgence] = useState(false);
  const [notes, setNotes] = useState('');
  const [remise, setRemise] = useState('');

  const [showPaiement, setShowPaiement] = useState(false);
  const [optionPour, setOptionPour] = useState<{ idx: number; article: Article } | null>(null);
  const [commandeId, setCommandeId] = useState<string | null>(null);
  const [ticketData, setTicketData] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [a, p, t, ca] = await Promise.all([
          fetchArticles(),
          fetchPrestations(),
          fetchTarifs(),
          fetchCarnetActif(),
        ]);
        setArticles(a);
        setPrestations(p);
        setTarifs(t);
        setCarnetActif(ca);
      } finally {
        setLoading(false);
      }
    })();

    const now = new Date();
    now.setDate(now.getDate() + 2);
    setDateRetrait(now.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (!clientSearch.trim()) {
      setClientResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await searchClients(clientSearch.trim());
        setClientResults(r);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [clientSearch]);

  function jouerAlerteSonore() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const jouerBip = (frequence: number, debut: number, duree: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = frequence;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0, ctx.currentTime + debut);
        gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + debut + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + debut + duree);
        osc.start(ctx.currentTime + debut);
        osc.stop(ctx.currentTime + debut + duree);
      };
      jouerBip(880, 0, 0.15);
      jouerBip(880, 0.25, 0.15);
      jouerBip(660, 0.5, 0.3);
      setTimeout(() => ctx.close(), 1000);
    } catch {
      // AudioContext non disponible (navigateur restrictif) — silencieux
    }
  }

  useEffect(() => {
    if (!carnetActif) return;
    const restants = Math.max(0, carnetActif.fin - carnetActif.prochain + 1);
    if (restants < 10 && !carnetAlerteDejaJouee.current) {
      carnetAlerteDejaJouee.current = true;
      jouerAlerteSonore();
    }
    if (restants >= 10) {
      carnetAlerteDejaJouee.current = false;
    }
  }, [carnetActif]);

  const tarifMap = useMemo(() => {
    const m = new Map<string, number>();
    tarifs.forEach((t) => m.set(`${t.article_id}|${t.prestation_id}`, Number(t.prix)));
    return m;
  }, [tarifs]);

  function prixPour(articleId: string, prestationId: string): number {
    return tarifMap.get(`${articleId}|${prestationId}`) ?? 0;
  }

  const sousTotal = lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0);
  const remiseVal = parseFloat(remise) || 0;
  const total = Math.max(0, sousTotal - remiseVal);

  function ajouterLigne() {
    if (articles.length === 0 || prestations.length === 0) return;
    const a = articles[0];
    const p = prestations[0];
    setLignes([
      ...lignes,
      {
        article_id: a.id,
        article_option_id: '',
        article_option_nom: '',
        prestation_id: p.id,
        prix_unitaire: prixPour(a.id, p.id),
        quantite: 1,
        reserves: '',
        couleurs: [],
      },
    ]);
    setOptionPour({ idx: lignes.length, article: a });
  }

  function modifierLigne(idx: number, patch: Partial<LigneDraft>) {
    const next = [...lignes];
    next[idx] = { ...next[idx], ...patch };
    if (patch.article_id || patch.prestation_id) {
      next[idx].prix_unitaire = prixPour(next[idx].article_id, next[idx].prestation_id);
    }
    setLignes(next);
  }

  function basculerCouleur(idx: number, couleur: string) {
    const l = lignes[idx];
    const max = l.quantite;
    const dejaLa = l.couleurs.includes(couleur);
    if (dejaLa) {
      modifierLigne(idx, { couleurs: l.couleurs.filter((c) => c !== couleur) });
    } else if (l.couleurs.length < max) {
      modifierLigne(idx, { couleurs: [...l.couleurs, couleur] });
    }
  }

  function ajusterQuantite(idx: number, valeur: number) {
    const qte = Math.max(1, valeur);
    const l = lignes[idx];
    const patch: Partial<LigneDraft> = { quantite: qte };
    if (l.couleurs.length > qte) patch.couleurs = l.couleurs.slice(0, qte);
    modifierLigne(idx, patch);
  }

  function supprimerLigne(idx: number) {
    setLignes(lignes.filter((_, i) => i !== idx));
  }

  async function creerClientPassage() {
    setCreatingPassage(true);
    setError(null);
    try {
      const c = await apiCreerClientPassage();
      setClient(c);
      setClientSearch('');
      setClientResults([]);
      const ca = await fetchCarnetActif();
      setCarnetActif(ca);
    } catch (err: any) {
      setError(err.message || 'Impossible de créer le client de passage');
    } finally {
      setCreatingPassage(false);
    }
  }

  async function validerDepot(payementInitial?: { montant: number; mode: any }) {
    setError(null);
    if (!client) {
      setError('Sélectionnez ou créez un client');
      return;
    }
    if (lignes.length === 0) {
      setError('Ajoutez au moins un article');
      return;
    }
    if (!dateRetrait) {
      setError('Indiquez une date de retrait');
      return;
    }
    setSaving(true);
    try {
      const iso = new Date(`${dateRetrait}T${heureRetrait || '12:00'}`).toISOString();
      const cmd = await creerCommande({
        client_id: client.id,
        date_retrait_prevue: iso,
        urgence,
        notes: notes.trim() || null,
        remise: remiseVal,
        lignes,
      });
      if (payementInitial && payementInitial.montant > 0) {
        await encaisserPaiement({
          commande_id: cmd.id,
          montant: payementInitial.montant,
          mode: payementInitial.mode,
        });
      }
      setCommandeId(cmd.id);
      setTicketData(cmd);
      setShowPaiement(false);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création');
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setClient(null);
    setClientSearch('');
    setLignes([]);
    setRemise('');
    setNotes('');
    setUrgence(false);
    setCommandeId(null);
    setTicketData(null);
    setError(null);
  }

  if (loading) return <Spinner />;

  if (ticketData && commandeId) {
    return (
      <div className="space-y-6">
        <Card className="p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Dépôt enregistré</h2>
          <p className="text-sm text-slate-500 mt-1">
            Commande <span className="font-mono font-semibold">{ticketData.numero}</span> créée avec succès.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Imprimer le ticket
            </Button>
            <Button onClick={() => { reset(); }}>
              <Plus className="w-4 h-4" /> Nouveau dépôt
            </Button>
            <Button variant="secondary" onClick={() => setPage('commandes')}>
              Voir les commandes
            </Button>
          </div>
        </Card>
        <div className="flex justify-center print:block">
          <Ticket commande={ticketData} client={client} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Nouveau dépôt</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enregistrez une nouvelle commande en moins d'une minute
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-50 text-rose-700 rounded-xl p-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {carnetActif && (() => {
        const restants = Math.max(0, carnetActif.fin - carnetActif.prochain + 1);
        if (restants >= 10) return null;
        const epuise = restants === 0;
        return (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl p-4 text-sm ${
              epuise
                ? 'bg-rose-50 border border-rose-200 text-rose-700'
                : 'bg-amber-50 border border-amber-200 text-amber-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <div className="font-semibold">
                  {epuise
                    ? 'Carnet de reçus épuisé'
                    : `Carnet de reçus bientôt épuisé — ${restants} numéro${restants > 1 ? 's' : ''} restant${restants > 1 ? 's' : ''}`}
                </div>
                <div className="text-xs mt-0.5 opacity-80">
                  {epuise
                    ? "Aucun numéro disponible. Créez un nouveau carnet pour continuer à enregistrer des clients de passage."
                    : `Prochain numéro : ${carnetActif.prochain.toString().padStart(4, '0')} · Dernier : ${carnetActif.fin.toString().padStart(4, '0')}`}
                </div>
              </div>
            </div>
            <Button
              size="sm"
              variant={epuise ? 'primary' : 'outline'}
              onClick={() => setPage('recus')}
              className={epuise ? '' : 'border-amber-300 text-amber-700 hover:bg-amber-100'}
            >
              Gérer les carnets
            </Button>
          </div>
        );
      })()}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Client */}
          <Card className="p-5">
            <h2 className="font-semibold text-slate-800 mb-3">1. Client</h2>
            {client ? (
              <div className="flex items-center justify-between bg-teal-50 rounded-xl p-3">
                <div>
                  <div className="font-semibold text-slate-800">
                    {client.nom || 'Client de passage'}
                  </div>
                  <div className="text-sm text-slate-500">
                    {client.telephone || (client.type === 'passage' ? 'Pas de téléphone' : 'Pas de téléphone')} · {client.type === 'passage' ? 'Passage' : client.type}
                    {client.numero_recu && (
                      <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 text-xs font-semibold">
                        Reçu n° {client.numero_recu}
                      </span>
                    )}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { setClient(null); setClientSearch(''); }}>
                  Changer
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Rechercher par nom ou téléphone..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                {searching && <p className="text-xs text-slate-400">Recherche...</p>}
                {clientResults.length > 0 && (
                  <div className="space-y-1 max-h-52 overflow-y-auto">
                    {clientResults.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => { setClient(c); setClientSearch(''); setClientResults([]); }}
                        className="w-full text-left p-3 rounded-xl hover:bg-slate-50 border border-slate-200"
                      >
                        <div className="font-medium text-slate-800">{c.nom || 'Client de passage'}</div>
                        <div className="text-xs text-slate-500">
                          {c.telephone || '—'} · {c.type === 'passage' ? 'Passage' : c.type}
                          {c.numero_recu && ` · Reçu n° ${c.numero_recu}`}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setShowNewClient(true)}>
                    <UserPlus className="w-4 h-4" /> Créer un nouveau client
                  </Button>
                  <Button size="sm" variant="secondary" onClick={creerClientPassage} disabled={creatingPassage}>
                    <UserCheck className="w-4 h-4" /> Client de passage
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Articles */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-800">2. Articles & prestations</h2>
              <Button size="sm" onClick={ajouterLigne} disabled={articles.length === 0}>
                <Plus className="w-4 h-4" /> Ajouter
              </Button>
            </div>

            {lignes.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Shirt className="w-10 h-10 mx-auto mb-2 text-slate-200" />
                <p className="text-sm">Aucun article ajouté</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lignes.map((l, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">
                        {articles.find((a) => a.id === l.article_id)?.nom ?? 'Article'}
                        {l.article_option_nom && (
                          <span className="ml-1.5 text-xs font-medium text-teal-700">· {l.article_option_nom}</span>
                        )}
                      </span>
                      <button
                        onClick={() => supprimerLigne(idx)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ArticlePhotoGrid
                      articles={articles}
                      selectedId={l.article_id}
                      onSelect={(a) => setOptionPour({ idx, article: a })}
                    />
                    <div className="flex flex-col md:flex-row md:items-start gap-3">
                      <div className="md:w-1/2">
                        <span className="block text-xs font-medium text-slate-500 mb-1.5">
                          Couleurs ({l.couleurs.length}/{l.quantite})
                        </span>
                        <ColorPalette
                          selectedColors={l.couleurs}
                          max={l.quantite}
                          onToggle={(c) => basculerCouleur(idx, c)}
                        />
                      </div>
                      <div className="md:w-1/2">
                        <span className="block text-xs font-medium text-slate-500 mb-1.5">Prestation</span>
                        <Select
                          value={l.prestation_id}
                          onChange={(e) => modifierLigne(idx, { prestation_id: e.target.value })}
                        >
                          {prestations.map((p) => (
                            <option key={p.id} value={p.id}>{p.nom}</option>
                          ))}
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 items-end">
                      <Input
                        label="Qté"
                        type="number"
                        min="1"
                        value={l.quantite}
                        onChange={(e) => ajusterQuantite(idx, parseInt(e.target.value) || 1)}
                      />
                      <Input
                        label="Prix unit."
                        type="number"
                        step="0.01"
                        value={l.prix_unitaire}
                        onChange={(e) => modifierLigne(idx, { prix_unitaire: parseFloat(e.target.value) || 0 })}
                      />
                      <div>
                        <div className="text-xs text-slate-500 mb-1.5">Total</div>
                        <div className="font-semibold text-slate-800 py-2.5">
                          {formatMAD(l.prix_unitaire * l.quantite)}
                        </div>
                      </div>
                    </div>
                    <Input
                      label="Réserves (taches, boutons...)"
                      value={l.reserves}
                      onChange={(e) => modifierLigne(idx, { reserves: e.target.value })}
                      placeholder="Optionnel"
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Options */}
          <Card className="p-5">
            <h2 className="font-semibold text-slate-800 mb-3">3. Options</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Date de retrait"
                type="date"
                value={dateRetrait}
                onChange={(e) => setDateRetrait(e.target.value)}
              />
              <Input
                label="Heure de retrait"
                type="time"
                value={heureRetrait}
                onChange={(e) => setHeureRetrait(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 mt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={urgence}
                onChange={(e) => setUrgence(e.target.checked)}
                className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <span className="text-sm text-slate-700">Commande urgente (priorité production)</span>
            </label>
            <div className="mt-4">
              <Textarea
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Instructions particulières..."
              />
            </div>
          </Card>
        </div>

        {/* Récap latéral */}
        <div className="space-y-4">
          <Card className="p-5 sticky top-4">
            <h2 className="font-semibold text-slate-800 mb-4">Récapitulatif</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total ({lignes.length} article{ligne(lignes.length)})</span>
                <span className="font-medium text-slate-800">{formatMAD(sousTotal)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="Remise"
                  value={remise}
                  onChange={(e) => setRemise(e.target.value)}
                  className="py-1.5 text-sm"
                />
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-base">
                <span className="font-semibold text-slate-700">Total</span>
                <span className="font-bold text-teal-700">{formatMAD(total)}</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Button className="w-full" onClick={() => setShowPaiement(true)} disabled={lignes.length === 0 || !client || saving}>
                Valider le dépôt
              </Button>
              <Button variant="outline" className="w-full" onClick={reset}>
                Réinitialiser
              </Button>
            </div>

            {dateRetrait && (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-lg p-2.5">
                <Clock className="w-4 h-4" />
                Retrait prévu : {new Date(`${dateRetrait}T${heureRetrait}`).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' })} à {heureRetrait}
              </div>
            )}
            {urgence && (
              <div className="mt-2">
                <Badge className="bg-orange-50 text-orange-700 ring-orange-200">Urgent</Badge>
              </div>
            )}
          </Card>
        </div>
      </div>

      {showNewClient && (
        <QuickClientForm
          onClose={() => setShowNewClient(false)}
          onCreated={(c) => {
            setClient(c);
            setShowNewClient(false);
          }}
        />
      )}

      {optionPour && lignes[optionPour.idx] && (
        <ArticleOptionModal
          article={optionPour.article}
          onSelect={(o) => {
            modifierLigne(optionPour.idx, {
              article_id: optionPour.article.id,
              article_option_id: o?.id ?? '',
              article_option_nom: o?.nom ?? '',
            });
            setOptionPour(null);
          }}
          onClose={() => setOptionPour(null)}
        />
      )}

      {showPaiement && (
        <PaiementModal
          total={total}
          onClose={() => setShowPaiement(false)}
          onConfirm={(montant, mode) => validerDepot({ montant, mode })}
          saving={saving}
        />
      )}
    </div>
  );
}

function ligne(n: number) {
  return n > 1 ? 's' : '';
}

function QuickClientForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (c: Client) => void;
}) {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [type, setType] = useState<'particulier' | 'professionnel'>('particulier');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) return;
    setSaving(true);
    try {
      const c = await createClient({
        nom: nom.trim(),
        telephone: telephone.trim() || null,
        type,
      });
      onCreated(c);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Nouveau client">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Nom *" value={nom} onChange={(e) => setNom(e.target.value)} autoFocus />
        <Input label="Téléphone" value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="+225 ..." />
        <Select label="Type" value={type} onChange={(e) => setType(e.target.value as any)}>
          <option value="particulier">Particulier</option>
          <option value="professionnel">Professionnel</option>
        </Select>
        {err && <p className="text-sm text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={saving}>Créer</Button>
        </div>
      </form>
    </Modal>
  );
}

function PaiementModal({
  total,
  onClose,
  onConfirm,
  saving,
}: {
  total: number;
  onClose: () => void;
  onConfirm: (montant: number, mode: any) => void;
  saving: boolean;
}) {
  const [mode, setMode] = useState<any>('especes');
  const [montant, setMontant] = useState('');
  const montantNum = parseFloat(montant) || 0;

  return (
    <Modal open onClose={onClose} title="Paiement à la commande">
      <div className="space-y-4">
        <div className="bg-slate-50 rounded-xl p-4 text-center">
          <div className="text-xs text-slate-500">Total à régler</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{formatMAD(total)}</div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => { onConfirm(0, mode); }}
            className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-600"
          >
            Payer au retrait
          </button>
          <button
            onClick={() => setMontant(String(total / 2))}
            className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-600"
          >
            Acompte 50%
          </button>
          <button
            onClick={() => setMontant(String(total))}
            className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-600"
          >
            Tout payer
          </button>
        </div>

        <Input
          label="Montant (MAD)"
          type="number"
          value={montant}
          onChange={(e) => setMontant(e.target.value)}
          placeholder="0"
        />
        <Select label="Mode de paiement" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="especes">Espèces</option>
          <option value="carte">Carte bancaire</option>
          <option value="cheque">Chèque</option>
          <option value="virement">Virement</option>
          <option value="mobile">Paiement mobile</option>
        </Select>

        {montantNum > 0 && montantNum < total && (
          <div className="text-sm text-slate-500 bg-amber-50 rounded-lg p-2.5">
            Reste à payer au retrait : <span className="font-semibold text-amber-700">{formatMAD(total - montantNum)}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={() => onConfirm(montantNum, mode)} disabled={saving}>
            {saving ? 'Enregistrement...' : 'Confirmer'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
