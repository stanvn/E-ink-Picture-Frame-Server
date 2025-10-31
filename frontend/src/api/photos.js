import { del, get, post } from './client';

export async function fetchPhotos() {
  const payload = await get('/api/photos');
  return payload?.data ?? [];
}

export async function fetchPhoto(photoId) {
  const payload = await get(`/api/photos/${photoId}`);
  return payload?.data ?? null;
}

export async function uploadPhoto(file) {
  const formData = new FormData();
  formData.append('file', file);
  const payload = await post('/api/photos', formData);
  return payload?.data ?? null;
}

export async function deletePhoto(photoId) {
  await del(`/api/photos/${photoId}`);
  return true;
}
