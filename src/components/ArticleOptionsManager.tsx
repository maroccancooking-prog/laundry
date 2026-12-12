import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button, Input, Modal, Textarea } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import {
  creerArticleOption,
  modifierArticleOption,
  supprimerArticleOption,
  uploadArticleOptionPhoto,
} from '@/lib/api';
import { Article, ArticleOption } from '@/lib/types';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export function ArticleOptionsManager({
  article,
  initialOptions,
  onClose,
  onChanged,
}: {
  article: Article;
  initialOptions: ArticleOption[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [options, setOptions] = useState<ArticleOption[]>(initialOptions);
  const [editing, setEditing] = useState<{ id: string | null; nom: string; description: string; image: File | null; preview: string | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function ouvrirAjout() {
    setErr(null);
    setEditing({ id: null, nom: '', description: '', image: null, preview: null });
  }

  function ouvrirEdition(o: ArticleOption) {
    setErr(null);
    setEditing({ id: o.id, nom: o.nom, description: o.description || '', image: null, preview: o.image_url });
  }

  function choisirPhoto(file: File | undefined) {
    if (!editing) return;
    setErr(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErr('Format non accepté : JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErr('La photo dépasse 5 Mo.');
      return;
    }
    setEditing({ ...editing, image: file, preview: URL.createObjectURL(file) });
  }

  async function enregistrer() {
    if (!editing || !editing.nom.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const image_url = editing.image ? await uploadArticleOptionPhoto(editing.image) : undefined;
      if (editing.id) {
        await modifierArticleOption(editing.id, {
          nom: editing.nom.trim(),
          description: editing.description.trim() || null,
          ...(image_url !== undefined ? { image_url } : {}),
        });
      } else {
        await creerArticleOption({
          article_id: article.id,
          nom: editing.nom.trim(),
          description: editing.description.trim() || null,
          image_url: image_url ?? null,
        });
      }
      setEditing(null);
      onChanged();
      const { data } = await supabase
        .from('article_options')
        .select('*')
        .eq('article_id', article.id)
        .order('nom');
      if (data) setOptions(data);
    } catch (e: any) {
      setErr(e.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  }

  async function supprimer(o: ArticleOption) {
    if (!confirm(`Supprimer l'option « ${o.nom} » ?`)) return;
    try {
      await supprimerArticleOption(o.id);
      setOptions((prev) => prev.filter((x) => x.id !== o.id));
      onChanged();
    } catch (e: any) {
      setErr(e.message || 'Erreur lors de la suppression');
    }
  }

  return (
    <Modal open onClose={onClose} title={`Options — ${article.nom}`} size="lg">
      <div className="space-y-4">
        {options.length === 0 && !editing && (
          <p className="text-sm text-slate-500 text-center py-6">
            Aucune option pour cet article. Ajoutez des variantes (ex. « Manches longues », « Manches courtes »).
          </p>
        )}

        {!editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            {options.map((o) => (
              <div key={o.id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                {o.image_url ? (
                  <img src={o.image_url} alt={o.nom} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-300">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-800 text-sm">{o.nom}</div>
                  {o.description && <div className="text-xs text-slate-500 mt-0.5">{o.description}</div>}
                </div>
                <div className="flex flex-col gap-1">
                  <button onClick={() => ouvrirEdition(o)} className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg" aria-label="Modifier">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => supprimer(o)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg" aria-label="Supprimer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {editing ? (
          <div className="space-y-4 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">
                {editing.id ? 'Modifier l\u2019option' : 'Nouvelle option'}
              </h3>
              <button onClick={() => setEditing(null)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg" aria-label="Annuler">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              {editing.preview ? (
                <div className="relative w-28 aspect-square overflow-hidden rounded-xl bg-slate-100">
                  <img src={editing.preview} alt="Aperçu" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, image: null, preview: null })}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow"
                    aria-label="Retirer la photo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <label className="flex w-28 aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-teal-400 hover:text-teal-600">
                  <ImagePlus className="h-6 w-6" />
                  <span className="text-[10px] font-medium">Photo</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => choisirPhoto(e.target.files?.[0])} />
                </label>
              )}
            </div>
            <Input label="Nom de l'option *" value={editing.nom} onChange={(e) => setEditing({ ...editing, nom: e.target.value })} placeholder="Ex : Manches longues" />
            <Textarea label="Description" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} rows={2} placeholder="Optionnel" />
            {err && <p className="text-sm text-rose-600">{err}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Annuler</Button>
              <Button type="button" size="sm" onClick={enregistrer} disabled={!editing.nom.trim() || saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" onClick={ouvrirAjout} className="w-full">
            <Plus className="w-4 h-4" /> Ajouter une option
          </Button>
        )}
      </div>
    </Modal>
  );
}
