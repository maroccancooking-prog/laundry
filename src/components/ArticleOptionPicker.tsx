import { useEffect, useState } from 'react';
import { Check, Shirt } from 'lucide-react';
import { Modal, Spinner } from '@/components/ui';
import { fetchArticleOptions } from '@/lib/api';
import { Article, ArticleOption } from '@/lib/types';

function OptionVisual({ option, className = '' }: { option: ArticleOption; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!option.image_url || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 ${className}`}>
        <Shirt className="w-1/3 h-1/3 text-slate-400" />
      </div>
    );
  }

  return (
    <img
      src={option.image_url}
      alt={option.nom}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function ArticleOptionModal({
  article,
  onSelect,
  onClose,
}: {
  article: Article;
  onSelect: (option: ArticleOption | null) => void;
  onClose: () => void;
}) {
  const [options, setOptions] = useState<ArticleOption[] | null>(null);

  useEffect(() => {
    fetchArticleOptions(article.id)
      .then(setOptions)
      .catch(() => setOptions([]));
  }, [article.id]);

  return (
    <Modal open onClose={onClose} title={`${article.nom} — Choisir le modèle`} size="lg">
      {options === null ? (
        <div className="py-10">
          <Spinner />
        </div>
      ) : options.length === 0 ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-500 text-center py-4">
            Cet article n'a pas d'options enregistrées.
          </p>
          <div className="flex justify-center gap-2 pb-2">
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
            >
              Continuer sans option
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pb-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onSelect(o)}
              className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-transparent bg-white text-left shadow-sm ring-1 ring-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <OptionVisual
                  option={o}
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-center px-3 py-2.5">
                <span className="text-sm font-semibold text-slate-900">{o.nom}</span>
                {o.description && (
                  <span className="mt-0.5 line-clamp-1 text-xs text-slate-500">{o.description}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
