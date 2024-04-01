import { pgTable, text, serial, integer, boolean, timestamp, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group"), // e.g., "Chest", "Back", "Legs"
  equipment: text("equipment"), // e.g., "Barbell", "Dumbbell", "Machine"
  thumbnailUrl: text("thumbnail_url"),
  notes: text("notes"),
  archived: boolean("archived").default(false).notNull(),
});

export const routines = pgTable("routines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const routineExercises = pgTable("routine_exercises", {
  id: serial("id").primaryKey(),
  routineId: integer("routine_id").notNull(), // Foreign key to routines
  exerciseId: integer("exercise_id").notNull(), // Foreign key to exercises
  order: integer("order").notNull(),
  defaultSets: integer("default_sets"),
  defaultReps: text("default_reps"), // Text to allow ranges like "8-12"
  defaultRestSeconds: integer("default_rest_seconds"),
  notes: text("notes"),
});

export const workoutSessions = pgTable("workout_sessions", {
  id: serial("id").primaryKey(),
  routineId: integer("routine_id"), // Nullable (can be ad-hoc workout)
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  notes: text("notes"),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(), // Foreign key to workoutSessions
  exerciseId: integer("exercise_id").notNull(), // Foreign key to exercises
  order: integer("order").notNull(),
  notes: text("notes"),
});

export const sets = pgTable("sets", {
  id: serial("id").primaryKey(),
  workoutExerciseId: integer("workout_exercise_id").notNull(), // Foreign key to workoutExercises
  setNumber: integer("set_number").notNull(),
  weight: real("weight"),
  reps: integer("reps"),
  rpe: real("rpe"), // Rate of Perceived Exertion (1-10)
  isWarmup: boolean("is_warmup").default(false).notNull(),
});

// === RELATIONS ===

export const exercisesRelations = relations(exercises, ({ many }) => ({
  routineExercises: many(routineExercises),
  workoutExercises: many(workoutExercises),
}));

export const routinesRelations = relations(routines, ({ many }) => ({
  exercises: many(routineExercises),
  sessions: many(workoutSessions),
}));

export const routineExercisesRelations = relations(routineExercises, ({ one }) => ({
  routine: one(routines, {
    fields: [routineExercises.routineId],
    references: [routines.id],
  }),
  exercise: one(exercises, {
    fields: [routineExercises.exerciseId],
    references: [exercises.id],
  }),
}));

export const workoutSessionsRelations = relations(workoutSessions, ({ one, many }) => ({
  routine: one(routines, {
    fields: [workoutSessions.routineId],
    references: [routines.id],
  }),
  exercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(workoutExercises, ({ one, many }) => ({
  session: one(workoutSessions, {
    fields: [workoutExercises.sessionId],
    references: [workoutSessions.id],
  }),
  exercise: one(exercises, {
    fields: [workoutExercises.exerciseId],
    references: [exercises.id],
  }),
  sets: many(sets),
}));

export const setsRelations = relations(sets, ({ one }) => ({
  workoutExercise: one(workoutExercises, {
    fields: [sets.workoutExerciseId],
    references: [workoutExercises.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export const insertRoutineSchema = createInsertSchema(routines).omit({ id: true, createdAt: true });
export const insertRoutineExerciseSchema = createInsertSchema(routineExercises).omit({ id: true });
export const insertWorkoutSessionSchema = createInsertSchema(workoutSessions).omit({ id: true, startTime: true, endTime: true });
export const insertWorkoutExerciseSchema = createInsertSchema(workoutExercises).omit({ id: true });
export const insertSetSchema = createInsertSchema(sets).omit({ id: true });

// === TYPES ===

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = z.infer<typeof insertExerciseSchema>;

export type Routine = typeof routines.$inferSelect;
export type InsertRoutine = z.infer<typeof insertRoutineSchema>;

export type RoutineExercise = typeof routineExercises.$inferSelect;
export type InsertRoutineExercise = z.infer<typeof insertRoutineExerciseSchema>;

// A routine with its exercises loaded
export type RoutineWithExercises = Routine & {
  exercises: (RoutineExercise & { exercise: Exercise })[];
};

export type WorkoutSession = typeof workoutSessions.$inferSelect;
export type InsertWorkoutSession = z.infer<typeof insertWorkoutSessionSchema>;

export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type InsertWorkoutExercise = z.infer<typeof insertWorkoutExerciseSchema>;

export type Set = typeof sets.$inferSelect;
export type InsertSet = z.infer<typeof insertSetSchema>;

// A full workout session with exercises and sets
export type WorkoutSessionWithDetails = WorkoutSession & {
  exercises: (WorkoutExercise & {
    exercise: Exercise;
    sets: Set[];
  })[];
  routine?: Routine | null;
};
