import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useWorkoutStore = create(
  persist(
    (set, get) => ({
      backups: {},

      saveBackup: (workoutId, snapshot) => {
        if (!workoutId) return;
        set((state) => ({
          backups: {
            ...state.backups,
            [workoutId]: {
              timestamp: Date.now(),
              workoutId,
              workoutTitle: snapshot.workoutTitle,
              effortMultiplier: snapshot.effortMultiplier,
              workoutIntensity: snapshot.workoutIntensity,
              workoutNotes: snapshot.workoutNotes,
              elapsedSeconds: snapshot.elapsedSeconds,
              exercises: snapshot.exercises,
              revision: snapshot.revision,
            },
          },
        }));
      },

      getBackup: (workoutId) => {
        if (!workoutId) return null;
        return get().backups[workoutId] || null;
      },

      clearBackup: (workoutId) => {
        if (!workoutId) return;
        set((state) => {
          const next = { ...state.backups };
          delete next[workoutId];
          return { backups: next };
        });
      },
    }),
    {
      name: 'repreaper-active-workout-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ backups: state.backups }),
    }
  )
);

export default useWorkoutStore;
