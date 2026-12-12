import { useEffect, useRef, useState } from 'react';
import { Grid3x3, Plus, Trash2, Shirt, Sparkles, Download, FileSpreadsheet, FileText, Layers } from 'lucide-react';
import { exportTarifsCsv, exportTarifsPdf } from '@/lib/export';
import {
  Button,
  Card,
  Input,
  Modal,
  Spinner,
  EmptyState,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';
import {
  fetchArticles,
  fetchPrestations,
  fetchTarifs,
} from '@/lib/api';
import { ArticleForm } from '@/components/ArticleForm';
import { ArticleOptionsManager } from '@/components/ArticleOptionsManager';
import { Article, ArticleOption, Prestation, Tarif } from '@/lib/types';
import { formatMAD } from '@/lib/format';

export function Tarifs() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [prestations, setPrestations] = useState<Prestation[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'tarifs' | 'articles' | 'prestations'>('tarifs');

  async function load() {
    setLoading(true);
    try {
      const [a, p, t] = await Promise.all([
        fetchArticles(),
        fetchPrestations(),
        fetchTarifs(),
      ]);
      setArticles(a);
      setPrestations(p);
      setTarifs(t);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tarifs & catalogue</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gérez les articles, prestations et prix appliqués au comptoir
          </p>
        </div>
        <ExportMenu articles={articles} prestations={prestations} tarifs={tarifs} />
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['tarifs', 'articles', 'prestations'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              tab === t
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : tab === 'tarifs' ? (
        <TarifsTab
          articles={articles}
          prestations={prestations}
          tarifs={tarifs}
          onChanged={load}
        />
      ) : tab === 'articles' ? (
        <ArticlesTab articles={articles} prestations={prestations} onChanged={load} />
      ) : (
        <PrestationsTab prestations={prestations} onChanged={load} />
      )}
    </div>
  );
}

function TarifsTab({
  articles,
  prestations,
  tarifs,
  onChanged,
}: {
  articles: Article[];
  prestations: Prestation[];
  tarifs: Tarif[];
  onChanged: () => void;
}) {
  const [editingCell, setEditingCell] = useState<{ articleId: string; prestationId: string } | null>(null);
  const [cellValue, setCellValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const prixMap = new Map<string, Tarif>();
  for (const t of tarifs) prixMap.set(`${t.article_id}|${t.prestation_id}`, t);

  const filteredArticles = articles.filter(
    (a) =>
      a.nom.toLowerCase().includes(search.toLowerCase()) ||
      (a.description || '').toLowerCase().includes(search.toLowerCase())
  );

  function openCell(articleId: string, prestationId: string) {
    const t = prixMap.get(`${articleId}|${prestationId}`);
    setEditingCell({ articleId, prestationId });
    setCellValue(t ? String(t.prix) : '');
    setError(null);
  }

  async function commitCell() {
    if (!editingCell) return;
    const { articleId, prestationId } = editingCell;
    const trimmed = cellValue.trim();
    const existing = prixMap.get(`${articleId}|${prestationId}`);

    if (trimmed === '') {
      if (existing) {
        setSaving(true);
        try {
          await supabase.from('tarifs').delete().eq('id', existing.id);
          onChanged();
        } catch (err: any) {
          setError(err.message || 'Erreur');
        } finally {
          setSaving(false);
        }
      }
      setEditingCell(null);
      return;
    }

    const p = parseFloat(trimmed);
    if (isNaN(p) || p < 0) {
      setError('Prix invalide');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (existing) {
        const { error } = await supabase.from('tarifs').update({ prix: p }).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('tarifs')
          .insert({ article_id: articleId, prestation_id: prestationId, prix: p });
        if (error) throw error;
      }
      setEditingCell(null);
      onChanged();
    } catch (err: any) {
      setError(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  }

  if (articles.length === 0 || prestations.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Grid3x3 className="w-12 h-12" />}
          title="Matrice des tarifs vide"
          message="Créez au moins un article et une prestation pour définir vos prix."
          action={
            <Button
              onClick={() => {
                if (articles.length === 0) {
                  document.dispatchEvent(new CustomEvent('open-article-form'));
                } else {
                  document.dispatchEvent(new CustomEvent('open-prestation-form'));
                }
              }}
            >
              <Plus className="w-4 h-4" /> {articles.length === 0 ? 'Créer un article' : 'Créer une prestation'}
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un article..."
          className="sm:max-w-xs"
        />
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-teal-100 border border-teal-300" /> prix défini
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-50 border border-slate-200" /> à définir
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="sticky left-0 z-10 bg-slate-50 text-left px-4 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider min-w-[180px]">
                  Article
                </th>
                {prestations.map((p) => (
                  <th
                    key={p.id}
                    className="px-3 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider text-center min-w-[110px]"
                    title={p.description || undefined}
                  >
                    {p.nom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredArticles.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/50">
                  <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-medium text-slate-700 border-r border-slate-100">
                    {a.nom}
                  </td>
                  {prestations.map((p) => {
                    const t = prixMap.get(`${a.id}|${p.id}`);
                    const isEditing =
                      editingCell?.articleId === a.id && editingCell?.prestationId === p.id;
                    return (
                      <td
                        key={p.id}
                        className="px-1.5 py-1.5 text-center"
                        onClick={() => !isEditing && openCell(a.id, p.id)}
                      >
                        {isEditing ? (
                          <div className="space-y-1">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={cellValue}
                              autoFocus
                              onChange={(e) => setCellValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitCell();
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              className="w-full rounded-md border border-teal-500 px-2 py-1 text-sm text-slate-800 text-right focus:outline-none focus:ring-2 focus:ring-teal-200"
                              placeholder="0.00"
                            />
                            {error && <p className="text-[11px] text-rose-600">{error}</p>}
                          </div>
                        ) : (
                          <button
                            className={`w-full rounded-md px-2 py-1 text-sm font-medium transition-colors cursor-pointer ${
                              t
                                ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                                : 'bg-slate-50 text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                            }`}
                            title={t ? 'Modifier le prix' : 'Définir un prix'}
                          >
                            {t ? formatMAD(t.prix) : '—'}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {filteredArticles.length === 0 && (
                <tr>
                  <td colSpan={prestations.length + 1} className="px-4 py-8 text-center text-slate-400">
                    Aucun article ne correspond à « {search} »
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editingCell && (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditingCell(null)} disabled={saving}>
            Annuler
          </Button>
          <Button size="sm" onClick={commitCell} disabled={saving}>
            {saving ? 'Enregistrement...' : 'Valider le prix'}
          </Button>
        </div>
      )}
    </>
  );
}

function ArticlesTab({
  articles,
  prestations,
  onChanged,
}: {
  articles: Article[];
  prestations: Prestation[];
  onChanged: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [optionsFor, setOptionsFor] = useState<{ article: Article; options: ArticleOption[] } | null>(null);

  useEffect(() => {
    const open = () => setShowForm(true);
    document.addEventListener('open-article-form', open);
    return () => document.removeEventListener('open-article-form', open);
  }, []);

  async function ouvrirOptions(a: Article) {
    const { data } = await supabase
      .from('article_options')
      .select('*')
      .eq('article_id', a.id)
      .order('nom');
    setOptionsFor({ article: a, options: data ?? [] });
  }

  async function supprimer(id: string) {
    if (!confirm('Supprimer cet article ? Les tarifs associés seront aussi supprimés.')) return;
    await supabase.from('articles').delete().eq('id', id);
    onChanged();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Nouvel article
        </Button>
      </div>
      {articles.length === 0 ? (
        <Card>
          <EmptyState icon={<Shirt className="w-12 h-12" />} title="Aucun article" />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-slate-800">{a.nom}</div>
                  {a.description && (
                    <div className="text-sm text-slate-500 mt-1">{a.description}</div>
                  )}
                </div>
                <button
                  onClick={() => supprimer(a.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={() => ouvrirOptions(a)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50"
              >
                <Layers className="w-3.5 h-3.5" /> Gérer les options
              </button>
            </Card>
          ))}
        </div>
      )}
      {showForm && (
        <ArticleForm
          prestations={prestations}
          onClose={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            onChanged();
          }}
        />
      )}
      {optionsFor && (
        <ArticleOptionsManager
          article={optionsFor.article}
          initialOptions={optionsFor.options}
          onClose={() => setOptionsFor(null)}
          onChanged={onChanged}
        />
      )}
    </>
  );
}

function PrestationsTab({
  prestations,
  onChanged,
}: {
  prestations: Prestation[];
  onChanged: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [nom, setNom] = useState('');

  useEffect(() => {
    const open = () => setShowForm(true);
    document.addEventListener('open-prestation-form', open);
    return () => document.removeEventListener('open-prestation-form', open);
  }, []);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) return;
    setSaving(true);
    try {
      await supabase.from('prestations').insert({ nom: nom.trim(), description: description.trim() || null });
      setShowForm(false);
      setNom('');
      setDescription('');
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function supprimer(id: string) {
    if (!confirm('Supprimer cette prestation ? Les tarifs associés seront aussi supprimés.')) return;
    await supabase.from('prestations').delete().eq('id', id);
    onChanged();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Nouvelle prestation
        </Button>
      </div>
      {prestations.length === 0 ? (
        <Card>
          <EmptyState icon={<Sparkles className="w-12 h-12" />} title="Aucune prestation" />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {prestations.map((p) => (
            <Card key={p.id} className="p-4 flex items-start justify-between">
              <div>
                <div className="font-semibold text-slate-800">{p.nom}</div>
                {p.description && (
                  <div className="text-sm text-slate-500 mt-1">{p.description}</div>
                )}
              </div>
              <button
                onClick={() => supprimer(p.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}
      {showForm && (
        <Modal open onClose={() => setShowForm(false)} title="Nouvelle prestation">
          <form onSubmit={submit} className="space-y-4">
            <Input label="Nom *" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Nettoyage à sec" autoFocus />
            <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optionnel" />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>Créer</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function ExportMenu({
  articles,
  prestations,
  tarifs,
}: {
  articles: Article[];
  prestations: Prestation[];
  tarifs: Tarif[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const disabled = articles.length === 0 || prestations.length === 0;

  return (
    <div className="relative" ref={ref}>
      <Button variant="outline" onClick={() => setOpen((v) => !v)} disabled={disabled}>
        <Download className="w-4 h-4" /> Exporter
      </Button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl bg-white shadow-lg border border-slate-200 py-1.5">
          <button
            onClick={() => {
              setOpen(false);
              exportTarifsCsv(articles, prestations, tarifs);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-600" />
            <span>
              Export CSV
              <span className="block text-xs text-slate-400">Tableau des prix (Excel)</span>
            </span>
          </button>
          <button
            onClick={() => {
              setOpen(false);
              exportTarifsPdf(articles, prestations, tarifs);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            <span>
              Export PDF
              <span className="block text-xs text-slate-400">Grille imprimable</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
