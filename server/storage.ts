import { db } from "./db";
import {
  exercises, routines, routineExercises, workoutSessions, workoutExercises, sets,
  type Exercise, type InsertExercise,
  type Routine, type InsertRoutine, type RoutineWithExercises,
  type WorkoutSession, type InsertWorkoutSession, type WorkoutSessionWithDetails,
  type WorkoutExercise, type InsertWorkoutExercise,
  type Set, type InsertSet,
  type InsertRoutineExercise
} from "@shared/schema";
import { eq, desc, asc } from "drizzle-orm";

export interface IStorage {
  // Exercises
  getExercises(): Promise<Exercise[]>;
  getExercise(id: number): Promise<Exercise | undefined>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: number, exercise: Partial<InsertExercise>): Promise<Exercise | undefined>;
  deleteExercise(id: number): Promise<void>;
  deleteAllExercises(): Promise<number>;
  importExercises(exerciseList: InsertExercise[]): Promise<{ imported: number; skipped: number; exercises: Exercise[] }>;

  // Routines
  getRoutines(): Promise<RoutineWithExercises[]>;
  getRoutine(id: number): Promise<RoutineWithExercises | undefined>;
  createRoutine(routine: InsertRoutine, exercises?: InsertRoutineExercise[]): Promise<RoutineWithExercises>;
  deleteRoutine(id: number): Promise<void>;

  // Workouts
  getWorkoutSessions(): Promise<WorkoutSessionWithDetails[]>;
  getWorkoutSession(id: number): Promise<WorkoutSessionWithDetails | undefined>;
  createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSessionWithDetails>;
  updateWorkoutStatus(id: number, status: string, endTime?: Date): Promise<WorkoutSession | undefined>;
  
  // Workout Details
  addWorkoutExercise(data: InsertWorkoutExercise): Promise<WorkoutExercise>;
  deleteWorkoutExercise(id: number): Promise<void>;
  addSet(data: InsertSet): Promise<Set>;
  duplicateSet(id: number): Promise<Set | undefined>;
  updateSet(id: number, data: Partial<InsertSet>): Promise<Set | undefined>;
  deleteSet(id: number): Promise<void>;

  // Data Dump
  getAllData(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // Exercises
  async getExercises(): Promise<Exercise[]> {
    return await db.select().from(exercises).orderBy(exercises.name);
  }

  async getExercise(id: number): Promise<Exercise | undefined> {
    const [exercise] = await db.select().from(exercises).where(eq(exercises.id, id));
    return exercise;
  }

  async createExercise(exercise: InsertExercise): Promise<Exercise> {
    const [newExercise] = await db.insert(exercises).values(exercise).returning();
    return newExercise;
  }

  async updateExercise(id: number, update: Partial<InsertExercise>): Promise<Exercise | undefined> {
    const [updated] = await db.update(exercises).set(update).where(eq(exercises.id, id)).returning();
    return updated;
  }

  async deleteExercise(id: number): Promise<void> {
    await db.update(exercises).set({ archived: true }).where(eq(exercises.id, id));
  }

  async deleteAllExercises(): Promise<number> {
    const allExercises = await db.select().from(exercises);
    await db.delete(exercises);
    return allExercises.length;
  }

  async importExercises(exerciseList: InsertExercise[]): Promise<{ imported: number; skipped: number; exercises: Exercise[] }> {
    const existingExercises = await this.getExercises();
    const existingNames = new Set(existingExercises.map(e => e.name.toLowerCase()));
    const seenInBatch = new Set<string>();
    
    const toImport: InsertExercise[] = [];
    let skipped = 0;
    
    for (const exercise of exerciseList) {
      const nameLower = exercise.name.toLowerCase();
      if (existingNames.has(nameLower) || seenInBatch.has(nameLower)) {
        skipped++;
      } else {
        seenInBatch.add(nameLower);
        toImport.push(exercise);
      }
    }
    
    const imported: Exercise[] = [];
    for (const exercise of toImport) {
      const created = await this.createExercise(exercise);
      imported.push(created);
    }
    
    return { imported: imported.length, skipped, exercises: imported };
  }

  // Routines
  async getRoutines(): Promise<RoutineWithExercises[]> {
    return await db.query.routines.findMany({
      orderBy: [desc(routines.createdAt)],
      with: {
        exercises: {
          orderBy: [asc(routineExercises.order)],
          with: {
            exercise: true
          }
        }
      }
    });
  }

  async getRoutine(id: number): Promise<RoutineWithExercises | undefined> {
    return await db.query.routines.findFirst({
      where: eq(routines.id, id),
      with: {
        exercises: {
          orderBy: [asc(routineExercises.order)],
          with: {
            exercise: true
          }
        }
      }
    });
  }

  async createRoutine(routine: InsertRoutine, routineItems?: InsertRoutineExercise[]): Promise<RoutineWithExercises> {
    const [newRoutine] = await db.insert(routines).values(routine).returning();

    if (routineItems && routineItems.length > 0) {
      const itemsWithId = routineItems.map(item => ({
        ...item,
        routineId: newRoutine.id
      }));
      await db.insert(routineExercises).values(itemsWithId);
    }

    return (await this.getRoutine(newRoutine.id))!;
  }

  async deleteRoutine(id: number): Promise<void> {
    await db.delete(routineExercises).where(eq(routineExercises.routineId, id));
    await db.delete(routines).where(eq(routines.id, id));
  }

  // Workouts
  async getWorkoutSessions(): Promise<WorkoutSessionWithDetails[]> {
    const sessions = await db.query.workoutSessions.findMany({
      orderBy: [desc(workoutSessions.startTime)],
      with: {
        routine: true,
        exercises: {
          orderBy: [asc(workoutExercises.order)],
          with: {
            exercise: true,
            sets: {
              orderBy: [asc(sets.setNumber)]
            }
          }
        }
      }
    });
    return sessions;
  }

  async getWorkoutSession(id: number): Promise<WorkoutSessionWithDetails | undefined> {
    return await db.query.workoutSessions.findFirst({
      where: eq(workoutSessions.id, id),
      with: {
        routine: true,
        exercises: {
          orderBy: [asc(workoutExercises.order)],
          with: {
            exercise: true,
            sets: {
              orderBy: [asc(sets.setNumber)]
            }
          }
        }
      }
    });
  }

  async createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSessionWithDetails> {
    const [newSession] = await db.insert(workoutSessions).values({ ...session, status: "idle" }).returning();
    
    if (newSession.routineId) {
      const routine = await this.getRoutine(newSession.routineId);
      if (routine && routine.exercises.length > 0) {
        for (const re of routine.exercises) {
            // Skip exercises that no longer exist (deleted from database)
            if (!re.exercise) {
              continue;
            }
            
            const [we] = await db.insert(workoutExercises).values({
                sessionId: newSession.id,
                exerciseId: re.exerciseId,
                order: re.order,
                notes: re.notes,
                groupType: re.groupType,
                groupId: re.groupId,
                category: re.category,
            }).returning();

            if (re.defaultSets && re.defaultSets > 0) {
                 for(let i=1; i<=re.defaultSets; i++) {
                     // Parse reps safely - non-numeric values like "AMRAP" become undefined
                     // Use Number.isFinite to handle NaN, Infinity, and preserve 0
                     let reps: number | undefined = undefined;
                     if (re.defaultReps) {
                       const parsed = parseInt(re.defaultReps, 10);
                       if (Number.isFinite(parsed)) {
                         reps = parsed;
                       }
                     }
                     
                     await db.insert(sets).values({
                         workoutExerciseId: we.id,
                         setNumber: i,
                         reps,
                     });
                 }
            }
        }
      }
    }

    return (await this.getWorkoutSession(newSession.id))!;
  }

  async updateWorkoutStatus(id: number, status: string, endTime?: Date): Promise<WorkoutSession | undefined> {
    const [updated] = await db.update(workoutSessions)
      .set({ status: status as any, endTime: endTime || undefined })
      .where(eq(workoutSessions.id, id))
      .returning();
    return updated;
  }

  async addWorkoutExercise(data: InsertWorkoutExercise): Promise<WorkoutExercise> {
    const [newExercise] = await db.insert(workoutExercises).values(data).returning();
    return newExercise;
  }

  async deleteWorkoutExercise(id: number): Promise<void> {
    await db.delete(sets).where(eq(sets.workoutExerciseId, id));
    await db.delete(workoutExercises).where(eq(workoutExercises.id, id));
  }

  async addSet(data: InsertSet): Promise<Set> {
    const [newSet] = await db.insert(sets).values(data).returning();
    return newSet;
  }

  async duplicateSet(id: number): Promise<Set | undefined> {
    const [existing] = await db.select().from(sets).where(eq(sets.id, id));
    if (!existing) return undefined;

    const allSets = await db.select().from(sets).where(eq(sets.workoutExerciseId, existing.workoutExerciseId));
    const nextNum = Math.max(...allSets.map(s => s.setNumber), 0) + 1;

    const [newSet] = await db.insert(sets).values({
        workoutExerciseId: existing.workoutExerciseId,
        setNumber: nextNum,
        weight: existing.weight,
        reps: existing.reps,
        rpe: existing.rpe,
        isWarmup: existing.isWarmup,
    }).returning();
    return newSet;
  }

  async updateSet(id: number, data: Partial<InsertSet>): Promise<Set | undefined> {
    const [updated] = await db.update(sets).set(data).where(eq(sets.id, id)).returning();
    return updated;
  }

  async deleteSet(id: number): Promise<void> {
    await db.delete(sets).where(eq(sets.id, id));
  }

  async getAllData(): Promise<any> {
    const allExercises = await db.select().from(exercises);
    const allRoutines = await db.select().from(routines);
    const allRoutineExercises = await db.select().from(routineExercises);
    const allSessions = await db.select().from(workoutSessions);
    const allWorkoutExercises = await db.select().from(workoutExercises);
    const allSets = await db.select().from(sets);

    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      exercises: allExercises,
      routines: allRoutines,
      routineItems: allRoutineExercises,
      workoutSessions: allSessions,
      workoutExercises: allWorkoutExercises,
      setLogs: allSets
    };
  }
}

export const storage = new DatabaseStorage();
