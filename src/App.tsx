import { useEffect, useState } from 'react';
import { Sidebar, MobileNav, Page } from '@/components/Navigation';
import { Dashboard } from '@/modules/Dashboard';
import { Depot } from '@/modules/Depot';
import { Retrait } from '@/modules/Retrait';
import { Commandes } from '@/modules/Commandes';
import { Production } from '@/modules/Production';
import { Clients } from '@/modules/Clients';
import { Tarifs } from '@/modules/Tarifs';
import { Caisse } from '@/modules/Caisse';
import { Recus } from '@/modules/Recus';
import { supabase } from '@/lib/supabase';
import { Commande } from '@/lib/types';
import { TrackingPage } from '@/modules/TrackingPage';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [alerts, setAlerts] = useState({ production: 0, retard: 0 });

  useEffect(() => {
    async function loadAlerts() {
      const { data } = await supabase
        .from('commandes')
        .select('statut, urgence, date_retrait_prevue')
        .in('statut', ['recu', 'production', 'lavage', 'repassage', 'pret', 'partiel']);
      if (!data) return;
      const production = data.filter(
        (c: Partial<Commande>) =>
          ['recu', 'production', 'lavage', 'repassage', 'pret'].includes(c.statut || '') &&
          c.urgence
      ).length;
      const now = new Date();
      const retard = data.filter((c: Partial<Commande>) => {
        if (c.statut === 'pret') return false;
        return c.date_retrait_prevue ? new Date(c.date_retrait_prevue) < now : false;
      }).length;
      setAlerts({ production, retard });
    }
    loadAlerts();
    const interval = setInterval(loadAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  if (window.location.pathname === '/suivi') {
    return <TrackingPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar page={page} setPage={setPage} alerts={alerts} />
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-2">
          <img
            src="/images/IMG_2494.png"
            alt="Logo Pressing Elegance"
            className="w-10 h-10 rounded-lg object-contain bg-white"
          />
          <span className="font-bold text-blue-700">Pressing Elegance</span>
        </div>
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          {page === 'dashboard' && <Dashboard setPage={setPage} />}
          {page === 'depot' && <Depot setPage={setPage} />}
          {page === 'retrait' && <Retrait />}
          {page === 'commandes' && <Commandes />}
          {page === 'production' && <Production />}
          {page === 'clients' && <Clients />}
          {page === 'tarifs' && <Tarifs />}
          {page === 'caisse' && <Caisse />}
          {page === 'recus' && <Recus />}
        </div>
      </main>
      <MobileNav page={page} setPage={setPage} />
    </div>
  );
}
