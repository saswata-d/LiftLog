import { z } from 'zod';
import { 
  insertExerciseSchema, 
  insertRoutineSchema, 
  insertRoutineExerciseSchema,
  insertWorkoutSessionSchema,
  insertWorkoutExerciseSchema,
  insertSetSchema,
  exercises,
  routines,
  workoutSessions
} from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  exercises: {
    list: {
      method: 'GET' as const,
      path: '/api/exercises',
      responses: {
        200: z.array(z.custom<typeof exercises.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exercises',
      input: insertExerciseSchema,
      responses: {
        201: z.custom<typeof exercises.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/exercises/:id',
      responses: {
        200: z.custom<typeof exercises.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/exercises/:id',
      input: insertExerciseSchema.partial(),
      responses: {
        200: z.custom<typeof exercises.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/exercises/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
  routines: {
    list: {
      method: 'GET' as const,
      path: '/api/routines',
      responses: {
        200: z.array(z.custom<any>()), // Returns RoutineWithExercises[]
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/routines',
      input: z.object({
        ...insertRoutineSchema.shape,
        exercises: z.array(insertRoutineExerciseSchema.omit({ routineId: true })).optional()
      }),
      responses: {
        201: z.custom<any>(), // Returns RoutineWithExercises
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/routines/:id',
      responses: {
        200: z.custom<any>(), // Returns RoutineWithExercises
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/routines/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
  workouts: {
    list: {
      method: 'GET' as const,
      path: '/api/workouts',
      responses: {
        200: z.array(z.custom<any>()), // Returns WorkoutSessionWithDetails[]
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/workouts',
      input: z.object({
        routineId: z.number().optional(),
        notes: z.string().optional()
      }),
      responses: {
        201: z.custom<any>(), // Returns WorkoutSessionWithDetails
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/workouts/:id',
      responses: {
        200: z.custom<any>(), // Returns WorkoutSessionWithDetails
        404: errorSchemas.notFound,
      },
    },
    finish: {
      method: 'PATCH' as const,
      path: '/api/workouts/:id/finish',
      input: z.object({
        endTime: z.string(), // ISO date string
        notes: z.string().optional()
      }),
      responses: {
        200: z.custom<typeof workoutSessions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    // Endpoints for manipulating workout state
    addExercise: {
      method: 'POST' as const,
      path: '/api/workouts/:id/exercises',
      input: insertWorkoutExerciseSchema.omit({ sessionId: true }),
      responses: {
        201: z.custom<any>(), // Returns WorkoutExercise with Exercise
      }
    },
    addSet: {
      method: 'POST' as const,
      path: '/api/workouts/exercises/:exerciseId/sets',
      input: insertSetSchema.omit({ workoutExerciseId: true }),
      responses: {
        201: z.custom<any>(), // Returns Set
      }
    },
    updateSet: {
      method: 'PUT' as const,
      path: '/api/sets/:id',
      input: insertSetSchema.partial(),
      responses: {
        200: z.custom<any>(), // Returns Set
      }
    },
    deleteSet: {
      method: 'DELETE' as const,
      path: '/api/sets/:id',
      responses: {
        204: z.void(),
      }
    },
    deleteExercise: {
        method: 'DELETE' as const,
        path: '/api/workouts/exercises/:id',
        responses: {
            204: z.void()
        }
    }
  },
  export: {
    json: {
      method: 'GET' as const,
      path: '/api/export/json',
      responses: {
        200: z.any(),
      }
    },
    csv: {
      method: 'GET' as const,
      path: '/api/export/csv',
      responses: {
        200: z.string(),
      }
    }
  }
};

// ============================================
// REQUIRED: buildUrl helper
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
