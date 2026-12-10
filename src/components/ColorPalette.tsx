import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  fetchCouleursPersonnalisees,
  creerCouleurPersonnalisee,
  supprimerCouleurPersonnalisee,
  CouleurPersonnalisee,
} from '@/lib/api';

export const COULEURS: { nom: string; hex: string }[] = [
  { nom: 'Blanc', hex: '#FFFFFF' },
  { nom: 'Noir', hex: '#1A1A1A' },
  { nom: 'Gris', hex: '#9CA3AF' },
  { nom: 'Beige', hex: '#E8DCC8' },
  { nom: 'Bleu', hex: '#2563EB' },
  { nom: 'Bleu ciel', hex: '#93C5FD' },
  { nom: 'Marine', hex: '#1E3A5F' },
  { nom: 'Vert', hex: '#16A34A' },
  { nom: 'Rouge', hex: '#DC2626' },
  { nom: 'Bordeaux', hex: '#7F1D1D' },
  { nom: 'Rose', hex: '#F472B6' },
  { nom: 'Violet', hex: '#7C3AED' },
  { nom: 'Jaune', hex: '#FACC15' },
  { nom: 'Orange', hex: '#EA580C' },
  { nom: 'Marron', hex: '#78350F' },
  { nom: 'Kaki', hex: '#6B7250' },
];

function CustomColorForm({
  saving,
  onConfirm,
  onCancel,
}: {
  saving: boolean;
  onConfirm: (nom: string, hex: string) => void;
  onCancel: () => void;
}) {
  const [nom, setNom] = useState('');
  const [hex, setHex] = useState('#808080');

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/50 p-2">
      <input
        type="color"
        value={hex}
        onChange={(e) => setHex(e.target.value)}
        className="h-8 w-8 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
        aria-label="Choisir la teinte"
      />
      <input
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        placeholder="Nom (ex : Turquoise)"
        className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-200 focus:border-teal-500"
      />
      <button
        type="button"
        onClick={() => nom.trim() && onConfirm(nom.trim(), hex)}
        disabled={!nom.trim() || saving}
        className="rounded-md bg-teal-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-40"
      >
        {saving ? '...' : 'Ajouter'}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        aria-label="Annuler"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ColorPalette({
  selectedColors,
  max,
  onToggle,
}: {
  selectedColors: string[];
  max: number;
  onToggle: (couleur: string) => void;
}) {
  const [showCustom, setShowCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customs, setCustoms] = useState<CouleurPersonnalisee[]>([]);

  useEffect(() => {
    fetchCouleursPersonnalisees()
      .then(setCustoms)
      .catch(() => setCustoms([]));
  }, []);

  const complet = selectedColors.length >= max;

  async function ajouterCustom(nom: string, hex: string) {
    setSaving(true);
    try {
      const c = await creerCouleurPersonnalisee(nom, hex);
      setCustoms((prev) => {
        const others = prev.filter((x) => x.nom !== c.nom);
        return [...others, c];
      });
      onToggle(c.nom);
      setShowCustom(false);
    } catch {
      setShowCustom(false);
    } finally {
      setSaving(false);
    }
  }

  async function retirerCustom(c: CouleurPersonnalisee) {
    setCustoms((prev) => prev.filter((x) => x.id !== c.id));
    if (selectedColors.includes(c.nom)) onToggle(c.nom);
    try {
      await supprimerCouleurPersonnalisee(c.id);
    } catch {
      setCustoms((prev) => [...prev, c]);
    }
  }

  function swatchClass(isSel: boolean) {
    return `relative aspect-square rounded-md border transition-all duration-150 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
      isSel
        ? 'border-teal-600 ring-2 ring-teal-500 ring-offset-1'
        : 'border-slate-300 hover:scale-110 hover:border-slate-400'
    }`;
  }

  return (
    <div>
      <div className="grid grid-cols-8 gap-1.5 max-w-xs">
        {COULEURS.map((c) => {
          const isSel = selectedColors.includes(c.nom);
          const bloque = !isSel && complet;
          return (
            <button
              key={c.nom}
              type="button"
              title={bloque ? `Maximum ${max} couleur${max > 1 ? 's' : ''} pour ${max} article${max > 1 ? 's' : ''}` : c.nom}
              aria-label={c.nom}
              aria-pressed={isSel}
              disabled={bloque}
              onClick={() => onToggle(c.nom)}
              className={`${swatchClass(isSel)} ${bloque ? 'opacity-30 cursor-not-allowed' : ''}`}
              style={{ backgroundColor: c.hex }}
            >
              {isSel && (
                <span
                  className={`absolute inset-0 flex items-center justify-center ${
                    ['Blanc', 'Beige', 'Bleu ciel', 'Jaune', 'Rose'].includes(c.nom)
                      ? 'text-slate-700'
                      : 'text-white'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 8.5 6.5 12 13 4.5" />
                  </svg>
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          title="Couleur personnalisée"
          aria-label="Ajouter une couleur personnalisée"
          onClick={() => setShowCustom((v) => !v)}
          className={`flex aspect-square items-center justify-center rounded-md border border-dashed transition-all duration-150 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
            showCustom
              ? 'border-teal-600 bg-teal-50 text-teal-700'
              : 'border-slate-300 bg-slate-50 text-slate-400 hover:scale-110 hover:border-slate-400 hover:text-slate-600'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {showCustom && (
        <CustomColorForm
          saving={saving}
          onConfirm={ajouterCustom}
          onCancel={() => setShowCustom(false)}
        />
      )}

      {customs.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {customs.map((c) => {
            const isSel = selectedColors.includes(c.nom);
            return (
              <span
                key={c.id}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                  isSel
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSel}
                  onClick={() => onToggle(c.nom)}
                  className="flex items-center gap-1"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.nom}
                </button>
                <button
                  type="button"
                  aria-label={`Retirer ${c.nom}`}
                  onClick={() => retirerCustom(c)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {selectedColors.length > 0 ? (
        <span className="text-xs font-medium text-slate-600 mt-1.5 inline-block">
          {selectedColors.length}/{max} couleur{selectedColors.length > 1 ? 's' : ''} : {selectedColors.join(', ')}
        </span>
      ) : (
        <span className="text-xs text-slate-400 mt-1.5 inline-block">
          Sélectionnez jusqu'à {max} couleur{max > 1 ? 's' : ''} (une par article)
        </span>
      )}
    </div>
  );
}
