import { useEffect, useState } from 'react';
import { Search, Check, Printer, AlertCircle, Wallet } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Modal,
  Select,
  Spinner,
  EmptyState,
  Badge,
} from '@/components/ui';
import { fetchCommandes, encaisserPaiement, retirerCommande } from '@/lib/api';
import { Commande, ModePaiement } from '@/lib/types';
import {
  formatMAD,
  formatDateTime,
  statutLabel,
  statutColor,
  isEnRetard,
} from '@/lib/format';
import { Ticket } from '@/components/Ticket';

export function Retrait() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Commande | null>(null);
  const [done, setDone] = useState(false);

  async function load() {
    if (!search.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchCommandes({ recherche: search.trim(), limit: 50 });
      const filtered = data.filter((c) => !['retire', 'annule'].includes(c.statut));
      setResults(filtered);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  if (done && selected) {
    return (
      <div className="space-y-6">
        <Card className="p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Retrait validé</h2>
          <p className="text-sm text-slate-500 mt-1">
            Commande <span className="font-mono font-semibold">{selected.numero}</span> marquée comme retirée.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Imprimer le reçu
            </Button>
            <Button
              onClick={() => {
                setSelected(null);
                setDone(false);
                setSearch('');
              }}
            >
              <Search className="w-4 h-4" /> Nouveau retrait
            </Button>
          </div>
        </Card>
        <div className="flex justify-center print:block">
          <Ticket commande={selected} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Retrait d'une commande</h1>
        <p className="text-sm text-slate-500 mt-1">
          Recherchez par numéro, nom ou téléphone puis validez le retrait
        </p>
      </div>

      <Card className="p-5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Scanner ou saisir le numéro / nom / téléphone..."
            autoFocus
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 text-base focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {loading && <Spinner />}

        {!loading && search.trim() && results.length === 0 && (
          <EmptyState
            icon={<Search className="w-12 h-12" />}
            title="Aucune commande trouvée"
            message="Vérifiez le numéro ou les informations du client."
          />
        )}

        {!loading && results.length > 0 && (
          <div className="mt-4 space-y-2">
            {results.map((c) => {
              const reste = Number(c.montant_total) - Number(c.montant_paye);
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="w-full text-left p-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-slate-800">{c.numero}</span>
                        <Badge className={statutColor(c.statut)}>{statutLabel(c.statut)}</Badge>
                        {isEnRetard(c.date_retrait_prevue, c.statut) && (
                          <Badge className="bg-rose-50 text-rose-700 ring-rose-200">En retard</Badge>
                        )}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {c.client?.nom || 'Client de passage'} · {c.client?.telephone || '—'}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Retrait prévu : {formatDateTime(c.date_retrait_prevue)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-slate-700">
                        {formatMAD(c.montant_total)}
                      </div>
                      {reste > 0 ? (
                        <div className="text-xs text-rose-600 font-medium">
                          Reste {formatMAD(reste)}
                        </div>
                      ) : (
                        <div className="text-xs text-emerald-600">Payé</div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {selected && (
        <RetraitDetail
          commande={selected}
          onClose={() => setSelected(null)}
          onRetired={() => setDone(true)}
        />
      )}
    </div>
  );
}

function RetraitDetail({
  commande,
  onClose,
  onRetired,
}: {
  commande: Commande;
  onClose: () => void;
  onRetired: () => void;
}) {
  const reste = Number(commande.montant_total) - Number(commande.montant_paye);
  const [mode, setMode] = useState<ModePaiement>('especes');
  const [montant, setMontant] = useState(String(reste > 0 ? reste : 0));
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function valider() {
    setProcessing(true);
    setError(null);
    try {
      const montantNum = parseFloat(montant) || 0;
      if (reste > 0 && montantNum < reste) {
        setError('Le montant est insuffisant pour solder la commande');
        setProcessing(false);
        return;
      }
      if (reste > 0 && montantNum > 0) {
        await encaisserPaiement({
          commande_id: commande.id,
          montant: montantNum,
          mode,
        });
      }
      await retirerCommande(commande.id);
      onRetired();
    } catch (e: any) {
      setError(e.message || 'Erreur');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Retrait · ${commande.numero}`} size="lg">
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="text-xs text-slate-500">Client</div>
            <div className="font-medium text-slate-800 mt-1">{commande.client?.nom || 'Client de passage'}</div>
            <div className="text-slate-500">{commande.client?.telephone}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="text-xs text-slate-500">Statut actuel</div>
            <div className="mt-1">
              <Badge className={statutColor(commande.statut)}>{statutLabel(commande.statut)}</Badge>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-slate-800 mb-2">Vérification des articles</h3>
          <div className="space-y-1.5">
            {(commande.lignes || []).map((l) => (
              <div
                key={l.id}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50"
              >
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="text-sm text-slate-700">
                  {l.quantite}x {l.article?.nom}
                </span>
                <span className="text-xs text-slate-400 ml-auto">{l.prestation?.nom}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Total commande</span>
            <span className="font-medium">{formatMAD(commande.montant_total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Déjà payé</span>
            <span className="text-emerald-600">{formatMAD(commande.montant_paye)}</span>
          </div>
          {reste > 0 && (
            <div className="flex justify-between font-bold border-t border-slate-200 pt-1.5">
              <span className="text-slate-700">Reste à encaisser</span>
              <span className="text-rose-600">{formatMAD(reste)}</span>
            </div>
          )}
        </div>

        {reste > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Wallet className="w-4 h-4" /> Encaissement du solde
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Montant (MAD)"
                type="number"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
              />
              <Select label="Mode" value={mode} onChange={(e) => setMode(e.target.value as ModePaiement)}>
                <option value="especes">Espèces</option>
                <option value="carte">Carte</option>
                <option value="cheque">Chèque</option>
                <option value="virement">Virement</option>
                <option value="mobile">Mobile</option>
              </Select>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 bg-rose-50 text-rose-700 rounded-xl p-3 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={valider} disabled={processing}>
            <Check className="w-4 h-4" />
            {processing ? 'Traitement...' : 'Valider le retrait'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
