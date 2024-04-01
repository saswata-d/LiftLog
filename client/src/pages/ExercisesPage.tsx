import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Loader2, Play, Video } from "lucide-react";
import { useExercises, useCreateExercise, useUpdateExercise, useDeleteExercise } from "@/hooks/use-exercises";
import { insertExerciseSchema, type Exercise, type InsertExercise } from "@shared/schema";
import { Layout } from "@/components/Layout";
import { ExerciseCard } from "@/components/ExerciseCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function ExercisesPage() {
  const { data: exercises, isLoading } = useExercises();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredExercises = exercises?.filter(ex => 
    ex.name.toLowerCase().includes(search.toLowerCase()) || 
    ex.muscleGroup?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout 
      title="Exercises" 
      action={
        <Button onClick={() => setIsCreateOpen(true)} size="icon" className="rounded-full h-10 w-10 shadow-lg shadow-orange-500/20 bg-orange-500 hover:bg-orange-600" data-testid="button-add-exercise">
          <Plus className="w-5 h-5" />
        </Button>
      }
    >
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input 
          className="pl-9 bg-white dark:bg-card border-transparent shadow-sm focus-visible:ring-orange-500/20" 
          placeholder="Search exercises..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-exercises"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredExercises?.map((exercise) => (
            <ExerciseCard 
              key={exercise.id} 
              exercise={exercise} 
              onEdit={setEditingExercise}
              onDelete={setDeletingId}
            />
          ))}
          {filteredExercises?.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <p>No exercises found.</p>
              <Button variant="link" onClick={() => setIsCreateOpen(true)}>Create one?</Button>
            </div>
          )}
        </div>
      )}

      <ExerciseFormDialog 
        open={isCreateOpen} 
        onOpenChange={setIsCreateOpen} 
      />

      <ExerciseFormDialog 
        open={!!editingExercise} 
        onOpenChange={(open) => !open && setEditingExercise(null)} 
        exercise={editingExercise} 
      />

      <DeleteConfirmation 
        open={!!deletingId} 
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={() => deletingId && setDeletingId(null)}
        id={deletingId}
      />
    </Layout>
  );
}

function ExerciseFormDialog({ open, onOpenChange, exercise }: { open: boolean, onOpenChange: (open: boolean) => void, exercise?: Exercise | null }) {
  const { toast } = useToast();
  const createMutation = useCreateExercise();
  const updateMutation = useUpdateExercise();

  const form = useForm<InsertExercise>({
    resolver: zodResolver(insertExerciseSchema),
    defaultValues: {
      name: "",
      muscleGroup: "",
      equipment: "",
      thumbnailUrl: "",
      videoUrl: "",
      notes: "",
      archived: false,
    },
  });

  const isOpen = open;
  if (isOpen && exercise && form.getValues().name !== exercise.name) {
    form.reset(exercise);
  } else if (isOpen && !exercise && form.getValues().name !== "") {
    form.reset({ name: "", muscleGroup: "", equipment: "", thumbnailUrl: "", videoUrl: "", notes: "", archived: false });
  }

  const onSubmit = async (data: InsertExercise) => {
    try {
      if (exercise) {
        await updateMutation.mutateAsync({ id: exercise.id, ...data });
        toast({ title: "Updated", description: "Exercise updated successfully." });
      } else {
        await createMutation.mutateAsync(data);
        toast({ title: "Created", description: "Exercise created successfully." });
      }
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{exercise ? "Edit Exercise" : "New Exercise"}</DialogTitle>
          <DialogDescription>Add details about the movement.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Bench Press" {...field} data-testid="input-exercise-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="muscleGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Target Muscle</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger data-testid="select-muscle-group">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio", "Full Body"].map(m => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="equipment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Equipment</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger data-testid="select-equipment">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Kettlebell", "Band", "Other"].map(e => (
                          <SelectItem key={e} value={e}>{e}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="thumbnailUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail URL (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} value={field.value || ''} data-testid="input-thumbnail-url" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="videoUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Video className="w-4 h-4" /> Video URL (Optional)
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="YouTube, Vimeo, or direct link..." {...field} value={field.value || ''} data-testid="input-video-url" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="submit" disabled={isPending} className="w-full bg-orange-500 hover:bg-orange-600" data-testid="button-save-exercise">
                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {exercise ? "Save Changes" : "Create Exercise"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmation({ open, onOpenChange, onConfirm, id }: { open: boolean, onOpenChange: (open: boolean) => void, onConfirm: () => void, id: number | null }) {
  const deleteMutation = useDeleteExercise();
  const { toast } = useToast();

  const handleConfirm = async () => {
    if (!id) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast({ title: "Deleted", description: "Exercise removed from library." });
      onConfirm();
    } catch {
      toast({ title: "Error", description: "Could not delete exercise.", variant: "destructive" });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the exercise.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="button-confirm-delete">
            {deleteMutation.isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
