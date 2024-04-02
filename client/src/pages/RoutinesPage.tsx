import { useRoutines, useCreateRoutine, useDeleteRoutine } from "@/hooks/use-routines";
import { useCreateWorkout } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Plus, Dumbbell, MoreVertical, Trash2, Loader2, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertRoutineSchema, type InsertRoutine } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function RoutinesPage() {
  const { data: routines, isLoading } = useRoutines();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [startingRoutineId, setStartingRoutineId] = useState<number | null>(null);
  const deleteMutation = useDeleteRoutine();
  const createWorkoutMutation = useCreateWorkout();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleStartWorkout = async (routineId: number) => {
    setStartingRoutineId(routineId);
    try {
      const workout = await createWorkoutMutation.mutateAsync({ routineId });
      localStorage.setItem("activeWorkoutId", String(workout.id));
      setLocation("/workout");
    } catch (error) {
      toast({ title: "Error", description: "Failed to start workout", variant: "destructive" });
    } finally {
      setStartingRoutineId(null);
    }
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id, {
      onSuccess: () => toast({ title: "Deleted", description: "Routine removed." }),
      onError: () => toast({ title: "Error", description: "Failed to delete routine.", variant: "destructive" })
    });
  };

  return (
    <Layout 
      title="Routines" 
      action={
        <Button onClick={() => setIsCreateOpen(true)} size="icon" className="rounded-full h-10 w-10 shadow-lg shadow-orange-500/20 bg-orange-500 hover:bg-orange-600" data-testid="button-add-routine">
          <Plus className="w-5 h-5" />
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
      ) : (
        <div className="space-y-4">
          {routines?.map((routine: any) => (
            <Card key={routine.id} className="group card-hover border-border/50 bg-white dark:bg-card" data-testid={`card-routine-${routine.id}`}>
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0 gap-2">
                <CardTitle className="text-lg font-display">{routine.name}</CardTitle>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2" data-testid={`button-menu-${routine.id}`}>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(routine.id)} data-testid={`button-delete-routine-${routine.id}`}>
                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <p className="text-sm text-muted-foreground mb-3">{routine.description || "No description"}</p>
                <div className="space-y-1">
                  {routine.exercises?.slice(0, 3).map((ex: any) => (
                    <div key={ex.id} className="flex items-center text-sm">
                      <Dumbbell className="w-3 h-3 mr-2 text-orange-500/70" />
                      <span className="truncate">{ex.exercise?.name || "Deleted exercise"}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{ex.defaultSets} sets</span>
                    </div>
                  ))}
                  {routine.exercises?.length > 3 && (
                    <p className="text-xs text-muted-foreground pl-5">+ {routine.exercises.length - 3} more</p>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-border/30 flex justify-between items-center">
                   <span className="text-xs text-muted-foreground font-medium">{routine.exercises?.length || 0} exercises</span>
                   <Button 
                     size="sm" 
                     variant="ghost" 
                     className="h-7 text-xs text-orange-500 hover:text-orange-600 pr-0"
                     onClick={() => handleStartWorkout(routine.id)}
                     disabled={startingRoutineId !== null}
                     data-testid={`button-start-workout-${routine.id}`}
                   >
                     {startingRoutineId === routine.id ? (
                       <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                     ) : null}
                     Start Workout <ChevronRight className="w-3 h-3 ml-1" />
                   </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {routines?.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No routines yet.</p>
              <Button variant="link" onClick={() => setIsCreateOpen(true)} className="text-orange-500">Create your first routine</Button>
            </div>
          )}
        </div>
      )}

      <CreateRoutineDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Layout>
  );
}

function CreateRoutineDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const createMutation = useCreateRoutine();
  const form = useForm<InsertRoutine>({
    resolver: zodResolver(insertRoutineSchema),
    defaultValues: { name: "", description: "" }
  });

  const onSubmit = async (data: InsertRoutine) => {
    try {
      await createMutation.mutateAsync({ ...data, exercises: [] });
      toast({ title: "Created", description: "Routine created. Edit it to add exercises." });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast({ title: "Error", description: "Failed to create routine", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Routine</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input placeholder="e.g. Push Day" {...field} data-testid="input-routine-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl><Input placeholder="Focus on chest and triceps" {...field} value={field.value || ""} data-testid="input-routine-description" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending} className="bg-orange-500 hover:bg-orange-600" data-testid="button-create-routine">
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Routine
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
