import { paths } from '../config';
import { readJsonFile, writeJsonFile } from '../utils/jsonStore';
import { Photo } from '../types/domain';

export async function getAll(): Promise<Photo[]> {
  return readJsonFile<Photo[]>(paths.photosFile, []);
}

export async function saveAll(photos: Photo[]): Promise<void> {
  await writeJsonFile(paths.photosFile, photos);
}
