import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import { insertRoutineExerciseSchema } from "@shared/schema";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup auth first
  await setupAuth(app);
  registerAuthRoutes(app);

  // Exercises
  app.get(api.exercises.list.path, async (req, res) => {
    const exercises = await storage.getExercises();
    res.json(exercises);
  });

  app.post(api.exercises.create.path, async (req, res) => {
    try {
      const input = api.exercises.create.input.parse(req.body);
      const exercise = await storage.createExercise(input);
      res.status(201).json(exercise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.get(api.exercises.get.path, async (req, res) => {
    const exercise = await storage.getExercise(Number(req.params.id));
    if (!exercise) return res.status(404).json({ message: "Exercise not found" });
    res.json(exercise);
  });

  app.put(api.exercises.update.path, async (req, res) => {
    try {
        const input = api.exercises.update.input.parse(req.body);
        const exercise = await storage.updateExercise(Number(req.params.id), input);
        if (!exercise) return res.status(404).json({ message: "Exercise not found" });
        res.json(exercise);
    } catch (err) {
        res.status(400).json({ message: "Invalid input" });
    }
  });

  app.delete(api.exercises.delete.path, async (req, res) => {
    await storage.deleteExercise(Number(req.params.id));
    res.status(204).send();
  });

  app.delete("/api/exercises/all", async (req, res) => {
    try {
      const count = await storage.deleteAllExercises();
      res.json({ deleted: count });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete exercises" });
    }
  });

  app.post("/api/exercises/import", async (req, res) => {
    try {
      const { exercises: exerciseList } = req.body;
      if (!Array.isArray(exerciseList)) {
        return res.status(400).json({ message: "Invalid format. Expected { exercises: [...] }" });
      }
      const validExercises = exerciseList.map((e: any) => ({
        name: String(e.name || ""),
        muscleGroup: e.muscleGroup || null,
        equipment: e.equipment || null,
        thumbnailUrl: e.thumbnailUrl || null,
        videoUrl: e.videoUrl || null,
        notes: e.notes || null,
        archived: false
      })).filter((e: any) => e.name.trim() !== "");
      
      const result = await storage.importExercises(validExercises);
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ message: "Import failed" });
    }
  });

  // Routines
  app.get(api.routines.list.path, async (req, res) => {
    const routines = await storage.getRoutines();
    res.json(routines);
  });

  app.post(api.routines.create.path, async (req, res) => {
    try {
      const input = api.routines.create.input.parse(req.body);
      // Separate exercises from routine data
      const { exercises, ...routineData } = input;
      const routine = await storage.createRoutine(routineData, exercises as any);
      res.status(201).json(routine);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.get(api.routines.get.path, async (req, res) => {
    const routine = await storage.getRoutine(Number(req.params.id));
    if (!routine) return res.status(404).json({ message: "Routine not found" });
    res.json(routine);
  });

  app.delete(api.routines.delete.path, async (req, res) => {
    await storage.deleteRoutine(Number(req.params.id));
    res.status(204).send();
  });

  // Workouts
  app.get(api.workouts.list.path, async (req, res) => {
    const sessions = await storage.getWorkoutSessions();
    res.json(sessions);
  });

  app.post(api.workouts.create.path, async (req, res) => {
    try {
      const input = api.workouts.create.input.parse(req.body);
      const session = await storage.createWorkoutSession(input);
      res.status(201).json(session);
    } catch (err) {
       res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get(api.workouts.get.path, async (req, res) => {
    const session = await storage.getWorkoutSession(Number(req.params.id));
    if (!session) return res.status(404).json({ message: "Workout not found" });
    res.json(session);
  });

  app.patch(api.workouts.updateStatus.path, async (req, res) => {
    try {
        const input = api.workouts.updateStatus.input.parse(req.body);
        const session = await storage.updateWorkoutStatus(Number(req.params.id), input.status, input.endTime ? new Date(input.endTime) : undefined);
        if (!session) return res.status(404).json({ message: "Workout not found" });
        res.json(session);
    } catch (err) {
        res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.workouts.duplicateSet.path, async (req, res) => {
    const set = await storage.duplicateSet(Number(req.params.id));
    if (!set) return res.status(404).json({ message: "Set not found" });
    res.status(201).json(set);
  });

  app.post(api.workouts.addExercise.path, async (req, res) => {
    try {
        const input = api.workouts.addExercise.input.parse(req.body);
        const exercise = await storage.addWorkoutExercise({ ...input, sessionId: Number(req.params.id) });
        res.status(201).json(exercise);
    } catch (err) {
        res.status(400).json({ message: "Invalid input" });
    }
  });

  app.delete(api.workouts.deleteExercise.path, async (req, res) => {
      await storage.deleteWorkoutExercise(Number(req.params.id));
      res.status(204).send();
  });

  app.post(api.workouts.addSet.path, async (req, res) => {
    try {
        const input = api.workouts.addSet.input.parse(req.body);
        const set = await storage.addSet({ ...input, workoutExerciseId: Number(req.params.exerciseId) });
        res.status(201).json(set);
    } catch (err) {
        res.status(400).json({ message: "Invalid input" });
    }
  });

  app.put(api.workouts.updateSet.path, async (req, res) => {
    try {
        const input = api.workouts.updateSet.input.parse(req.body);
        const set = await storage.updateSet(Number(req.params.id), input);
        if (!set) return res.status(404).json({ message: "Set not found" });
        res.json(set);
    } catch (err) {
        res.status(400).json({ message: "Invalid input" });
    }
  });

  app.delete(api.workouts.deleteSet.path, async (req, res) => {
      await storage.deleteSet(Number(req.params.id));
      res.status(204).send();
  });

  // Export
  app.get(api.export.json.path, async (req, res) => {
    const data = await storage.getAllData();
    res.header("Content-Type", "application/json");
    res.attachment(`fitness-tracker-export-${new Date().toISOString()}.json`);
    res.send(JSON.stringify(data, null, 2));
  });

  app.get(api.export.csv.path, async (req, res) => {
    const data = await storage.getAllData();
    // Flatten sets for CSV: date, routineName, exerciseName, setNumber, reps, weight, rpe, notes
    const rows = [];
    rows.push(["Date", "Routine", "Exercise", "Set", "Reps", "Weight", "RPE", "IsWarmup", "Notes"]);
    
    // Process all sessions
    for (const session of data.workoutSessions) {
        // Find session details
        const sessionExercises = data.workoutExercises.filter((we: any) => we.sessionId === session.id);
        const routineName = session.routineId ? data.routines.find((r: any) => r.id === session.routineId)?.name || "Unknown" : "Free Workout";
        
        for (const we of sessionExercises) {
            const exerciseName = data.exercises.find((e: any) => e.id === we.exerciseId)?.name || "Unknown";
            const exerciseSets = data.setLogs.filter((s: any) => s.workoutExerciseId === we.id).sort((a: any, b: any) => a.setNumber - b.setNumber);
            
            for (const s of exerciseSets) {
                rows.push([
                    new Date(session.startTime).toISOString().split('T')[0],
                    routineName,
                    exerciseName,
                    s.setNumber,
                    s.reps,
                    s.weight,
                    s.rpe || "",
                    s.isWarmup ? "Yes" : "No",
                    we.notes || ""
                ].map(val => `"${val}"`).join(","));
            }
        }
    }
    
    res.header("Content-Type", "text/csv");
    res.attachment(`fitness-tracker-export-${new Date().toISOString()}.csv`);
    res.send(rows.join("\\n"));
  });

  return httpServer;
}

// Seed function
async function seedDatabase() {
    const existingExercises = await storage.getExercises();
    if (existingExercises.length === 0) {
        const bench = await storage.createExercise({ name: "Bench Press", muscleGroup: "Chest", equipment: "Barbell", notes: "Flat bench press" });
        const squat = await storage.createExercise({ name: "Squat", muscleGroup: "Legs", equipment: "Barbell", notes: "Low bar squat" });
        const deadlift = await storage.createExercise({ name: "Deadlift", muscleGroup: "Back", equipment: "Barbell" });
        const pushup = await storage.createExercise({ name: "Push Up", muscleGroup: "Chest", equipment: "Bodyweight" });
        const pullup = await storage.createExercise({ name: "Pull Up", muscleGroup: "Back", equipment: "Bodyweight" });

        // Create a routine
        await storage.createRoutine(
            { name: "Full Body A", description: "Basic compound lifts" },
            [
                { order: 1, exerciseId: squat.id, defaultSets: 3, defaultReps: "5", defaultRestSeconds: 180 },
                { order: 2, exerciseId: bench.id, defaultSets: 3, defaultReps: "5", defaultRestSeconds: 120 },
                { order: 3, exerciseId: pullup.id, defaultSets: 3, defaultReps: "AMRAP", defaultRestSeconds: 90 },
            ]
        );
    }
}

// Run seed
seedDatabase().catch(console.error);
