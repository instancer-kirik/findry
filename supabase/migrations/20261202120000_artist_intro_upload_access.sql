-- Intro uploads belong to the signed-in account. Accept either the account id
-- or an artist id that account owns as the first storage folder.

DROP POLICY IF EXISTS "Artist owners insert intro files" ON storage.objects;
CREATE POLICY "Artist owners insert intro files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'artist-media'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.artists
      WHERE artists.owner_id = auth.uid()
        AND artists.id::text = (storage.foldername(name))[1]
    )
  )
);

DROP POLICY IF EXISTS "Signed-in members read intro files" ON storage.objects;
CREATE POLICY "Signed-in members read intro files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'artist-media');

DROP POLICY IF EXISTS "Artist owners delete intro files" ON storage.objects;
CREATE POLICY "Artist owners delete intro files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'artist-media'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.artists
      WHERE artists.owner_id = auth.uid()
        AND artists.id::text = (storage.foldername(name))[1]
    )
  )
);

DROP POLICY IF EXISTS "Artist owners add intro rows" ON public.artist_media;
CREATE POLICY "Artist owners add intro rows"
ON public.artist_media
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.artists
    WHERE artists.id = artist_id
      AND artists.owner_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Artist owners remove intro rows" ON public.artist_media;
CREATE POLICY "Artist owners remove intro rows"
ON public.artist_media
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.artists
    WHERE artists.id = artist_id
      AND artists.owner_id = auth.uid()
  )
);
