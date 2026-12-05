import { useEffect, useState } from 'react';
import { Receipt, Plus, Check, AlertCircle } from 'lucide-react';
import { Button, Card, Input, Modal, Spinner, Badge, EmptyState } from '@/components/ui';
import { fetchCarnetsRecus, creerCarnetRecus, activerCarnetRecus } from '@/lib/api';
import { RecuCarnet } from '@/lib/types';

export function Recus() {
  const [carnets, setCarnets] = useState<RecuCarnet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [debut, setDebut] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const c = await fetchCarnetsRecus();
      setCarnets(c);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const d = parseInt(debut, 10);
    if (isNaN(d) || d < 0 || d > 9900) {
      setError('Numéro de début invalide (0 à 9900)');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await creerCarnetRecus(d);
      setShowForm(false);
      setDebut('');
      await load();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création du carnet');
    } finally {
      setSaving(false);
    }
  }

  async function activer(id: string) {
    try {
      await activerCarnetRecus(id);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function formatNum(n: number): string {
    return n.toString().padStart(4, '0');
  }

  if (loading) return <Spinner />;

  const carnetActif = carnets.find((c) => c.actif);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Carnets de reçus</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gérez les carnets de 100 numéros pour les clients de passage
          </p>
        </div>
        <Button onClick={() => { setError(null); setShowForm(true); }}>
          <Plus className="w-4 h-4" /> Nouveau carnet
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-50 text-rose-700 rounded-xl p-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {carnetActif && (
        <Card className="p-5 bg-gradient-to-br from-indigo-50 to-teal-50 border-indigo-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs font-medium text-indigo-600 uppercase tracking-wider">Carnet actif</div>
              <div className="font-bold text-slate-800">
                Numéros {formatNum(carnetActif.debut)} → {formatNum(carnetActif.fin)}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500">Prochain numéro</div>
              <div className="text-2xl font-bold text-indigo-600 mt-1">{formatNum(carnetActif.prochain)}</div>
            </div>
            <div className="bg-white rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500">Utilisés</div>
              <div className="text-2xl font-bold text-slate-700 mt-1">
                {carnetActif.prochain - carnetActif.debut}
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500">Restants</div>
              <div className="text-2xl font-bold text-slate-700 mt-1">
                {Math.max(0, carnetActif.fin - carnetActif.prochain + 1)}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <div className="h-2 bg-white rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-teal-500 transition-all"
                style={{
                  width: `${Math.min(100, ((carnetActif.prochain - carnetActif.debut) / (carnetActif.fin - carnetActif.debut + 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </Card>
      )}

      {carnets.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt className="w-12 h-12" />}
            title="Aucun carnet de reçus"
            message="Créez un carnet de 100 numéros pour attribuer automatiquement un numéro de reçu à chaque client de passage."
            action={<Button onClick={() => setShowForm(true)}>Créer un carnet</Button>}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Carnet</th>
                  <th className="text-center px-4 py-3 font-medium">Prochain</th>
                  <th className="text-center px-4 py-3 font-medium">Progression</th>
                  <th className="text-center px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {carnets.map((c) => {
                  const used = c.prochain - c.debut;
                  const total = c.fin - c.debut + 1;
                  const pct = Math.min(100, (used / total) * 100);
                  const epuise = c.prochain > c.fin;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {formatNum(c.debut)} → {formatNum(c.fin)}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-semibold text-slate-800">
                        {epuise ? '—' : formatNum(c.prochain)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden min-w-[80px]">
                            <div
                              className={`h-full transition-all ${epuise ? 'bg-slate-400' : 'bg-indigo-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {used}/{total}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {c.actif ? (
                          <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                            Actif
                          </Badge>
                        ) : epuise ? (
                          <Badge className="bg-slate-100 text-slate-500 ring-slate-200">
                            Épuisé
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-500 ring-slate-200">
                            Inactif
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!c.actif && !epuise && (
                          <Button size="sm" variant="outline" onClick={() => activer(c.id)}>
                            <Check className="w-3.5 h-3.5" /> Activer
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showForm && (
        <Modal open onClose={() => setShowForm(false)} title="Nouveau carnet de reçus">
          <form onSubmit={submit} className="space-y-4">
            <div className="bg-indigo-50 rounded-xl p-3 text-sm text-slate-600">
              Le carnet contiendra 100 numéros successifs à 4 chiffres.
              Par exemple, un début à <strong>1</strong> donnera les numéros
              0001 à 0100.
            </div>
            <Input
              label="Numéro de début"
              type="number"
              value={debut}
              onChange={(e) => setDebut(e.target.value)}
              placeholder="1"
              autoFocus
            />
            {debut && !isNaN(parseInt(debut, 10)) && (
              <p className="text-sm text-slate-500">
                Ce carnet couvrira les numéros{' '}
                <strong className="text-slate-700">
                  {formatNum(parseInt(debut, 10))}
                </strong>{' '}
                à{' '}
                <strong className="text-slate-700">
                  {formatNum(parseInt(debut, 10) + 99)}
                </strong>
              </p>
            )}
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Création...' : 'Créer le carnet'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
