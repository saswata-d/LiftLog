import { Exercise } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play } from "lucide-react";

interface ExerciseCardProps {
  exercise: Exercise;
}

export function ExerciseCard({ exercise }: ExerciseCardProps) {
  const hasTwoImages = exercise.thumbnailUrl && exercise.thumbnailUrl2;

  return (
    <Card className="overflow-hidden card-hover group bg-white dark:bg-card border-border/50" data-testid={`card-exercise-${exercise.id}`}>
      <div className="aspect-video relative bg-muted/30">
        {exercise.thumbnailUrl ? (
          <div className="w-full h-full relative">
            <img 
              src={exercise.thumbnailUrl} 
              alt={exercise.name} 
              className={`absolute inset-0 w-full h-full object-cover ${hasTwoImages ? 'animate-exercise-frame-1' : ''}`}
            />
            {hasTwoImages && (
              <img 
                src={exercise.thumbnailUrl2!} 
                alt={exercise.name} 
                className="absolute inset-0 w-full h-full object-cover animate-exercise-frame-2"
              />
            )}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30 bg-secondary dark:bg-secondary/50">
            <span className="text-4xl font-display font-bold opacity-20">{exercise.name[0]}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
        <div className="absolute bottom-2 left-3 right-3">
          <h3 className="text-white font-bold font-display text-lg leading-tight truncate">{exercise.name}</h3>
          <p className="text-white/80 text-xs">{exercise.muscleGroup}</p>
        </div>
        
        {exercise.videoUrl && (
          <a 
            href={exercise.videoUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="absolute top-2 left-2 bg-orange-500 text-white rounded-full p-1.5 opacity-90 hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
            data-testid={`button-video-${exercise.id}`}
          >
            <Play className="w-4 h-4" />
          </a>
        )}
        
      </div>
      <CardContent className="p-3">
        <div className="flex flex-wrap gap-1 mt-1">
           {exercise.equipment && (
             <Badge variant="outline" className="text-[10px] h-5 bg-secondary/50 dark:bg-secondary/30 border-transparent text-secondary-foreground">
               {exercise.equipment}
             </Badge>
           )}
        </div>
        {exercise.notes && (
          <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{exercise.notes}</p>
        )}
      </CardContent>
    </Card>
  );
}
