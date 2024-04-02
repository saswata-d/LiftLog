import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useRoutines } from "@/hooks/use-routines";
import { useCreateWorkout, useWorkout, useUpdateWorkoutStatus, useAddSet, useUpdateSet, useDeleteSet, useAddWorkoutExercise, useDeleteWorkoutExercise, useDuplicateSet } from "@/hooks/use-workouts";
import { useExercises, useCreateExercise } from "@/hooks/use-exercises";
import { Layout } from "@/components/Layout";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Plus, Clock, Trash2, Dumbbell, ChevronRight, X, Play, Pause, CheckCircle, Copy, Link, Search, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function fuzzyMatch(text: string, query: string): boolean {
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  if (lowerText.includes(lowerQuery)) return true;
  let queryIdx = 0;
  for (const char of lowerText) {
    if (char === lowerQuery[queryIdx]) queryIdx++;
    if (queryIdx === lowerQuery.length) return true;
  }
  return false;
}

const CATEGORIES = ["warmups", "stretching", "exercises", "cardio", "cooldown"] as const;
type Category = typeof CATEGORIES[number];

const CATEGORY_LABELS: Record<Category, string> = {
  warmups: "Warmups",
  stretching: "Stretching",
  exercises: "Exercises",
  cardio: "Cardio",
  cooldown: "Cool Down",
};

const CATEGORY_COLORS: Record<Category, string> = {
  warmups: "text-amber-600 dark:text-amber-400",
  stretching: "text-emerald-600 dark:text-emerald-400",
  exercises: "text-blue-600 dark:text-blue-400",
  cardio: "text-rose-600 dark:text-rose-400",
  cooldown: "text-violet-600 dark:text-violet-400",
};

export default function WorkoutPage() {
  const [, setLocation] = useLocation();
  const { data: routines } = useRoutines();
  const createWorkout = useCreateWorkout();
  const [activeWorkoutId, setActiveWorkoutId] = useState<number | null>(() => {
    const saved = localStorage.getItem("activeWorkoutId");
    return saved ? parseInt(saved) : null;
  });

  const handleStartWorkout = async (routineId?: number) => {
    try {
      const workout = await createWorkout.mutateAsync({
        routineId,
        notes: routineId ? `Started from routine` : "Ad-hoc workout"
      });
      setActiveWorkoutId(workout.id);
      localStorage.setItem("activeWorkoutId", String(workout.id));
    } catch (error) {
      console.error(error);
    }
  };

  const clearWorkout = () => {
    setActiveWorkoutId(null);
    localStorage.removeItem("activeWorkoutId");
  };

  if (activeWorkoutId) {
    return <ActiveWorkoutSession id={activeWorkoutId} onFinish={clearWorkout} />;
  }

  return (
    <Layout title="Start Workout">
      <div className="space-y-6">
        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none shadow-lg shadow-orange-500/20 overflow-hidden relative">
          <div className="absolute right-0 top-0 p-8 opacity-10">
            <Dumbbell className="w-32 h-32 transform rotate-12" />
          </div>
          <CardContent className="p-6 relative z-10">
            <h2 className="text-2xl font-display font-bold mb-2">Ready to train?</h2>
            <p className="text-white/80 mb-6">Start an empty session or pick a routine.</p>
            <Button 
              variant="secondary" 
              className="w-full font-semibold text-orange-600"
              onClick={() => handleStartWorkout()}
              disabled={createWorkout.isPending}
              data-testid="button-quick-start"
            >
              {createWorkout.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Quick Start (Empty)
            </Button>
          </CardContent>
        </Card>

        <div>
          <h3 className="text-lg font-bold mb-3 font-display">Your Routines</h3>
          <div className="grid gap-3">
            {routines?.map((routine: any) => (
              <Button 
                key={routine.id}
                variant="outline"
                className="h-auto py-4 px-4 justify-between group hover:border-orange-500/50 transition-all"
                onClick={() => handleStartWorkout(routine.id)}
                data-testid={`button-routine-${routine.id}`}
              >
                <div className="flex flex-col items-start">
                  <span className="font-semibold text-base">{routine.name}</span>
                  <span className="text-xs text-muted-foreground font-normal">{routine.exercises?.length || 0} exercises</span>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-orange-500 transition-colors" />
              </Button>
            ))}
            {routines?.length === 0 && (
              <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-xl">
                <p>No routines found.</p>
                <Button variant="ghost" onClick={() => setLocation("/routines")} className="text-orange-500 underline">Create one in Routines tab</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ActiveWorkoutSession({ id, onFinish }: { id: number, onFinish: () => void }) {
  const { data: workout, isLoading } = useWorkout(id);
  const updateStatus = useUpdateWorkoutStatus();
  const addExerciseMutation = useAddWorkoutExercise();
  const createExerciseMutation = useCreateExercise();
  const { data: allExercises } = useExercises();
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category>("exercises");
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newExerciseMuscle, setNewExerciseMuscle] = useState("");
  const [newExerciseEquipment, setNewExerciseEquipment] = useState("");
  const { toast } = useToast();
  const [duration, setDuration] = useState(0);

  const filteredExercises = useMemo(() => {
    if (!allExercises) return [];
    if (!exerciseSearch.trim()) return allExercises;
    return allExercises.filter(ex => 
      fuzzyMatch(ex.name, exerciseSearch) || 
      fuzzyMatch(ex.muscleGroup || "", exerciseSearch) ||
      fuzzyMatch(ex.equipment || "", exerciseSearch)
    );
  }, [allExercises, exerciseSearch]);

  const handleCreateAndAdd = async () => {
    if (!newExerciseName.trim()) return;
    try {
      const newEx = await createExerciseMutation.mutateAsync({
        name: newExerciseName,
        muscleGroup: newExerciseMuscle || null,
        equipment: newExerciseEquipment || null,
      });
      await addExerciseMutation.mutateAsync({
        sessionId: id,
        exerciseId: newEx.id,
        order: (workout?.exercises?.length || 0) + 1,
        category: selectedCategory,
      });
      setIsCreatingExercise(false);
      setNewExerciseName("");
      setNewExerciseMuscle("");
      setNewExerciseEquipment("");
      setIsAddExerciseOpen(false);
      toast({ title: "Added", description: `${newEx.name} added to workout.` });
    } catch {
      toast({ title: "Error", description: "Could not create exercise.", variant: "destructive" });
    }
  };

  const status = workout?.status || "idle";

  useEffect(() => {
    if (workout?.startTime && status === "active") {
      const interval = setInterval(() => {
        setDuration(Math.floor((new Date().getTime() - new Date(workout.startTime).getTime()) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [workout?.startTime, status]);

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStart = async () => {
    try {
      await updateStatus.mutateAsync({ id, status: "active" });
      toast({ title: "Workout Started!", description: "Let's go!" });
    } catch {
      toast({ title: "Error", description: "Failed to start workout.", variant: "destructive" });
    }
  };

  const handlePause = async () => {
    try {
      await updateStatus.mutateAsync({ id, status: "paused" });
      toast({ title: "Workout Paused", description: "Take a break." });
    } catch {
      toast({ title: "Error", description: "Failed to pause workout.", variant: "destructive" });
    }
  };

  const handleResume = async () => {
    try {
      await updateStatus.mutateAsync({ id, status: "active" });
      toast({ title: "Workout Resumed!", description: "Keep going!" });
    } catch {
      toast({ title: "Error", description: "Failed to resume workout.", variant: "destructive" });
    }
  };

  const handleFinish = async () => {
    try {
      await updateStatus.mutateAsync({ id, status: "completed", endTime: new Date().toISOString() });
      toast({ title: "Workout Complete!", description: "Great job on your session." });
      onFinish();
    } catch {
      toast({ title: "Error", description: "Failed to save workout.", variant: "destructive" });
    }
  };

  const handleAddExercise = async (exerciseId: number) => {
    try {
      await addExerciseMutation.mutateAsync({
        sessionId: id,
        exerciseId,
        order: (workout?.exercises?.length || 0) + 1,
        category: selectedCategory,
      });
      setIsAddExerciseOpen(false);
    } catch {
      toast({ title: "Error", description: "Could not add exercise", variant: "destructive" });
    }
  };

  if (isLoading || !workout) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-orange-500" /></div>;

  // Group exercises by category
  const exercisesByCategory = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = workout.exercises?.filter((e: any) => (e.category || "exercises") === cat) || [];
    return acc;
  }, {} as Record<Category, any[]>);

  return (
    <div className="min-h-full bg-background pb-24" style={{ minHeight: 'calc(var(--vh, 1vh) * 100)' }}>
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-card/80 backdrop-blur-md border-b border-border/40 px-4 py-3">
        <div className="flex justify-between items-center mb-2">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                <span className="text-white font-bold text-xs">LL</span>
              </div>
              <h1 className="font-bold font-display text-lg">{workout.routine?.name || "Workout Session"}</h1>
            </div>
            <div className="flex items-center text-xs text-muted-foreground font-mono mt-1">
              <Clock className="w-3 h-3 mr-1" />
              {formatDuration(duration)}
              <span className={cn("ml-2 px-2 py-0.5 rounded-full text-xs font-medium", {
                "bg-muted text-muted-foreground": status === "idle",
                "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400": status === "active",
                "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400": status === "paused",
                "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400": status === "completed",
              })}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {status === "idle" && (
            <Button onClick={handleStart} disabled={updateStatus.isPending} className="flex-1 bg-green-600 hover:bg-green-700" data-testid="button-start-workout">
              <Play className="w-4 h-4 mr-2" /> Start Workout
            </Button>
          )}
          {status === "active" && (
            <>
              <Button onClick={handlePause} disabled={updateStatus.isPending} variant="outline" className="flex-1" data-testid="button-pause-workout">
                <Pause className="w-4 h-4 mr-2" /> Pause
              </Button>
              <Button onClick={handleFinish} disabled={updateStatus.isPending} className="flex-1 bg-orange-500 hover:bg-orange-600" data-testid="button-finish-workout">
                <CheckCircle className="w-4 h-4 mr-2" /> Finish
              </Button>
            </>
          )}
          {status === "paused" && (
            <>
              <Button onClick={handleResume} disabled={updateStatus.isPending} className="flex-1 bg-green-600 hover:bg-green-700" data-testid="button-resume-workout">
                <Play className="w-4 h-4 mr-2" /> Resume
              </Button>
              <Button onClick={handleFinish} disabled={updateStatus.isPending} className="flex-1 bg-orange-500 hover:bg-orange-600" data-testid="button-finish-workout">
                <CheckCircle className="w-4 h-4 mr-2" /> Finish
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="p-4 space-y-6">
        {CATEGORIES.map((category) => {
          const exercises = exercisesByCategory[category];
          if (exercises.length === 0) return null;

          // Group by groupId for supersets/circuits
          const groups: { groupId: string | null; groupType: string | null; items: any[] }[] = [];
          exercises.forEach((ex: any) => {
            const lastGroup = groups[groups.length - 1];
            if (ex.groupId && lastGroup?.groupId === ex.groupId) {
              lastGroup.items.push(ex);
            } else {
              groups.push({ groupId: ex.groupId, groupType: ex.groupType, items: [ex] });
            }
          });

          return (
            <div key={category}>
              <h2 className={cn("text-sm font-bold uppercase tracking-wider mb-3", CATEGORY_COLORS[category])}>
                {CATEGORY_LABELS[category]}
              </h2>
              <div className="space-y-4">
                {groups.map((group, idx) => (
                  <div 
                    key={idx} 
                    className={cn("rounded-lg overflow-hidden", {
                      "group-superset p-2": group.groupType === "superset",
                      "group-circuit p-2": group.groupType === "circuit",
                    })}
                  >
                    {group.groupType && group.groupType !== "regular" && (
                      <div className="flex items-center gap-2 mb-2 px-2">
                        <Link className="w-3 h-3" />
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          {group.groupType === "superset" ? "Superset" : "Circuit"}
                        </span>
                      </div>
                    )}
                    <div className="space-y-3">
                      {group.items.map((exercise: any) => (
                        <WorkoutExerciseCard key={exercise.id} exercise={exercise} category={category} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        
        <Button 
          variant="outline" 
          className="w-full py-6 border-dashed border-2 hover:border-orange-500 hover:text-orange-500"
          onClick={() => setIsAddExerciseOpen(true)}
          data-testid="button-add-exercise"
        >
          <Plus className="mr-2 h-4 w-4" /> Add Exercise
        </Button>
      </main>

      <Dialog open={isAddExerciseOpen} onOpenChange={(open) => {
        setIsAddExerciseOpen(open);
        if (!open) {
          setExerciseSearch("");
          setIsCreatingExercise(false);
        }
      }}>
        <DialogContent className="h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-4 py-3 border-b">
            <DialogTitle>{isCreatingExercise ? "Create New Exercise" : "Select Exercise"}</DialogTitle>
          </DialogHeader>
          
          {isCreatingExercise ? (
            <div className="p-4 space-y-4">
              <Input
                placeholder="Exercise name *"
                value={newExerciseName}
                onChange={(e) => setNewExerciseName(e.target.value)}
                data-testid="input-new-exercise-name"
              />
              <Input
                placeholder="Muscle group (e.g., Chest, Back, Legs)"
                value={newExerciseMuscle}
                onChange={(e) => setNewExerciseMuscle(e.target.value)}
                data-testid="input-new-exercise-muscle"
              />
              <Input
                placeholder="Equipment (e.g., Barbell, Dumbbell)"
                value={newExerciseEquipment}
                onChange={(e) => setNewExerciseEquipment(e.target.value)}
                data-testid="input-new-exercise-equipment"
              />
              <Select value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as Category)}>
                <SelectTrigger className="w-full" data-testid="select-new-exercise-category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{CATEGORY_LABELS[cat]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DialogFooter className="gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsCreatingExercise(false)}>Back</Button>
                <Button 
                  onClick={handleCreateAndAdd}
                  disabled={!newExerciseName.trim() || createExerciseMutation.isPending}
                  className="bg-orange-500 hover:bg-orange-600"
                  data-testid="button-create-and-add"
                >
                  {createExerciseMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                  Create & Add
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="px-4 py-2 space-y-2 border-b">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search exercises..."
                    value={exerciseSearch}
                    onChange={(e) => setExerciseSearch(e.target.value)}
                    className="pl-9"
                    data-testid="input-search-workout-exercises"
                  />
                </div>
                <div className="flex gap-2">
                  <Select value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as Category)}>
                    <SelectTrigger className="flex-1" data-testid="select-category">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>{CATEGORY_LABELS[cat]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsCreatingExercise(true)}
                    className="shrink-0"
                    data-testid="button-create-new-exercise"
                  >
                    <PlusCircle className="w-4 h-4 mr-2" /> New
                  </Button>
                </div>
              </div>
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-2">
                  {filteredExercises.length === 0 && exerciseSearch && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p className="mb-2">No exercises found for "{exerciseSearch}"</p>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setNewExerciseName(exerciseSearch);
                          setIsCreatingExercise(true);
                        }}
                        data-testid="button-create-from-search"
                      >
                        <PlusCircle className="w-4 h-4 mr-2" /> Create "{exerciseSearch}"
                      </Button>
                    </div>
                  )}
                  {filteredExercises.map((ex) => (
                    <Button 
                      key={ex.id} 
                      variant="ghost" 
                      className="w-full justify-start h-auto py-3 px-2"
                      onClick={() => handleAddExercise(ex.id)}
                      data-testid={`button-select-exercise-${ex.id}`}
                    >
                       <div className="w-10 h-10 rounded bg-secondary mr-3 flex items-center justify-center overflow-hidden shrink-0">
                          {ex.thumbnailUrl ? (
                             <img src={ex.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                             <span className="font-bold opacity-30">{ex.name[0]}</span>
                          )}
                       </div>
                       <div className="text-left">
                         <div className="font-semibold">{ex.name}</div>
                         <div className="text-xs text-muted-foreground">{ex.muscleGroup} {ex.equipment && `• ${ex.equipment}`}</div>
                       </div>
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Navigation />
    </div>
  );
}

function WorkoutExerciseCard({ exercise, category }: { exercise: any; category: Category }) {
  const addSet = useAddSet();
  const deleteExercise = useDeleteWorkoutExercise();

  const handleAddSet = () => {
    addSet.mutate({
      exerciseId: exercise.id,
      setNumber: (exercise.sets?.length || 0) + 1,
      weight: exercise.sets?.length > 0 ? exercise.sets[exercise.sets.length - 1].weight : 0,
      reps: exercise.sets?.length > 0 ? exercise.sets[exercise.sets.length - 1].reps : 0,
      rpe: 8
    });
  };

  const categoryBorderClass = `category-${category}`;

  return (
    <Card className={cn("overflow-hidden border-border/60 shadow-sm", categoryBorderClass)}>
      <div className="bg-secondary/30 dark:bg-secondary/20 px-4 py-3 flex justify-between items-center border-b border-border/40">
        <div className="flex items-center gap-3">
          {exercise.exercise.thumbnailUrl && (
            <div className="w-8 h-8 rounded overflow-hidden shrink-0">
              <img src={exercise.exercise.thumbnailUrl} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <h3 className="font-semibold font-display">{exercise.exercise.name}</h3>
            {exercise.exercise.videoUrl && (
              <a href={exercise.exercise.videoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-orange-500 hover:underline flex items-center gap-1">
                <Play className="w-3 h-3" /> Watch video
              </a>
            )}
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 text-muted-foreground hover:text-destructive"
          onClick={() => deleteExercise.mutate(exercise.id)}
          data-testid={`button-delete-exercise-${exercise.id}`}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
      <CardContent className="p-0">
        <div className="grid grid-cols-12 gap-1 px-4 py-2 text-xs font-medium text-muted-foreground text-center bg-muted/10">
          <div className="col-span-1">Set</div>
          <div className="col-span-3">kg</div>
          <div className="col-span-3">Reps</div>
          <div className="col-span-2">RPE</div>
          <div className="col-span-3"></div>
        </div>
        <div className="divide-y divide-border/30">
          {exercise.sets?.sort((a: any, b: any) => a.setNumber - b.setNumber).map((set: any, idx: number) => (
            <SetRow key={set.id} set={set} index={idx + 1} />
          ))}
        </div>
        <div className="p-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-orange-500 hover:text-orange-500 hover:bg-orange-500/5 text-xs font-semibold h-8"
            onClick={handleAddSet}
            disabled={addSet.isPending}
            data-testid={`button-add-set-${exercise.id}`}
          >
            <Plus className="w-3 h-3 mr-1" /> Add Set
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SetRow({ set, index }: { set: any, index: number }) {
  const updateSet = useUpdateSet();
  const deleteSet = useDeleteSet();
  const duplicateSet = useDuplicateSet();
  const [weight, setWeight] = useState(set.weight || 0);
  const [reps, setReps] = useState(set.reps || 0);
  const [rpe, setRpe] = useState(set.rpe || 0);

  const handleUpdate = () => {
    if (weight !== set.weight || reps !== set.reps || rpe !== set.rpe) {
      updateSet.mutate({ id: set.id, weight: Number(weight), reps: Number(reps), rpe: Number(rpe) });
    }
  };

  const handleDuplicate = () => {
    duplicateSet.mutate(set.id);
  };

  return (
    <div className="grid grid-cols-12 gap-1 px-4 py-2 items-center text-sm relative group">
      <div className="col-span-1 text-center font-mono text-muted-foreground bg-secondary/50 dark:bg-secondary/30 rounded w-6 h-6 flex items-center justify-center mx-auto text-xs">{index}</div>
      <div className="col-span-3">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={weight} 
          onChange={(e) => setWeight(e.target.value)} 
          onBlur={handleUpdate}
          data-testid={`input-weight-${set.id}`}
        />
      </div>
      <div className="col-span-3">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={reps} 
          onChange={(e) => setReps(e.target.value)} 
          onBlur={handleUpdate}
          data-testid={`input-reps-${set.id}`}
        />
      </div>
      <div className="col-span-2">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={rpe} 
          onChange={(e) => setRpe(e.target.value)} 
          onBlur={handleUpdate}
          data-testid={`input-rpe-${set.id}`}
        />
      </div>
      <div className="col-span-3 flex justify-center gap-1">
         <Button 
           variant="ghost" 
           size="icon" 
           className="h-6 w-6 text-muted-foreground/50 hover:text-orange-500" 
           onClick={handleDuplicate}
           disabled={duplicateSet.isPending}
           data-testid={`button-duplicate-set-${set.id}`}
         >
           <Copy className="w-3 h-3" />
         </Button>
         <Button 
           variant="ghost" 
           size="icon" 
           className="h-6 w-6 text-muted-foreground/50 hover:text-destructive" 
           onClick={() => deleteSet.mutate(set.id)}
           data-testid={`button-delete-set-${set.id}`}
         >
           <Trash2 className="w-3 h-3" />
         </Button>
      </div>
    </div>
  );
}
