import { useQuery } from '@tanstack/react-query';
import { fetchPhotos } from '../api/photos';

export function usePhotos() {
  return useQuery({
    queryKey: ['photos'],
    queryFn: fetchPhotos
  });
}
