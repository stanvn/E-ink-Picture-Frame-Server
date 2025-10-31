import { useQuery } from '@tanstack/react-query';
import { fetchFrames } from '../api/frames';

export function useFrames() {
  return useQuery({
    queryKey: ['frames'],
    queryFn: fetchFrames
  });
}
