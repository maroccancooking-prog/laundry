/*
# Stockage des photos d'articles

## Changements
- Création d'un espace de fichiers public `article-photos` pour les photos du catalogue.
- Taille maximale par photo : 5 Mo. Formats acceptés : JPEG, PNG, WebP.

## Sécurité
- Lecture publique : les photos s'affichent sur la galerie tactile et sur les écrans du comptoir.
- Ajout autorisé uniquement dans cet espace, uniquement pour les formats acceptés.
- Pas de modification ni de suppression de fichiers depuis l'application.
- Application sans connexion : même modèle d'accès que le reste du catalogue.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'article-photos',
  'article-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "anon_select_article_photos" ON storage.objects;
CREATE POLICY "anon_select_article_photos" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'article-photos');

DROP POLICY IF EXISTS "anon_insert_article_photos" ON storage.objects;
CREATE POLICY "anon_insert_article_photos" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'article-photos');
