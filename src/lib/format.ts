export function formatMAD(n: number | null | undefined): string {
  if (n === null || n === undefined || isNaN(Number(n))) return '0,00 MAD';
  const value = Number(n);
  return value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD';
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function statutLabel(s: string): string {
  const map: Record<string, string> = {
    recu: 'Reçu',
    production: 'En production',
    lavage: 'Lavage',
    repassage: 'Repassage',
    pret: 'Prêt',
    partiel: 'Partiellement retiré',
    retire: 'Retiré',
    annule: 'Annulé',
  };
  return map[s] ?? s;
}

export function statutLigneLabel(s: string): string {
  const map: Record<string, string> = {
    recu: 'Reçu',
    lavage: 'Lavage',
    repassage: 'Repassage',
    pret: 'Prêt',
    retire: 'Retiré',
  };
  return map[s] ?? s;
}

export function modePaiementLabel(m: string): string {
  const map: Record<string, string> = {
    especes: 'Espèces',
    carte: 'Carte bancaire',
    cheque: 'Chèque',
    virement: 'Virement',
    mobile: 'Paiement mobile',
  };
  return map[m] ?? m;
}

export function statutColor(s: string): string {
  const map: Record<string, string> = {
    recu: 'bg-slate-100 text-slate-700 ring-slate-200',
    production: 'bg-blue-50 text-blue-700 ring-blue-200',
    lavage: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    repassage: 'bg-amber-50 text-amber-700 ring-amber-200',
    pret: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    partiel: 'bg-violet-50 text-violet-700 ring-violet-200',
    retire: 'bg-slate-200 text-slate-600 ring-slate-300',
    annule: 'bg-rose-50 text-rose-700 ring-rose-200',
  };
  return map[s] ?? 'bg-slate-100 text-slate-700 ring-slate-200';
}

export function isEnRetard(dateRetraitPrevue: string, statut: string): boolean {
  if (statut === 'retire' || statut === 'annule') return false;
  return new Date(dateRetraitPrevue) < new Date();
}
