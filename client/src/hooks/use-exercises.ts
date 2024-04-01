import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type Exercise, type InsertExercise } from "@shared/schema";

export function useExercises() {
  return useQuery({
    queryKey: [api.exercises.list.path],
    queryFn: async () => {
      const res = await fetch(api.exercises.list.path);
      if (!res.ok) throw new Error("Failed to fetch exercises");
      return api.exercises.list.responses[200].parse(await res.json());
    },
  });
}

export function useExercise(id: number) {
  return useQuery({
    queryKey: [api.exercises.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const url = buildUrl(api.exercises.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch exercise");
      return api.exercises.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertExercise) => {
      const res = await fetch(api.exercises.create.path, {
        method: api.exercises.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.exercises.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create exercise");
      }
      return api.exercises.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.exercises.list.path] }),
  });
}

export function useUpdateExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertExercise>) => {
      const url = buildUrl(api.exercises.update.path, { id });
      const res = await fetch(url, {
        method: api.exercises.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update exercise");
      return api.exercises.update.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.exercises.list.path] }),
  });
}

export function useDeleteExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.exercises.delete.path, { id });
      const res = await fetch(url, { method: api.exercises.delete.method });
      if (!res.ok) throw new Error("Failed to delete exercise");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.exercises.list.path] }),
  });
}
