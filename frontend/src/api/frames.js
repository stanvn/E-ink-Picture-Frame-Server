import { del, get, post, put } from './client';

export async function fetchFrames() {
  const payload = await get('/api/frames');
  return payload?.data ?? [];
}

export async function fetchFrame(frameId) {
  const payload = await get(`/api/frames/${frameId}`);
  return payload?.data ?? null;
}

export async function createFrame(input) {
  const payload = await post('/api/frames', input);
  return payload?.data ?? null;
}

export async function updateFrame(frameId, input) {
  const payload = await put(`/api/frames/${frameId}`, input);
  return payload?.data ?? null;
}

export async function deleteFrame(frameId) {
  await del(`/api/frames/${frameId}`);
  return true;
}
