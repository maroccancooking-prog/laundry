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

export function ColorPalette({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (couleur: string) => void;
}) {
  return (
    <div>
      <div className="grid grid-cols-8 gap-1.5 max-w-xs">
        {COULEURS.map((c) => {
          const isSel = selected === c.nom;
          return (
            <button
              key={c.nom}
              type="button"
              title={c.nom}
              aria-label={c.nom}
              aria-pressed={isSel}
              onClick={() => onSelect(isSel ? '' : c.nom)}
              className={`relative aspect-square rounded-md border transition-all duration-150 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                isSel
                  ? 'border-teal-600 ring-2 ring-teal-500 ring-offset-1'
                  : 'border-slate-300 hover:scale-110 hover:border-slate-400'
              }`}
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
      </div>
      {selected ? (
        <span className="text-xs font-medium text-slate-600 mt-1.5 inline-block">
          Couleur : {selected}
        </span>
      ) : (
        <span className="text-xs text-slate-400 mt-1.5 inline-block">Aucune couleur sélectionnée</span>
      )}
    </div>
  );
}
