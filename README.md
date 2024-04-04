# LiftLog

A mobile-first strength training tracker. Browse an 873-exercise library, build
routines, and log sets, reps and weight during a workout with as few taps as
possible.

<p align="center">
  <img src="attached_assets/image_1768345621044.png" width="620" alt="LiftLog workout session">
</p>

## Design goal

Minimal friction while you are actually training: setup in under two minutes, and
the fewest possible taps to log a set between efforts. Everything else is secondary
to that.

The full product spec is in [docs/PRD.md](docs/PRD.md).

## Features

- **Exercise library** — 873 exercises with demo thumbnails, searchable by name, muscle group and equipment
- **Routine builder** — assemble reusable routines and start a session straight from one
- **Live workout logging** — sets, reps and weight, with set duplication, supersets and circuits
- **Session timer** and per-exercise progress
- **Data export** — JSON and CSV
- **Bulk import** — load exercise data from a URL or local dataset

## Tech stack

**Frontend** — React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui on Radix primitives, Wouter, TanStack Query
**Backend** — Express.js, TypeScript (ESM), REST under `/api/*`
**Database** — PostgreSQL via Drizzle ORM, Zod validation through drizzle-zod
**Auth** — Google OAuth (optional; currently disabled so the app runs open)

## Getting started

Requires Node.js 18+ and a PostgreSQL database.

```bash
npm install

export DATABASE_URL="postgresql://user:pass@host:5432/liftlog"
npm run db:push                       # create the schema
npx tsx scripts/import-exercises.ts   # load the exercise library

npm run dev                           # http://localhost:5000
```

### Optional — Google sign-in

```bash
export GOOGLE_CLIENT_ID="..."
export GOOGLE_CLIENT_SECRET="..."
export SESSION_SECRET="$(openssl rand -hex 32)"
```

### Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run check` | TypeScript type check |
| `npm run db:push` | Push the Drizzle schema |

## Project structure

```
client/src/
  components/      Reusable UI
  pages/           Route-based pages
  hooks/           use-exercises, use-routines, use-workouts
server/
  routes.ts        API routes
  storage.ts       Database access layer (IStorage)
  db.ts            Connection
  auth/            Google OAuth and session storage
shared/
  schema.ts        Drizzle schema
  routes.ts        Zod API contracts shared with the client
exercises/         Exercise dataset — JSON plus demo images
docs/PRD.md        Product requirements
```

Client and server share typed API contracts from `shared/routes.ts`, so a change to
an endpoint's shape fails type-checking on both sides.

## Exercise data

The exercise library (JSON metadata and demonstration images under `exercises/`)
comes from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), released
into the public domain under the Unlicense. Thanks to its maintainers.

Note that the bundled images make this repository large (~210 MB). A shallow clone
is faster if you only want the code:

```bash
git clone --depth 1 https://github.com/saswata-d/LiftLog.git
```

## License

MIT for the application code — see [LICENSE](LICENSE). The bundled exercise dataset
is public domain, as described above.
