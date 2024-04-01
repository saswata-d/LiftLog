import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertRoutine, type InsertRoutineExercise } from "@shared/schema";

type CreateRoutineInput = InsertRoutine & {
  exercises?: Omit<InsertRoutineExercise, "routineId">[];
};

export function useRoutines() {
  return useQuery({
    queryKey: [api.routines.list.path],
    queryFn: async () => {
      const res = await fetch(api.routines.list.path);
      if (!res.ok) throw new Error("Failed to fetch routines");
      return api.routines.list.responses[200].parse(await res.json());
    },
  });
}

export function useRoutine(id: number) {
  return useQuery({
    queryKey: [api.routines.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const url = buildUrl(api.routines.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch routine");
      return api.routines.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRoutine() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateRoutineInput) => {
      const res = await fetch(api.routines.create.path, {
        method: api.routines.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.routines.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create routine");
      }
      return api.routines.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.routines.list.path] }),
  });
}

export function useDeleteRoutine() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.routines.delete.path, { id });
      const res = await fetch(url, { method: api.routines.delete.method });
      if (!res.ok) throw new Error("Failed to delete routine");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.routines.list.path] }),
  });
}
