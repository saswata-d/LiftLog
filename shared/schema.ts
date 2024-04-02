import { pgTable, text, serial, integer, boolean, timestamp, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// === TABLE DEFINITIONS ===

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group"),
  equipment: text("equipment"),
  thumbnailUrl: text("thumbnail_url"),
  thumbnailUrl2: text("thumbnail_url_2"),
  videoUrl: text("video_url"),
  notes: text("notes"),
  instructions: text("instructions"),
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
  routineId: integer("routine_id").notNull(),
  exerciseId: integer("exercise_id").notNull(),
  order: integer("order").notNull(),
  defaultSets: integer("default_sets"),
  defaultReps: text("default_reps"),
  defaultRestSeconds: integer("default_rest_seconds"),
  notes: text("notes"),
  groupType: text("group_type"), // "regular", "superset", "circuit"
  groupId: text("group_id"), // To group exercises together
  category: text("category").default("exercises").notNull(), // "warmups", "stretching", "exercises", "cardio", "cool down"
});

export const workoutSessions = pgTable("workout_sessions", {
  id: serial("id").primaryKey(),
  routineId: integer("routine_id"),
  status: text("status").default("idle").notNull(), // "idle", "active", "paused", "completed"
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  notes: text("notes"),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  exerciseId: integer("exercise_id").notNull(),
  order: integer("order").notNull(),
  notes: text("notes"),
  category: text("category").default("exercises").notNull(), // "warmups", "stretching", "exercises", "cardio", "cool down"
  groupType: text("group_type"), // "regular", "superset", "circuit"
  groupId: text("group_id"),
});

export const sets = pgTable("sets", {
  id: serial("id").primaryKey(),
  workoutExerciseId: integer("workout_exercise_id").notNull(),
  setNumber: integer("set_number").notNull(),
  weight: real("weight"),
  reps: integer("reps"),
  rpe: real("rpe"),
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

export type RoutineWithExercises = Routine & {
  exercises: (RoutineExercise & { exercise: Exercise })[];
};

export type WorkoutSession = typeof workoutSessions.$inferSelect;
export type InsertWorkoutSession = z.infer<typeof insertWorkoutSessionSchema>;

export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type InsertWorkoutExercise = z.infer<typeof insertWorkoutExerciseSchema>;

export type Set = typeof sets.$inferSelect;
export type InsertSet = z.infer<typeof insertSetSchema>;

export type WorkoutSessionWithDetails = WorkoutSession & {
  exercises: (WorkoutExercise & {
    exercise: Exercise;
    sets: Set[];
  })[];
  routine?: Routine | null;
};
