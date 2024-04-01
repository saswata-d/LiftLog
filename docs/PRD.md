PRD: Fitness Tracker Web App (Exercise Library, Routines, Logging, Export)
Document control

Owner: Saswata Dey

Status: Draft (v1)

Target release: MVP (Phase 1) + Iterations (Phase 2+)

Platforms: Web (mobile-first responsive)

1) Background and problem

People who strength-train want a simple way to:

maintain a personal exercise library (with thumbnails so it’s fast to recognize),

build and evolve workout routines,

log sets/reps/weight during a workout without friction,

keep data portable via export (and avoid vendor lock-in).

Existing apps often feel heavy (too many screens, upsells, locked data, complex setup), while spreadsheets are flexible but painful during live workouts.

2) Goals and success criteria
Goals (what we will build)

Exercise library: create/edit exercises with a thumbnail and key metadata.

Routine builder: create/modify routines; add exercises; reorder; store defaults.

Workout logging: run a routine (or ad-hoc), log sets, save sessions reliably.

Data ownership: persistent storage + export (JSON and CSV).

Success criteria (MVP)

A user can complete a full workout session in < 2 minutes of setup + minimal taps per set.

≥ 95% of sessions saved without user-reported data loss.

Export produces valid files that can be opened in Excel/Google Sheets (CSV) and re-imported later (JSON spec is stable).

3) Non-goals (initially)

Nutrition tracking / calorie counting

Social features, leaderboards, sharing

Complex periodization planning (mesocycles, deload logic)

Wearable integration (Apple Health, Garmin, etc.)

Automated coaching or AI recommendations (can come later)

4) Personas

Solo lifter (primary)

Wants fast logging, history, simple routines, owns data.

Planner (secondary)

Spends time designing routines, wants defaults and easy edits.

Data-driven user (secondary)

Wants export for custom analysis or migration.

5) Key user journeys
Journey A: Set up library

User opens Exercises

Adds an exercise (name + muscle group + equipment)

Adds a thumbnail (upload or URL)

Saves and sees it in the library list

Journey B: Build a routine

User opens Routines

Creates “Push Day”

Searches/selects exercises from library

Reorders exercises

Sets defaults (e.g., 4 sets, reps range 6–10, rest 120s)

Saves routine

Journey C: Log a workout

User opens Workout

Selects routine

App generates workout session with routine exercises

User logs sets (weight/reps, optional RPE, warmup toggle)

User saves session

User views summary and later finds it in History

Journey D: Export data

User opens Settings / Data

Clicks Export JSON and/or Export CSV

File downloads locally

6) Product requirements
6.1 Exercise Library

Functional requirements

Create exercise with:

Name (required)

Muscle group (optional enum)

Equipment (optional enum)

Notes (optional)

Thumbnail (optional)

Edit/delete exercise

Exercise list view:

Search by name

Filter by muscle group/equipment (Phase 2 if needed)

Display thumbnail + name + tags

Thumbnail handling

Accept JPG/PNG/WebP (max size, e.g., 2–5MB)

Store and reference via URL (local blob if offline-first, or cloud storage if backend)

Fallback placeholder image when none exists

Edge cases

Deleting an exercise used in routines/workouts:

Option A (preferred): soft delete + “archived” flag; retain historical logs.

Show “Archived” tag in history.

6.2 Routine Builder

Functional requirements

Create routine with:

Name (required)

Description (optional)

Add exercises to routine (from library)

Reorder exercises

Remove exercises from routine

Store per-routine defaults per exercise:

defaultSets (integer)

rep range (min/max)

default rest seconds

notes

Duplicate routine (Phase 2; very helpful)

Behavior

Editing routine should not retroactively change past logged workouts.

Routine exercises are templates; workout session is a snapshot created when workout starts.

6.3 Workout Logging

Functional requirements

Start workout:

Choose a routine OR start empty (“Free workout”)

During workout:

Add exercise from library

For each exercise:

Add set

Edit set (weight, reps, optional RPE)

Mark warmup set (optional boolean)

Delete set

Reorder exercises within the workout (optional MVP; Phase 2)

Notes at workout or exercise level

Save workout session

Workout summary:

total sets, total volume (optional), duration (optional)

Ergonomics (important for adoption)

“Copy previous set” button

Fast add set with default values prefilled

Large tap targets, minimal typing

Data integrity

Autosave draft locally during workout (even if final Save fails)

On Save, confirm persisted state (no silent failure)

6.4 History and Viewing

Functional requirements

List workout sessions by date (descending)

Search/filter (MVP: search by exercise name within workouts; Phase 2 if needed)

Session detail view:

exercises and sets

notes

Edit past session:

Allow corrections (weight/reps) and deletion of sets/exercises

Track “last modified” timestamp (optional)

6.5 Data persistence, export, and portability

Storage requirements

Persist all data reliably on the user’s device and/or in cloud (depending on architecture)

Must support future import (even if import isn’t MVP)

Export formats

JSON (canonical export)

Contains all tables/entities with stable schema and version field:

exportVersion, exportedAt, exercises, routines, routineItems, workoutSessions, workoutExercises, setLogs

Designed for re-import and migration

CSV (analysis export)

Flattened set-level rows:

date, routineName, exerciseName, setNumber, reps, weight, rpe, warmupFlag, notes

Ensure proper escaping and numeric formatting

Privacy

Export should not include any auth tokens or internal identifiers that matter outside the app (IDs are fine for import, but do not leak secrets).

7) Non-functional requirements
Performance

App should load quickly on mobile over average network

List pages should handle at least:

500 exercises

200 routines

2,000 sessions

50,000 set logs
without becoming unusable

Reliability

No data loss on refresh/crash during logging:

Draft autosave (local)

Export must complete for large datasets without freezing the UI (use streaming or background processing if needed)

Security and privacy

If auth exists: secure session management

If storing in cloud: row-level security per user

Thumbnails: validate file type and enforce size limits

Accessibility

Keyboard navigation for basic actions

Contrast and readable font sizes

Buttons labeled for screen readers (basic)

8) UX / UI requirements (high level)
Navigation (MVP)

Bottom nav (mobile) / side nav (desktop):

Exercises | Routines | Workout | History | Settings

Page specifics

Exercises

Add button

Grid/list with thumbnail

Routines

Routine list

Routine editor (add/search exercises, reorder, defaults)

Workout

Start flow + active workout view

“Save workout” primary action

History

List + detail

Settings

Export section

Optional: units (lb/kg) (Phase 2)

9) Data model (logical)

Core entities (IDs omitted here for brevity):

Exercise: name, muscleGroup, equipment, thumbnailUrl, notes, archived

Routine: name, description

RoutineItem: routineId, exerciseId, order, defaults (sets, reps, rest), notes

WorkoutSession: dateTime, routineId nullable, notes, duration optional

WorkoutExercise: sessionId, exerciseId, order, notes

SetLog: workoutExerciseId, setNumber, weight, reps, rpe optional, isWarmup

10) Metrics and instrumentation
Product metrics

Active users (if applicable)

Workouts logged per week

Average sets per workout

Routine creation rate

Export usage (JSON/CSV)

Quality metrics

Save success rate

Autosave recovery rate (draft restored after crash)

Error rates on upload/export

(Implementation detail: simple event logging; keep PII minimal.)

11) MVP scope vs phases
Phase 1 (MVP)

Exercise CRUD + thumbnails

Routine CRUD + add exercises + reorder + defaults

Workout start + log sets + save

History list + detail

Export JSON + CSV

Local draft autosave

Phase 2

Duplicate routine

Units toggle (lb/kg)

Rest timer

PR markers + simple charts (volume over time)

Import from JSON

Filters (muscle group, equipment)

Offline-first + optional cloud sync (if not already)

Phase 3

Cloud sync + auth (if desired)

Sharing templates (optional)

Advanced analytics

12) Risks and mitigations

Data loss during workout: mitigate with local autosave drafts + explicit save confirmations.

Schema changes break export/import: add exportVersion and migration strategy.

Thumbnail storage complexity: keep it simple (URL or storage bucket) and enforce size limits.

Overbuilding too early: lock MVP to library → routine → logging → export; defer analytics.

13) Open decisions (captured, not blocking PRD)

Storage approach:

local-only (IndexedDB) vs cloud (Supabase/Firebase) vs hybrid

Authentication:

anonymous local vs login-required vs optional sign-in

Measurement fields:

include time, tempo, distance, duration for cardio? (can be Phase 2 with “exercise type”)

14) Acceptance criteria (MVP checklist)

User can create an exercise with thumbnail and see it in list

User can create routine, add/reorder exercises, set defaults, and edit later

User can start workout from routine and log sets; saved session appears in History

App recovers an in-progress workout draft after refresh/crash

User can export JSON and CSV; files open successfully and contain expected rows/fields