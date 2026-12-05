import { useEffect, useState } from 'react';
import {
  Wallet,
  Plus,
  Lock,
  TrendingUp,
  Receipt,
  ArrowDownCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Modal,
  Select,
  Spinner,
  EmptyState,
} from '@/components/ui';
import {
  fetchCaisseActive,
  ouvrirCaisse,
  clôturerCaisse,
  ajouterDepense,
  fetchDepenses,
  fetchPaiementsDepuis,
} from '@/lib/api';
import { CaisseSession, Depense, Paiement, ModePaiement } from '@/lib/types';
import { formatMAD, formatDateTime, modePaiementLabel } from '@/lib/format';

export function Caisse() {
  const [session, setSession] = useState<CaisseSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOpen, setShowOpen] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [showDepense, setShowDepense] = useState(false);
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [paiements, setPaiements] = useState<(Paiement & { commande: { numero: string } | null })[]>([]);

  async function load() {
    setLoading(true);
    try {
      const s = await fetchCaisseActive();
      setSession(s);
      if (s) {
        const [d, p] = await Promise.all([
          fetchDepenses(s.id),
          fetchPaiementsDepuis(s.date_ouverture),
        ]);
        setDepenses(d);
        setPaiements(p);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner />;

  if (!session) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Caisse financière</h1>
          <p className="text-sm text-slate-500 mt-1">
            Ouvrez une session de caisse pour commencer à encaisser
          </p>
        </div>
        <Card>
          <EmptyState
            icon={<Wallet className="w-12 h-12" />}
            title="Aucune caisse ouverte"
            message="Ouvrez une session pour suivre les encaissements et dépenses de la journée."
            action={
              <Button onClick={() => setShowOpen(true)}>
                <Plus className="w-4 h-4" /> Ouvrir la caisse
              </Button>
            }
          />
        </Card>
        {showOpen && (
          <OuvrirCaisseForm
            onClose={() => setShowOpen(false)}
            onOpened={() => {
              setShowOpen(false);
              load();
            }}
          />
        )}
      </div>
    );
  }

  const totalEspeces = paiements
    .filter((p) => p.mode === 'especes')
    .reduce((s, p) => s + Number(p.montant), 0);
  const totalCarte = paiements
    .filter((p) => p.mode === 'carte')
    .reduce((s, p) => s + Number(p.montant), 0);
  const totalMobile = paiements
    .filter((p) => p.mode === 'mobile')
    .reduce((s, p) => s + Number(p.montant), 0);
  const totalAutres = paiements
    .filter((p) => p.mode === 'cheque' || p.mode === 'virement')
    .reduce((s, p) => s + Number(p.montant), 0);
  const totalDepenses = depenses.reduce((s, d) => s + Number(d.montant), 0);
  const totalEncaisse = paiements.reduce((s, p) => s + Number(p.montant), 0);
  const totalTheorique = Number(session.fond_caisse) + totalEspeces - totalDepenses;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Caisse financière</h1>
          <p className="text-sm text-slate-500 mt-1">
            Session ouverte le {formatDateTime(session.date_ouverture)} par {session.operateur}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowDepense(true)}>
            <ArrowDownCircle className="w-4 h-4" /> Dépense
          </Button>
          <Button variant="danger" onClick={() => setShowClose(true)}>
            <Lock className="w-4 h-4" /> Clôturer
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 font-medium">Fond de caisse</div>
              <div className="mt-2 text-2xl font-bold text-slate-800">
                {formatMAD(session.fond_caisse)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-slate-500" />
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 font-medium">Total encaissé</div>
              <div className="mt-2 text-2xl font-bold text-teal-700">
                {formatMAD(totalEncaisse)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-teal-600" />
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 font-medium">Dépenses</div>
              <div className="mt-2 text-2xl font-bold text-rose-600">
                {formatMAD(totalDepenses)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center">
              <ArrowDownCircle className="w-5 h-5 text-rose-600" />
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 font-medium">Total théorique espèces</div>
              <div className="mt-2 text-2xl font-bold text-slate-800">
                {formatMAD(totalTheorique)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Espèces', totalEspeces, 'bg-emerald-50 text-emerald-700'],
          ['Carte bancaire', totalCarte, 'bg-blue-50 text-blue-700'],
          ['Paiement mobile', totalMobile, 'bg-violet-50 text-violet-700'],
          ['Chèques & virements', totalAutres, 'bg-amber-50 text-amber-700'],
        ].map(([label, val, color]) => (
          <div key={label as string} className={`rounded-xl p-3 ${color as string}`}>
            <div className="text-xs font-medium opacity-80">{label as string}</div>
            <div className="text-lg font-bold mt-1">{formatMAD(val as number)}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="font-semibold text-slate-800 mb-3">Encaissements</h2>
          {paiements.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">Aucun encaissement</p>
          ) : (
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {paiements.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-700">
                      {p.commande?.numero || '—'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {modePaiementLabel(p.mode)} · {formatDateTime(p.date_paiement)}
                    </div>
                  </div>
                  <div className="font-semibold text-emerald-600">
                    +{formatMAD(p.montant)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-slate-800 mb-3">Dépenses</h2>
          {depenses.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">Aucune dépense</p>
          ) : (
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {depenses.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-700">{d.motif}</div>
                    <div className="text-xs text-slate-400">{formatDateTime(d.date_depense)}</div>
                  </div>
                  <div className="font-semibold text-rose-600">
                    -{formatMAD(d.montant)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {showDepense && (
        <DepenseForm
          sessionId={session.id}
          onClose={() => setShowDepense(false)}
          onAdded={() => {
            setShowDepense(false);
            load();
          }}
        />
      )}

      {showClose && (
        <ClotureForm
          session={session}
          totalTheorique={totalTheorique}
          onClose={() => setShowClose(false)}
          onClosed={() => {
            setShowClose(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function OuvrirCaisseForm({
  onClose,
  onOpened,
}: {
  onClose: () => void;
  onOpened: () => void;
}) {
  const [fond, setFond] = useState('0');
  const [operateur, setOperateur] = useState('Caissier');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await ouvrirCaisse(parseFloat(fond) || 0, operateur.trim() || 'Caissier');
      onOpened();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Ouvrir la caisse">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Fond de caisse initial (MAD)"
          type="number"
          value={fond}
          onChange={(e) => setFond(e.target.value)}
          autoFocus
        />
        <Input
          label="Opérateur"
          value={operateur}
          onChange={(e) => setOperateur(e.target.value)}
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={saving}>Ouvrir</Button>
        </div>
      </form>
    </Modal>
  );
}

function DepenseForm({
  sessionId,
  onClose,
  onAdded,
}: {
  sessionId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [montant, setMontant] = useState('');
  const [motif, setMotif] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!motif.trim()) {
      setError('Le motif est obligatoire');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await ajouterDepense(sessionId, parseFloat(montant) || 0, motif.trim());
      onAdded();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Nouvelle dépense de caisse">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Montant (MAD)"
          type="number"
          value={montant}
          onChange={(e) => setMontant(e.target.value)}
          autoFocus
        />
        <Input
          label="Motif"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          placeholder="Ex : Achat de solvant"
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={saving}>Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
}

function ClotureForm({
  session,
  totalTheorique,
  onClose,
  onClosed,
}: {
  session: CaisseSession;
  totalTheorique: number;
  onClose: () => void;
  onClosed: () => void;
}) {
  const [totalReel, setTotalReel] = useState(String(totalTheorique));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reel = parseFloat(totalReel) || 0;
  const ecart = reel - totalTheorique;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await clôturerCaisse(session.id, reel);
      onClosed();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Clôturer la caisse">
      <form onSubmit={submit} className="space-y-4">
        <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Fond de caisse</span>
            <span className="font-medium">{formatMAD(session.fond_caisse)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Total théorique espèces</span>
            <span className="font-bold text-slate-800">{formatMAD(totalTheorique)}</span>
          </div>
        </div>
        <Input
          label="Total réel en caisse (MAD)"
          type="number"
          value={totalReel}
          onChange={(e) => setTotalReel(e.target.value)}
          autoFocus
        />
        <div
          className={`rounded-xl p-3 text-sm ${
            Math.abs(ecart) < 0.01
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          Écart : <span className="font-bold">{formatMAD(ecart)}</span>
          {Math.abs(ecart) >= 0.01 && (
            <div className="text-xs mt-1">Vérifiez le comptage avant de clôturer.</div>
          )}
        </div>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="danger" disabled={saving}>
            {saving ? 'Clôture...' : 'Clôturer la caisse'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
