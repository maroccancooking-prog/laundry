import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Search,
  Users,
  Tags,
  WashingMachine,
  Wallet,
  Shirt,
  Receipt,
} from 'lucide-react';

export type Page =
  | 'dashboard'
  | 'depot'
  | 'retrait'
  | 'commandes'
  | 'production'
  | 'clients'
  | 'tarifs'
  | 'caisse'
  | 'recus';

interface NavItem {
  id: Page;
  label: string;
  icon: typeof LayoutDashboard;
  color: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, color: 'text-teal-600' },
  { id: 'depot', label: 'Nouveau dépôt', icon: PlusCircle, color: 'text-emerald-600' },
  { id: 'retrait', label: 'Retrait', icon: Search, color: 'text-blue-600' },
  { id: 'commandes', label: 'Commandes', icon: Shirt, color: 'text-slate-600' },
  { id: 'production', label: 'Production', icon: WashingMachine, color: 'text-cyan-600' },
  { id: 'clients', label: 'Clients', icon: Users, color: 'text-amber-600' },
  { id: 'tarifs', label: 'Tarifs', icon: Tags, color: 'text-violet-600' },
  { id: 'recus', label: 'Carnets de reçus', icon: Receipt, color: 'text-indigo-600' },
  { id: 'caisse', label: 'Caisse', icon: Wallet, color: 'text-rose-600' },
];

export function Sidebar({
  page,
  setPage,
  alerts,
}: {
  page: Page;
  setPage: (p: Page) => void;
  alerts: { production: number; retard: number };
}) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-slate-200 flex-col h-screen sticky top-0">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/IMG_2494.png"
            alt="Logo Pressing Elegance"
            className="w-12 h-12 rounded-xl object-contain bg-white"
          />
          <div>
            <div className="font-bold text-blue-700 leading-tight">Pressing Elegance</div>
            <div className="text-xs text-slate-400">Gestion de caisse</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = page === item.id;
          const Icon = item.icon;
          const badge =
            item.id === 'production' && alerts.production > 0
              ? alerts.production
              : item.id === 'commandes' && alerts.retard > 0
                ? alerts.retard
                : null;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? item.color : ''}`} />
              <span className="flex-1 text-left">{item.label}</span>
              {badge !== null && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-100 text-rose-700">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200">
        <div className="text-xs text-slate-400">
          {now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <div className="text-sm font-medium text-slate-600 mt-0.5">
          {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </aside>
  );
}

export function MobileNav({
  page,
  setPage,
}: {
  page: Page;
  setPage: (p: Page) => void;
}) {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-1.5 py-1.5 flex justify-around shadow-lg">
      {navItems.slice(0, 5).map((item) => {
        const active = page === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => setPage(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-[10px] font-medium ${
              active ? 'text-teal-600' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="truncate max-w-[64px]">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
