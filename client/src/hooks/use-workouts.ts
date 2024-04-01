import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertWorkoutSession, type InsertWorkoutExercise, type InsertSet } from "@shared/schema";

export function useWorkouts() {
  return useQuery({
    queryKey: [api.workouts.list.path],
    queryFn: async () => {
      const res = await fetch(api.workouts.list.path);
      if (!res.ok) throw new Error("Failed to fetch workouts");
      return api.workouts.list.responses[200].parse(await res.json());
    },
  });
}

export function useWorkout(id: number) {
  return useQuery({
    queryKey: [api.workouts.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const url = buildUrl(api.workouts.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch workout");
      return api.workouts.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<InsertWorkoutSession>) => {
      const res = await fetch(api.workouts.create.path, {
        method: api.workouts.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create workout");
      return api.workouts.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workouts.list.path] });
    },
  });
}

export function useFinishWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes?: string }) => {
      const url = buildUrl(api.workouts.finish.path, { id });
      const res = await fetch(url, {
        method: api.workouts.finish.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endTime: new Date().toISOString(), notes }),
      });
      if (!res.ok) throw new Error("Failed to finish workout");
      return api.workouts.finish.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.workouts.list.path] }),
  });
}

export function useAddWorkoutExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, ...data }: { sessionId: number } & Omit<InsertWorkoutExercise, "sessionId">) => {
      const url = buildUrl(api.workouts.addExercise.path, { id: sessionId });
      const res = await fetch(url, {
        method: api.workouts.addExercise.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to add exercise");
      return api.workouts.addExercise.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.workouts.get.path, variables.sessionId] });
    },
  });
}

export function useAddSet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ exerciseId, ...data }: { exerciseId: number } & Omit<InsertSet, "workoutExerciseId">) => {
      const url = buildUrl(api.workouts.addSet.path, { exerciseId });
      const res = await fetch(url, {
        method: api.workouts.addSet.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to add set");
      return api.workouts.addSet.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      // Invalidate all workouts to be safe, or optimize to specific workout if possible
      queryClient.invalidateQueries({ queryKey: [api.workouts.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.workouts.get.path] });
    },
  });
}

export function useUpdateSet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertSet>) => {
      const url = buildUrl(api.workouts.updateSet.path, { id });
      const res = await fetch(url, {
        method: api.workouts.updateSet.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update set");
      return api.workouts.updateSet.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workouts.get.path] });
    },
  });
}

export function useDeleteSet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.workouts.deleteSet.path, { id });
      const res = await fetch(url, { method: api.workouts.deleteSet.method });
      if (!res.ok) throw new Error("Failed to delete set");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.workouts.get.path] });
    },
  });
}

export function useDeleteWorkoutExercise() {
  const queryClient = useQueryClient();
  return useMutation({
      mutationFn: async (id: number) => {
          const url = buildUrl(api.workouts.deleteExercise.path, { id });
          const res = await fetch(url, { method: api.workouts.deleteExercise.method });
          if (!res.ok) throw new Error("Failed to delete exercise");
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [api.workouts.get.path] });
      }
  })
}
