import { useState } from 'react';
import { Check, Shirt } from 'lucide-react';
import { Article } from '@/lib/types';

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

export function ArticlePhotoGrid({
  articles,
  selectedId,
  onSelect,
}: {
  articles: Article[];
  selectedId: string;
  onSelect: (article: Article) => void;
}) {
  return (
    <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
      {articles.map((a) => {
        const selected = a.id === selectedId;
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => onSelect(a)}
            aria-pressed={selected}
            className={`group relative flex flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-all duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              selected
                ? 'border-teal-500 shadow-md shadow-teal-100'
                : 'border-transparent ring-1 ring-slate-200 hover:-translate-y-0.5 hover:shadow-md'
            }`}
          >
            <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
              <ArticleVisual
                article={a}
                className="h-full w-full transition-transform duration-500 group-hover:scale-105"
              />
              {selected && (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <span className="truncate px-1.5 py-1 text-[11px] font-medium text-slate-700">
              {a.nom}
            </span>
          </button>
        );
      })}
    </div>
  );
}
