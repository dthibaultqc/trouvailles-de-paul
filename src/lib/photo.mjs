import { access } from 'node:fs/promises';
import path from 'node:path';

export const LEGENDE_PHOTO = 'Suggestion de présentation';

export function cheminPhotoAttendu(semaine, id, extension = 'jpg') {
  return `assets/billets/${semaine}/${id}.${extension}`;
}

export function photoValide(photo, semaine, id) {
  return photo === cheminPhotoAttendu(semaine, id, 'jpg') || photo === cheminPhotoAttendu(semaine, id, 'webp');
}

export async function resoudrePhoto(photo) {
  if (!photo || typeof photo !== 'string') return null;
  const relatif = photo.replace(/^\/+/, '');
  const candidats = [
    path.join(process.cwd(), relatif),
    path.join(process.cwd(), 'public', relatif),
    path.join(process.cwd(), 'dist', relatif),
  ];
  for (const candidat of candidats) {
    try {
      await access(candidat);
      return candidat;
    } catch {
      // On essaie le prochain emplacement.
    }
  }
  return null;
}

export function urlPhoto(photo) {
  if (!photo) return null;
  return `/${photo.replace(/^\/+/, '')}`;
}
