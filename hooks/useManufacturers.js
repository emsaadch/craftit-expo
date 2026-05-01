import { useQuery } from '@tanstack/react-query';
import { getPublicManufacturers, getManufacturerById } from '../services/manufacturerService';
import { queryKeys } from '../constants/queryKeys';

/**
 * Public manufacturers list with optional filters.
 */
export function useManufacturers(filters = {}) {
  return useQuery({
    queryKey: queryKeys.manufacturers.list(filters),
    queryFn: () => getPublicManufacturers(filters),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Single manufacturer public profile.
 */
export function useManufacturer(id) {
  return useQuery({
    queryKey: queryKeys.manufacturers.detail(id),
    queryFn: () => getManufacturerById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
