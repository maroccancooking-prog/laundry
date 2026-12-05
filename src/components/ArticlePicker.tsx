import { useState } from 'react';
import { Check, ChevronDown, Shirt } from 'lucide-react';
import { Article } from '@/lib/types';
import { Modal } from '@/components/ui';

function ArticleVisual({ article, className = '' }: { article: Article; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!article.image_url || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 ${className}`}>
        <Shirt className="w-1/3 h-1/3 text-slate-400" />
      </div>
    );
  }

  return (
    <img
      src={article.image_url}
      alt={article.nom}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function ArticlePickerButton({
  article,
  onClick,
}: {
  article: Article | undefined;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-xl border border-slate-300 bg-white p-2 text-left transition-all duration-150 hover:border-teal-400 hover:shadow-sm active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
    >
      {article ? (
        <ArticleVisual article={article} className="h-12 w-12 shrink-0 rounded-lg" />
      ) : (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100">
          <Shirt className="h-5 w-5 text-slate-400" />
        </div>
      )}
      <span className="flex-1 truncate text-sm font-medium text-slate-800">
        {article?.nom ?? 'Choisir un article'}
      </span>
      <ChevronDown className="mr-1 h-4 w-4 text-slate-400 transition-transform group-hover:translate-y-0.5" />
    </button>
  );
}

export function ArticlePickerModal({
  articles,
  selectedId,
  onSelect,
  onClose,
}: {
  articles: Article[];
  selectedId: string;
  onSelect: (article: Article) => void;
  onClose: () => void;
}) {
  return (
    <Modal open onClose={onClose} title="Choisir un article">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {articles.map((a) => {
          const selected = a.id === selectedId;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelect(a)}
              aria-pressed={selected}
              className={`group relative flex min-h-[140px] flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all duration-200 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                selected
                  ? 'border-teal-500 shadow-md shadow-teal-100'
                  : 'border-transparent shadow-sm ring-1 ring-slate-200 hover:-translate-y-0.5 hover:shadow-md'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <ArticleVisual
                  article={a}
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                />
                {selected && (
                  <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-white shadow">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-center px-3 py-2.5">
                <span className="text-sm font-semibold text-slate-900">{a.nom}</span>
                {a.description && (
                  <span className="mt-0.5 line-clamp-1 text-xs text-slate-500">{a.description}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
