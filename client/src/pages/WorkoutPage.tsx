import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useRoutines } from "@/hooks/use-routines";
import { useCreateWorkout, useWorkout, useFinishWorkout, useAddSet, useUpdateSet, useDeleteSet, useAddWorkoutExercise, useDeleteWorkoutExercise } from "@/hooks/use-workouts";
import { useExercises } from "@/hooks/use-exercises";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Plus, Check, Clock, Trash2, Dumbbell, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function WorkoutPage() {
  const [location, setLocation] = useLocation();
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
        <Card className="bg-primary text-primary-foreground border-none shadow-lg shadow-primary/20 overflow-hidden relative">
          <div className="absolute right-0 top-0 p-8 opacity-10">
            <Dumbbell className="w-32 h-32 transform rotate-12" />
          </div>
          <CardContent className="p-6 relative z-10">
            <h2 className="text-2xl font-display font-bold mb-2">Ready to train?</h2>
            <p className="text-primary-foreground/80 mb-6">Start an empty session or pick a routine.</p>
            <Button 
              variant="secondary" 
              className="w-full font-semibold text-primary"
              onClick={() => handleStartWorkout()}
              disabled={createWorkout.isPending}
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
                className="h-auto py-4 px-4 justify-between group hover:border-primary/50 transition-all"
                onClick={() => handleStartWorkout(routine.id)}
              >
                <div className="flex flex-col items-start">
                  <span className="font-semibold text-base">{routine.name}</span>
                  <span className="text-xs text-muted-foreground font-normal">{routine.exercises?.length || 0} exercises</span>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Button>
            ))}
            {routines?.length === 0 && (
              <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-xl">
                <p>No routines found.</p>
                <Button variant="link" onClick={() => setLocation("/routines")}>Create one in Routines tab</Button>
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
  const finishWorkout = useFinishWorkout();
  const addExerciseMutation = useAddWorkoutExercise();
  const { data: allExercises } = useExercises();
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const { toast } = useToast();
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (workout?.startTime) {
      const interval = setInterval(() => {
        setDuration(Math.floor((new Date().getTime() - new Date(workout.startTime).getTime()) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [workout?.startTime]);

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleFinish = async () => {
    try {
      await finishWorkout.mutateAsync({ id });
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
        order: (workout?.exercises?.length || 0) + 1
      });
      setIsAddExerciseOpen(false);
    } catch {
      toast({ title: "Error", description: "Could not add exercise", variant: "destructive" });
    }
  };

  if (isLoading || !workout) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border/40 px-4 py-3 flex justify-between items-center">
        <div>
          <h1 className="font-bold font-display text-lg">{workout.routine?.name || "Workout Session"}</h1>
          <div className="flex items-center text-xs text-muted-foreground font-mono">
             <Clock className="w-3 h-3 mr-1" />
             {formatDuration(duration)}
          </div>
        </div>
        <Button onClick={handleFinish} disabled={finishWorkout.isPending} size="sm">
          {finishWorkout.isPending ? "Saving..." : "Finish"}
        </Button>
      </header>

      <main className="p-4 space-y-6">
        {workout.exercises?.map((exercise: any) => (
          <WorkoutExerciseCard key={exercise.id} exercise={exercise} />
        ))}
        
        <Button 
          variant="outline" 
          className="w-full py-6 border-dashed border-2 hover:border-primary hover:text-primary"
          onClick={() => setIsAddExerciseOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" /> Add Exercise
        </Button>
      </main>

      <Dialog open={isAddExerciseOpen} onOpenChange={setIsAddExerciseOpen}>
        <DialogContent className="h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-4 py-3 border-b">
            <DialogTitle>Select Exercise</DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-2">
              {allExercises?.map((ex) => (
                <Button 
                  key={ex.id} 
                  variant="ghost" 
                  className="w-full justify-start h-auto py-3 px-2"
                  onClick={() => handleAddExercise(ex.id)}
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
                     <div className="text-xs text-muted-foreground">{ex.muscleGroup}</div>
                   </div>
                </Button>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WorkoutExerciseCard({ exercise }: { exercise: any }) {
  const addSet = useAddSet();
  const deleteSet = useDeleteSet();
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

  return (
    <Card className="overflow-hidden border-border/60 shadow-sm">
      <div className="bg-secondary/30 px-4 py-3 flex justify-between items-center border-b border-border/40">
        <h3 className="font-semibold font-display">{exercise.exercise.name}</h3>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 text-muted-foreground hover:text-destructive"
          onClick={() => deleteExercise.mutate(exercise.id)}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
      <CardContent className="p-0">
        <div className="grid grid-cols-10 gap-2 px-4 py-2 text-xs font-medium text-muted-foreground text-center bg-muted/10">
          <div className="col-span-1">Set</div>
          <div className="col-span-3">kg</div>
          <div className="col-span-3">Reps</div>
          <div className="col-span-2">RPE</div>
          <div className="col-span-1"></div>
        </div>
        <div className="divide-y divide-border/30">
          {exercise.sets?.sort((a: any, b: any) => a.setNumber - b.setNumber).map((set: any, idx: number) => (
            <SetRow key={set.id} set={set} index={idx + 1} onDelete={() => deleteSet.mutate(set.id)} />
          ))}
        </div>
        <div className="p-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-primary hover:text-primary hover:bg-primary/5 text-xs font-semibold h-8"
            onClick={handleAddSet}
            disabled={addSet.isPending}
          >
            <Plus className="w-3 h-3 mr-1" /> Add Set
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SetRow({ set, index, onDelete }: { set: any, index: number, onDelete: () => void }) {
  const updateSet = useUpdateSet();
  const [weight, setWeight] = useState(set.weight || 0);
  const [reps, setReps] = useState(set.reps || 0);
  const [rpe, setRpe] = useState(set.rpe || 0);

  // Debounce updates could be better, but onBlur works for now
  const handleUpdate = () => {
    if (weight !== set.weight || reps !== set.reps || rpe !== set.rpe) {
      updateSet.mutate({ id: set.id, weight: Number(weight), reps: Number(reps), rpe: Number(rpe) });
    }
  };

  return (
    <div className="grid grid-cols-10 gap-2 px-4 py-2 items-center text-sm relative group">
      <div className="col-span-1 text-center font-mono text-muted-foreground bg-secondary/50 rounded w-6 h-6 flex items-center justify-center mx-auto text-xs">{index}</div>
      <div className="col-span-3">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={weight} 
          onChange={(e) => setWeight(e.target.value)} 
          onBlur={handleUpdate}
        />
      </div>
      <div className="col-span-3">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={reps} 
          onChange={(e) => setReps(e.target.value)} 
          onBlur={handleUpdate}
        />
      </div>
      <div className="col-span-2">
        <Input 
          type="number" 
          className="h-8 text-center px-1 font-mono" 
          value={rpe} 
          onChange={(e) => setRpe(e.target.value)} 
          onBlur={handleUpdate}
        />
      </div>
      <div className="col-span-1 flex justify-center">
         <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground/50 hover:text-destructive" onClick={onDelete}>
           <Trash2 className="w-3 h-3" />
         </Button>
      </div>
    </div>
  );
}
