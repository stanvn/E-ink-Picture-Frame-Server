import { useQuery } from '@tanstack/react-query';
import { fetchFrame } from '../api/frames';

export function useFrame(frameId, options = {}) {
  return useQuery({
    queryKey: ['frames', frameId],
    queryFn: () => fetchFrame(frameId),
    enabled: Boolean(frameId) && (options.enabled ?? true),
    ...options
  });
}
