import { useEffect, useState } from 'react';
import { WashingMachine, Flame, ArrowRight, RefreshCw } from 'lucide-react';
import {
  Button,
  Card,
  Spinner,
  EmptyState,
  Badge,
} from '@/components/ui';
import { fetchCommandes, changerStatutCommande, changerStatutLigne } from '@/lib/api';
import { Commande, CommandeLigne } from '@/lib/types';
import { formatDateTime, statutLabel, statutLigneLabel, statutColor } from '@/lib/format';

const ETAPES: CommandeLigne['statut'][] = ['recu', 'lavage', 'repassage', 'pret'];
const ETAPES_CMD: Commande['statut'][] = ['recu', 'production', 'lavage', 'repassage', 'pret'];

export function Production() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtre, setFiltre] = useState<'urgent' | 'aujourdhui' | 'retard' | 'tous'>('tous');

  async function load() {
    setLoading(true);
    try {
      const data = await fetchCommandes({ limit: 200 });
      const actives = data.filter((c) =>
        ['recu', 'production', 'lavage', 'repassage', 'pret'].includes(c.statut)
      );
      setCommandes(actives);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const now = new Date();
  const filtered = commandes.filter((c) => {
    if (filtre === 'urgent') return c.urgence;
    if (filtre === 'retard') return new Date(c.date_retrait_prevue) < now && c.statut !== 'pret';
    if (filtre === 'aujourdhui') {
      const d = new Date(c.date_retrait_prevue);
      return d.toDateString() === now.toDateString();
    }
    return true;
  });

  const urgents = commandes.filter((c) => c.urgence).length;
  const retards = commandes.filter(
    (c) => new Date(c.date_retrait_prevue) < now && c.statut !== 'pret'
  ).length;

  async function avancerLigne(ligne: CommandeLigne) {
    const idx = ETAPES.indexOf(ligne.statut);
    if (idx < 0 || idx >= ETAPES.length - 1) return;
    const next = ETAPES[idx + 1];
    await changerStatutLigne(ligne.id, next);
    await recalculerStatutCommande(ligne.commande_id);
    load();
  }

  async function avancerCommande(cmd: Commande) {
    const idx = ETAPES_CMD.indexOf(cmd.statut as any);
    if (idx < 0 || idx >= ETAPES_CMD.length - 1) return;
    const next = ETAPES_CMD[idx + 1];
    await changerStatutCommande(cmd.id, next);
    load();
  }

  async function recalculerStatutCommande(commandeId: string) {
    const cmd = commandes.find((c) => c.id === commandeId);
    if (!cmd?.lignes) return;
    const lignes = cmd.lignes;
    if (lignes.every((l) => l.statut === 'pret')) {
      await changerStatutCommande(commandeId, 'pret');
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Suivi production</h1>
          <p className="text-sm text-slate-500 mt-1">
            Mettez à jour le statut des articles et commandes
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="w-4 h-4" /> Actualiser
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ['tous', 'Toutes'],
          ['urgent', `Urgentes (${urgents})`],
          ['aujourdhui', 'À retirer aujourd\'hui'],
          ['retard', `En retard (${retards})`],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFiltre(k)}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
              filtre === k
                ? 'bg-slate-800 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<WashingMachine className="w-12 h-12" />}
            title="Aucune commande en production"
            message="Toutes les commandes actives ont été traitées."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-slate-800">{c.numero}</span>
                    {c.urgence && (
                      <Badge className="bg-orange-50 text-orange-700 ring-orange-200">
                        <Flame className="w-3 h-3 mr-1" /> Urgent
                      </Badge>
                    )}
                    <Badge className={statutColor(c.statut)}>{statutLabel(c.statut)}</Badge>
                  </div>
                  <div className="text-sm text-slate-500 mt-1">
                    {c.client?.nom || 'Client de passage'} · Retrait : {formatDateTime(c.date_retrait_prevue)}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => avancerCommande(c)}
                  disabled={c.statut === 'pret'}
                >
                  Étape suivante <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-1.5">
                {(c.lignes || []).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-medium text-slate-700 truncate">
                        {l.quantite}x {l.article?.nom}
                      </span>
                      <span className="text-xs text-slate-400">{l.prestation?.nom}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        className={
                          l.statut === 'pret'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600 ring-slate-200'
                        }
                      >
                        {statutLigneLabel(l.statut)}
                      </Badge>
                      {l.statut !== 'pret' && (
                        <button
                          onClick={() => avancerLigne(l)}
                          className="p-1 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg"
                          title="Étape suivante"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
