# FitLedger - Fitness Tracker Web App

## Overview

FitLedger is a mobile-first fitness tracking web application designed for strength training. The app provides an exercise library with thumbnails, workout routine building, real-time workout logging with sets/reps/weight tracking, and data export capabilities (JSON/CSV). The goal is minimal friction during workouts - users should complete setup in under 2 minutes with minimal taps per set.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with custom theme variables (orange accent color scheme)
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Design**: RESTful endpoints under `/api/*` prefix
- **Shared Code**: Common types and schemas in `/shared` directory used by both client and server

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (connection via `DATABASE_URL` environment variable)
- **Schema Location**: `/shared/schema.ts` - defines exercises, routines, workout sessions, sets
- **Validation**: Zod schemas with drizzle-zod integration for type-safe API contracts

### Project Structure
```
client/           # React frontend application
  src/
    components/   # Reusable UI components
    pages/        # Route-based page components
    hooks/        # Custom React hooks for data fetching
    lib/          # Utility functions
server/           # Express backend
  routes.ts       # API route definitions
  storage.ts      # Database access layer
  db.ts           # Database connection
shared/           # Shared between client and server
  schema.ts       # Drizzle database schema
  routes.ts       # API contract definitions with Zod
```

### Key Design Patterns
- **API Contracts**: Shared route definitions in `/shared/routes.ts` ensure type safety between frontend and backend
- **Storage Interface**: `IStorage` interface in `server/storage.ts` abstracts database operations
- **Custom Hooks**: Data fetching encapsulated in hooks like `use-exercises.ts`, `use-routines.ts`, `use-workouts.ts`

## External Dependencies

### Database
- PostgreSQL database (required)
- Connection string via `DATABASE_URL` environment variable
- Schema migrations managed via Drizzle Kit (`npm run db:push`)

### Key NPM Packages
- **UI**: Radix UI primitives, shadcn/ui components, Lucide icons
- **Forms**: React Hook Form with Zod resolver
- **Dates**: date-fns for formatting
- **Database**: drizzle-orm, pg (PostgreSQL client)

### Development Tools
- Vite dev server with HMR
- TypeScript for type checking
- Development-only error overlay plugin