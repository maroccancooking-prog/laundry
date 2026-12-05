import { useEffect, useState } from 'react';
import {
  TrendingUp,
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Flame,
  ArrowRight,
} from 'lucide-react';
import { Card, Spinner } from '@/components/ui';
import { fetchDashboardStats } from '@/lib/api';
import { formatMAD } from '@/lib/format';
import { Page } from '@/components/Navigation';

interface Stats {
  caJour: number;
  commandesJour: number;
  enCours: number;
  pretes: number;
  enRetard: number;
  impayes: number;
  urgence: number;
  topPrestations: { nom: string; total: number; count: number }[];
  evolution: { date: string; total: number }[];
}

function KpiCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: typeof TrendingUp;
  color: string;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-slate-500 font-medium">{label}</div>
          <div className="mt-2 text-2xl font-bold text-slate-800">{value}</div>
          {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </Card>
  );
}

export function Dashboard({ setPage }: { setPage: (p: Page) => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const s = await fetchDashboardStats();
        if (mounted) setStats(s);
      } catch (e: any) {
        if (mounted) setError(e.message || 'Erreur de chargement');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <Spinner />;
  if (error)
    return (
      <Card className="p-8 text-center text-rose-600">Erreur : {error}</Card>
    );
  if (!stats) return null;

  const maxEvolution = Math.max(...stats.evolution.map((e) => e.total), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Tableau de bord</h1>
        <p className="text-sm text-slate-500 mt-1">
          Vue d'ensemble de l'activité du jour
        </p>
      </div>

      {/* Alerts */}
      {(stats.enRetard > 0 || stats.pretes > 0 || stats.urgence > 0) && (
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.urgence > 0 && (
            <button
              onClick={() => setPage('production')}
              className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-xl p-3 text-left hover:bg-orange-100 transition-colors"
            >
              <Flame className="w-5 h-5 text-orange-600" />
              <div>
                <div className="text-sm font-semibold text-orange-700">
                  {stats.urgence} commande{stats.urgence > 1 ? 's' : ''} urgente{stats.urgence > 1 ? 's' : ''}
                </div>
                <div className="text-xs text-orange-600">Priorité production</div>
              </div>
            </button>
          )}
          {stats.pretes > 0 && (
            <button
              onClick={() => setPage('commandes')}
              className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-left hover:bg-emerald-100 transition-colors"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-sm font-semibold text-emerald-700">
                  {stats.pretes} commande{stats.pretes > 1 ? 's' : ''} prête{stats.pretes > 1 ? 's' : ''}
                </div>
                <div className="text-xs text-emerald-600">À retirer par le client</div>
              </div>
            </button>
          )}
          {stats.enRetard > 0 && (
            <button
              onClick={() => setPage('commandes')}
              className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-xl p-3 text-left hover:bg-rose-100 transition-colors"
            >
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <div>
                <div className="text-sm font-semibold text-rose-700">
                  {stats.enRetard} commande{stats.enRetard > 1 ? 's' : ''} en retard
                </div>
                <div className="text-xs text-rose-600">Retrait prévu dépassé</div>
              </div>
            </button>
          )}
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Chiffre d'affaires du jour"
          value={formatMAD(stats.caJour)}
          icon={TrendingUp}
          color="bg-teal-600"
          sub="Total encaissé aujourd'hui"
        />
        <KpiCard
          label="Commandes du jour"
          value={stats.commandesJour}
          icon={Package}
          color="bg-blue-600"
          sub="Nouveaux dépôts"
        />
        <KpiCard
          label="En production"
          value={stats.enCours}
          icon={Clock}
          color="bg-cyan-600"
          sub="Reçues, lavage, repassage"
        />
        <KpiCard
          label="Impayés"
          value={stats.impayes}
          icon={Wallet}
          color="bg-rose-600"
          sub="Soldes restants à recouvrer"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Évolution CA 7 jours */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">
              Encaissements (7 derniers jours)
            </h2>
          </div>
          <div className="flex items-end justify-between gap-2 h-48">
            {stats.evolution.map((e, i) => {
              const h = (e.total / maxEvolution) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full bg-gradient-to-t from-teal-500 to-cyan-400 rounded-t-lg transition-all hover:from-teal-600 hover:to-cyan-500"
                      style={{ height: `${Math.max(h, 4)}%` }}
                      title={formatMAD(e.total)}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    {e.date}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Top prestations */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Top prestations</h2>
          </div>
          {stats.topPrestations.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Aucune donnée pour le moment
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topPrestations.map((p, i) => {
                const maxTotal = stats.topPrestations[0].total || 1;
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium text-slate-700">{p.nom}</span>
                      <span className="text-slate-500">{formatMAD(p.total)}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-500 rounded-full transition-all"
                        style={{ width: `${(p.total / maxTotal) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          onClick={() => setPage('depot')}
          className="group flex items-center justify-between p-4 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors"
        >
          <span className="font-medium">Nouveau dépôt</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
        <button
          onClick={() => setPage('retrait')}
          className="group flex items-center justify-between p-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <span className="font-medium">Retrait commande</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
        <button
          onClick={() => setPage('production')}
          className="group flex items-center justify-between p-4 bg-cyan-600 text-white rounded-xl hover:bg-cyan-700 transition-colors"
        >
          <span className="font-medium">Suivi production</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
        <button
          onClick={() => setPage('caisse')}
          className="group flex items-center justify-between p-4 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors"
        >
          <span className="font-medium">Caisse financière</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
