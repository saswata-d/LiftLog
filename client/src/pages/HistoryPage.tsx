import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { Calendar, Clock, Trophy } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function HistoryPage() {
  const { data: workouts, isLoading } = useWorkouts();

  // Filter only finished workouts
  const finishedWorkouts = workouts?.filter((w: any) => w.endTime).sort((a: any, b: any) => 
    new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );

  return (
    <Layout title="History">
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          {finishedWorkouts?.map((workout: any) => (
            <Card key={workout.id} className="card-hover">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold font-display text-lg">{workout.routine?.name || "Ad-hoc Workout"}</h3>
                    <div className="flex items-center text-xs text-muted-foreground mt-1">
                      <Calendar className="w-3 h-3 mr-1" />
                      {format(new Date(workout.startTime), "MMM d, yyyy • h:mm a")}
                    </div>
                  </div>
                  {workout.endTime && (
                    <div className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-full flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {Math.round((new Date(workout.endTime).getTime() - new Date(workout.startTime).getTime()) / 60000)} min
                    </div>
                  )}
                </div>
                
                <div className="mt-4 space-y-1">
                   {workout.exercises?.map((ex: any) => (
                     <div key={ex.id} className="flex justify-between text-sm border-b border-border/40 last:border-0 py-1">
                       <span>{ex.exercise.name}</span>
                       <span className="font-mono text-muted-foreground text-xs">
                         {ex.sets?.length} sets • Best: {Math.max(...(ex.sets?.map((s:any) => s.weight) || [0]))}kg
                       </span>
                     </div>
                   ))}
                </div>
              </CardContent>
            </Card>
          ))}
          {finishedWorkouts?.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
               <Trophy className="w-12 h-12 mx-auto mb-4 opacity-20" />
               <p>No completed workouts yet.</p>
               <p className="text-xs mt-1">Go crush a workout!</p>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
