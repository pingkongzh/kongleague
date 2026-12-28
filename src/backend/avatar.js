import { supabase } from './client';
import { errorText } from './errors';

// Gross genug für die Grossansicht in der Spielerkarte (#14), auch auf Handys mit hoher Auflösung
const SIZE = 800;

/**
 * Bild quadratisch zuschneiden (Mitte) und auf 800 × 800 Pixel als JPEG
 * verkleinern. Handyfotos werden so von mehreren MB auf etwa 80–150 KB reduziert.
 */
export async function squareJpeg(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Bitte ein Bild auswählen');
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('Dieses Bild lässt sich nicht öffnen. Bitte wähl ein anderes oder mach ein neues Foto.');
  });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close?.();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Bild konnte nicht verarbeitet werden'))),
      'image/jpeg',
      0.85,
    ),
  );
}

/** Eigenes Profilbild hochladen und das bisherige löschen. */
export async function uploadOwnAvatar(userId, file, previousPath) {
  const blob = await squareJpeg(file);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (uploadError) throw new Error(errorText(uploadError));

  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
  if (error) {
    await supabase.storage.from('avatars').remove([path]);
    throw new Error(errorText(error));
  }
  // Altes Bild aufräumen; schlägt das fehl, bleibt nur eine ungenutzte Datei zurück
  if (previousPath) await supabase.storage.from('avatars').remove([previousPath]);
  return path;
}

/** Admin: unpassendes Profilbild löschen. Das Mitglied muss danach ein neues hochladen. */
export async function adminRemoveAvatar(profileId, path) {
  const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', profileId);
  if (error) throw new Error(errorText(error));
  if (path) {
    const { data, error: removeError } = await supabase.storage.from('avatars').remove([path]);
    if (removeError || !data?.length) {
      throw new Error('Das Bild ist nicht mehr verknüpft, die Datei konnte aber nicht gelöscht werden');
    }
  }
}
