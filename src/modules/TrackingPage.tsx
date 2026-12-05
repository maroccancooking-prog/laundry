import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, PackageCheck } from 'lucide-react';
import { fetchSuiviCommande } from '@/lib/api';
import { formatDate, statutLabel } from '@/lib/format';

type TrackingOrder = Awaited<ReturnType<typeof fetchSuiviCommande>>;

const statusSteps = ['recu', 'production', 'lavage', 'repassage', 'pret'] as const;

function statusIcon(status: string) {
  if (status === 'pret') return PackageCheck;
  if (status === 'annule') return AlertCircle;
  return status === 'recu' ? Clock3 : CheckCircle2;
}

export function TrackingPage() {
  const [order, setOrder] = useState<TrackingOrder>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('commande');
    if (!id) {
      setLoading(false);
      return;
    }

    fetchSuiviCommande(id)
      .then((data) => setOrder(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const currentStep = order ? statusSteps.indexOf(order.statut as (typeof statusSteps)[number]) : -1;
  const isCancelled = order?.statut === 'annule';
  const isRetired = order?.statut === 'retire';

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-xl">
        <header className="text-center">
          <img
            src="/images/IMG_2494.png"
            alt="Logo Pressing Elegance"
            className="mx-auto h-28 w-44 object-contain"
          />
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-800">Suivi de commande</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Consultez l’avancement de votre commande Pressing Elegance.</p>
        </header>

        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          {loading && <p className="py-10 text-center text-sm text-slate-500">Recherche de votre commande…</p>}

          {!loading && (error || !order) && (
            <div className="py-8 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">Commande introuvable</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Vérifiez le QR code ou contactez Pressing Elegance pour obtenir de l’aide.</p>
            </div>
          )}

          {!loading && !error && order && (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Commande</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{order.numero}</p>
                </div>
                <div className={`rounded-full px-3 py-1.5 text-xs font-semibold ${isCancelled ? 'bg-rose-50 text-rose-700' : isRetired ? 'bg-slate-100 text-slate-600' : order.statut === 'pret' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                  {statutLabel(order.statut)}
                </div>
              </div>

              {isCancelled ? (
                <div className="mt-6 rounded-2xl bg-rose-50 p-4 text-sm leading-6 text-rose-800">Cette commande a été annulée. Veuillez contacter Pressing Elegance pour plus d’informations.</div>
              ) : isRetired ? (
                <div className="mt-6 rounded-2xl bg-slate-100 p-4 text-sm leading-6 text-slate-700">Cette commande a déjà été retirée. Merci pour votre confiance.</div>
              ) : (
                <div className="mt-7 space-y-5">
                  {statusSteps.map((step, index) => {
                    const Icon = statusIcon(step);
                    const active = index <= currentStep;
                    return (
                      <div key={step} className="flex items-center gap-3">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-400'}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className={`text-sm ${active ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>{statutLabel(step)}</span>
                        {index === currentStep && <span className="ml-auto text-xs font-medium text-blue-700">Étape actuelle</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-7 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Retrait prévu</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(order.date_retrait_prevue)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Priorité</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{order.urgence ? 'Urgente' : 'Standard'}</p>
                </div>
              </div>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">Pressing Elegance · Votre pressing de confiance</p>
      </div>
    </main>
  );
}
