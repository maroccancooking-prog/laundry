import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { creerArticle, uploadArticlePhoto } from '@/lib/api';
import { Article, Prestation } from '@/lib/types';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export function ArticleForm({
  prestations,
  onClose,
  onCreated,
}: {
  prestations: Prestation[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [nom, setNom] = useState('');
  const [prixParPrestation, setPrixParPrestation] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function choisirPhoto(file: File | undefined) {
    setErr(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErr('Format non accepté : utilisez une photo JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErr('La photo dépasse 5 Mo. Choisissez une photo plus légère.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function retirerPhoto() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhoto(null);
    setPreviewUrl(null);
  }

  const prixSaisis = Object.entries(prixParPrestation)
    .map(([prestationId, valeur]) => ({ prestationId, prix: parseFloat(valeur) }))
    .filter((p) => !isNaN(p.prix) && p.prix >= 0);
  const peutCreer = nom.trim() !== '' && prixSaisis.length > 0 && !saving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!peutCreer) return;
    setSaving(true);
    setErr(null);
    try {
      const image_url = photo ? await uploadArticlePhoto(photo) : null;
      await creerArticle({
        nom: nom.trim(),
        image_url,
        tarifs: prixSaisis,
      });
      onCreated();
    } catch (e: any) {
      setErr(e.message || 'Impossible de créer cet article. Réessayez.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Nouvel article">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Photo</span>
          {previewUrl ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
              <img src={previewUrl} alt="Aperçu de l'article" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={retirerPhoto}
                className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white"
                aria-label="Retirer la photo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:border-teal-400 hover:bg-teal-50/40 active:bg-teal-50">
              <ImagePlus className="h-8 w-8" />
              <span className="text-sm font-medium">Toucher pour ajouter une photo</span>
              <span className="text-xs text-slate-400">JPEG, PNG ou WebP, 5 Mo maximum</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => choisirPhoto(e.target.files?.[0])}
              />
            </label>
          )}
        </div>

        <Input
          label="Nom de l'article *"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Ex : Chemise"
          autoFocus
        />

        <div>
          <span className="block text-sm font-medium text-slate-700 mb-1.5">
            Prix par prestation (MAD) *
          </span>
          <div className="space-y-2">
            {prestations.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="flex-1 text-sm text-slate-600 truncate">{p.nom}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={prixParPrestation[p.id] ?? ''}
                  onChange={(e) =>
                    setPrixParPrestation((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                  placeholder="—"
                  className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm text-right text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-200 focus:border-teal-500"
                />
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Laissez vide les prestations sans tarif pour cet article.
          </p>
        </div>

        {err && <p className="text-sm text-rose-600">{err}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={!peutCreer}>
            {saving ? 'Enregistrement...' : 'Créer l\'article'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
