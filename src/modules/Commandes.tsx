import { useEffect, useState } from 'react';
import { Search, Shirt, Printer, Eye, AlertTriangle } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Modal,
  Spinner,
  EmptyState,
  Badge,
} from '@/components/ui';
import { fetchCommandes } from '@/lib/api';
import { Commande } from '@/lib/types';
import {
  formatMAD,
  formatDateTime,
  statutLabel,
  statutColor,
  isEnRetard,
} from '@/lib/format';
import { Ticket } from '@/components/Ticket';

const STATUTS = ['recu', 'production', 'lavage', 'repassage', 'pret', 'partiel', 'retire', 'annule'];

export function Commandes() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('');
  const [selected, setSelected] = useState<Commande | null>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await fetchCommandes({
        recherche: search.trim() || undefined,
        statut: filtreStatut || undefined,
        limit: 200,
      });
      setCommandes(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filtreStatut]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Commandes</h1>
        <p className="text-sm text-slate-500 mt-1">
          Toutes les commandes du pressing
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par n°, nom, téléphone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={filtreStatut}
          onChange={(e) => setFiltreStatut(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>{statutLabel(s)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : commandes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Shirt className="w-12 h-12" />}
            title="Aucune commande"
            message="Les commandes apparaîtront ici après un dépôt."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">N°</th>
                  <th className="text-left px-4 py-3 font-medium">Client</th>
                  <th className="text-left px-4 py-3 font-medium">Dépôt</th>
                  <th className="text-left px-4 py-3 font-medium">Retrait prévu</th>
                  <th className="text-left px-4 py-3 font-medium">Statut</th>
                  <th className="text-right px-4 py-3 font-medium">Total</th>
                  <th className="text-right px-4 py-3 font-medium">Reste</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {commandes.map((c) => {
                  const reste = Number(c.montant_total) - Number(c.montant_paye);
                  const retard = isEnRetard(c.date_retrait_prevue, c.statut);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setSelected(c)}>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5">
                          {c.urgence && <span className="text-orange-500">●</span>}
                          {c.numero}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{c.client?.nom || 'Client de passage'}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDateTime(c.date_depot)}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">
                        <div className="flex items-center gap-1">
                          {formatDateTime(c.date_retrait_prevue)}
                          {retard && <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={statutColor(c.statut)}>{statutLabel(c.statut)}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700">
                        {formatMAD(c.montant_total)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {reste > 0 ? (
                          <span className="text-rose-600 font-medium">{formatMAD(reste)}</span>
                        ) : (
                          <span className="text-emerald-600">Payé</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelected(c); }}
                          className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selected && (
        <CommandeDetail commande={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function CommandeDetail({
  commande,
  onClose,
}: {
  commande: Commande;
  onClose: () => void;
}) {
  const reste = Number(commande.montant_total) - Number(commande.montant_paye);

  return (
    <Modal open onClose={onClose} title={`Commande ${commande.numero}`} size="lg">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={statutColor(commande.statut)}>{statutLabel(commande.statut)}</Badge>
          {commande.urgence && (
            <Badge className="bg-orange-50 text-orange-700 ring-orange-200">Urgent</Badge>
          )}
          {isEnRetard(commande.date_retrait_prevue, commande.statut) && (
            <Badge className="bg-rose-50 text-rose-700 ring-rose-200">En retard</Badge>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="text-xs text-slate-500">Client</div>
            <div className="font-medium text-slate-800 mt-1">{commande.client?.nom || 'Client de passage'}</div>
            <div className="text-slate-500">{commande.client?.telephone}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="text-xs text-slate-500">Retrait prévu</div>
            <div className="font-medium text-slate-800 mt-1">
              {formatDateTime(commande.date_retrait_prevue)}
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-slate-800 mb-2">Articles</h3>
          <div className="space-y-2">
            {(commande.lignes || []).map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
              >
                <div>
                  <div className="font-medium text-slate-700">
                    {l.quantite}x {l.article?.nom}
                    {l.article_option_nom ? ` (${l.article_option_nom})` : ''}
                  </div>
                  <div className="text-xs text-slate-500">
                    {l.prestation?.nom}
                    {l.couleur ? ` · Couleur : ${l.couleur}` : ''}
                    {l.reserves ? ` · Réserves : ${l.reserves}` : ''}
                  </div>
                </div>
                <div className="font-semibold text-slate-700">
                  {formatMAD(l.prix_unitaire * l.quantite)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Sous-total</span>
            <span className="font-medium">{formatMAD(Number(commande.montant_total) + Number(commande.remise))}</span>
          </div>
          {Number(commande.remise) > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Remise</span>
              <span>-{formatMAD(commande.remise)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base border-t border-slate-200 pt-1.5">
            <span>Total</span>
            <span className="text-teal-700">{formatMAD(commande.montant_total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Payé</span>
            <span className="text-emerald-600">{formatMAD(commande.montant_paye)}</span>
          </div>
          {reste > 0 && (
            <div className="flex justify-between font-semibold">
              <span className="text-slate-700">Reste à payer</span>
              <span className="text-rose-600">{formatMAD(reste)}</span>
            </div>
          )}
        </div>

        {commande.notes && (
          <div className="text-sm text-slate-600 bg-amber-50 rounded-xl p-3">
            <span className="font-medium">Notes : </span>{commande.notes}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Imprimer
          </Button>
        </div>

        <div className="hidden print:block">
          <Ticket commande={commande} />
        </div>
      </div>
    </Modal>
  );
}
