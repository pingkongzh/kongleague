-- Löschen und Ersetzen von Dateien braucht in Supabase Storage auch ein
-- Leserecht. Ohne diese Regel löschte die App ein Profilbild nicht wirklich.
create policy "Mitglieder sehen Profilbilder" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars');
