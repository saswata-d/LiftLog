import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Loader2, Video, Upload, FileJson, Link } from "lucide-react";
import { useExercises, useCreateExercise, useUpdateExercise, useDeleteExercise } from "@/hooks/use-exercises";
import { insertExerciseSchema, type Exercise, type InsertExercise } from "@shared/schema";
import { Layout } from "@/components/Layout";
import { ExerciseCard } from "@/components/ExerciseCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ExercisesPage() {
  const { data: exercises, isLoading } = useExercises();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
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
        <div className="flex gap-2">
          <Button onClick={() => setIsImportOpen(true)} size="icon" variant="outline" className="rounded-full h-10 w-10" data-testid="button-import-exercises">
            <Upload className="w-5 h-5" />
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} size="icon" className="rounded-full h-10 w-10 shadow-lg shadow-orange-500/20 bg-orange-500 hover:bg-orange-600" data-testid="button-add-exercise">
            <Plus className="w-5 h-5" />
          </Button>
        </div>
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
              <Button variant="ghost" onClick={() => setIsCreateOpen(true)} className="text-orange-500 underline">Create one?</Button>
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

      <ImportExercisesDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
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

function ImportExercisesDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [jsonText, setJsonText] = useState("");
  const [urlText, setUrlText] = useState("");
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const deleteAllMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", "/api/exercises/all");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/exercises"] });
      toast({ title: "Deleted", description: `Removed ${data.deleted} exercises.` });
      setShowDeleteConfirm(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete exercises.", variant: "destructive" });
    }
  });

  const transformExternalFormat = (exercises: any[]): any[] => {
    return exercises.map(ex => {
      if (ex.primaryMuscles) {
        const muscleGroup = Array.isArray(ex.primaryMuscles) && ex.primaryMuscles.length > 0
          ? ex.primaryMuscles[0].charAt(0).toUpperCase() + ex.primaryMuscles[0].slice(1)
          : "";
        const equipment = ex.equipment === "body only" ? "Bodyweight" 
          : ex.equipment ? ex.equipment.charAt(0).toUpperCase() + ex.equipment.slice(1) 
          : "";
        const notes = Array.isArray(ex.instructions) ? ex.instructions.join(" ").slice(0, 500) : "";
        
        // Handle images array from free-exercise-db format
        let thumbnailUrl = null;
        if (ex.images && Array.isArray(ex.images) && ex.images.length > 0) {
          // The images array contains filenames like "0.jpg", "1.jpg"
          // Construct full URL using the exercise id/folder name
          const exerciseId = ex.id || ex.name?.toLowerCase().replace(/[^a-z0-9]/g, '_');
          if (exerciseId) {
            thumbnailUrl = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${exerciseId}/${ex.images[0]}`;
          }
        }
        
        return {
          name: ex.name,
          muscleGroup,
          equipment,
          notes: notes || null,
          thumbnailUrl,
          videoUrl: null,
        };
      }
      return ex;
    });
  };

  const importMutation = useMutation({
    mutationFn: async (exercises: any[]) => {
      const transformed = transformExternalFormat(exercises);
      const res = await apiRequest("POST", "/api/exercises/import", { exercises: transformed });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/exercises"] });
      toast({ 
        title: "Import Complete", 
        description: `Imported ${data.imported} exercises. ${data.skipped > 0 ? `${data.skipped} duplicates skipped.` : ""}` 
      });
      setJsonText("");
      setUrlText("");
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Import Failed", description: "Could not import exercises. Check your data format.", variant: "destructive" });
    }
  });

  const handleUrlImport = async () => {
    if (!urlText.trim()) return;
    setIsLoadingUrl(true);
    try {
      const res = await fetch(urlText.trim());
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      const exercises = Array.isArray(data) ? data : data.exercises;
      if (Array.isArray(exercises)) {
        importMutation.mutate(exercises);
      } else {
        toast({ title: "Invalid Format", description: "Expected an array of exercises.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Fetch Error", description: "Could not fetch data from URL.", variant: "destructive" });
    } finally {
      setIsLoadingUrl(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      
      if (file.name.endsWith(".csv")) {
        const exercises = parseCSV(content);
        if (exercises.length > 0) {
          importMutation.mutate(exercises);
        } else {
          toast({ title: "Invalid CSV", description: "No valid exercises found in CSV file.", variant: "destructive" });
        }
      } else {
        try {
          const data = JSON.parse(content);
          const exercises = Array.isArray(data) ? data : data.exercises;
          if (Array.isArray(exercises)) {
            importMutation.mutate(exercises);
          } else {
            toast({ title: "Invalid JSON", description: "Expected an array of exercises or { exercises: [...] }", variant: "destructive" });
          }
        } catch {
          toast({ title: "Parse Error", description: "Could not parse the file.", variant: "destructive" });
        }
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const parseCSV = (content: string): any[] => {
    const lines = content.trim().split("\n");
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/"/g, ""));
    const exercises: any[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map(v => v.trim().replace(/"/g, ""));
      const exercise: any = {};
      
      headers.forEach((header, idx) => {
        if (header === "name") exercise.name = values[idx];
        else if (header === "musclegroup" || header === "muscle group" || header === "muscle") exercise.muscleGroup = values[idx];
        else if (header === "equipment") exercise.equipment = values[idx];
        else if (header === "notes") exercise.notes = values[idx];
        else if (header === "thumbnailurl" || header === "thumbnail") exercise.thumbnailUrl = values[idx];
        else if (header === "videourl" || header === "video") exercise.videoUrl = values[idx];
      });
      
      if (exercise.name) exercises.push(exercise);
    }
    
    return exercises;
  };

  const handlePasteImport = () => {
    try {
      const data = JSON.parse(jsonText);
      const exercises = Array.isArray(data) ? data : data.exercises;
      if (Array.isArray(exercises)) {
        importMutation.mutate(exercises);
      } else {
        toast({ title: "Invalid Format", description: "Expected an array of exercises.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Parse Error", description: "Invalid JSON format.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-orange-500" />
            Import Exercises
          </DialogTitle>
          <DialogDescription>
            Import exercises from a JSON or CSV file, or paste JSON data directly.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv"
              onChange={handleFileUpload}
              className="hidden"
              data-testid="input-file-upload"
            />
            <Button
              variant="outline"
              className="w-full py-8 border-dashed border-2 hover:border-orange-500"
              onClick={() => fileInputRef.current?.click()}
              disabled={importMutation.isPending}
              data-testid="button-upload-file"
            >
              <Upload className="w-5 h-5 mr-2" />
              Upload JSON or CSV File
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or import from URL</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="https://example.com/exercises.json"
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
              className="flex-1"
              data-testid="input-url"
            />
            <Button 
              onClick={handleUrlImport} 
              disabled={!urlText.trim() || isLoadingUrl || importMutation.isPending}
              className="bg-orange-500 hover:bg-orange-600"
              data-testid="button-import-url"
            >
              {isLoadingUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link className="w-4 h-4" />}
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or paste JSON</span>
            </div>
          </div>

          <Textarea
            placeholder='[{"name": "Lat Pulldown", "muscleGroup": "Back", "equipment": "Cable"}]'
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="min-h-[100px] font-mono text-sm"
            data-testid="textarea-json-input"
          />
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button 
            variant="destructive" 
            onClick={() => setShowDeleteConfirm(true)}
            disabled={deleteAllMutation.isPending}
            className="sm:mr-auto"
            data-testid="button-delete-all-exercises"
          >
            Delete All Exercises
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handlePasteImport} 
            disabled={!jsonText.trim() || importMutation.isPending}
            className="bg-orange-500 hover:bg-orange-600"
            data-testid="button-import-json"
          >
            {importMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Import JSON
          </Button>
        </DialogFooter>
      </DialogContent>

      <AlertDialog open={showDeleteConfirm} onOpenChange={(open) => {
        setShowDeleteConfirm(open);
        if (!open) setDeleteConfirmText("");
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete All Exercises?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all exercises from your library. This action cannot be undone.
              <br /><br />
              Type <strong>DELETE</strong> to confirm:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            className="mt-2"
            data-testid="input-delete-confirm"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteAllMutation.mutate()}
              disabled={deleteConfirmText !== "DELETE" || deleteAllMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-all"
            >
              {deleteAllMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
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
