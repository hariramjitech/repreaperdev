import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { exerciseService } from '../../../services/api';
import { queryKeys } from '../../../lib/queryKeys';
import {
  EMPTY_EXERCISE_METADATA,
  getPrimaryMuscleRegions,
  normalizeExerciseMetadata,
} from '../../../utils/exerciseMetadata';

export function useExerciseMetadata({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: queryKeys.exercises.metadata(),
    enabled,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
    queryFn: async () => {
      const res = await exerciseService.getMetadata();
      return normalizeExerciseMetadata(res);
    },
  });

  const metadata = query.data || EMPTY_EXERCISE_METADATA;

  const primaryMuscleRegions = useMemo(
    () => getPrimaryMuscleRegions(metadata),
    [metadata]
  );

  return {
    metadata,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    movementPatterns: metadata.movementPatterns,
    equipmentTypes: metadata.equipmentTypes,
    skillLevels: metadata.skillLevels,
    lateralityTypes: metadata.lateralityTypes,
    exerciseTypes: metadata.exerciseTypes,
    mechanicsTypes: metadata.mechanicsTypes,
    forceTypes: metadata.forceTypes,
    muscleRegions: metadata.muscleRegions,
    primaryMuscleRegions,
    defaults: metadata.defaults,
  };
}

export default useExerciseMetadata;
