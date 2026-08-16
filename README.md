# 🩺 PulseTrack — Health & Habit Tracking Service


## 🏗 Architecture & Tech Stack

- **Backend**: Node.js, Express 5, TypeScript, Zod (runtime validation), Prisma ORM (v7)
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Database**: MySQL 8+ (running locally or containerized via Docker)
- **Testing**: Node.js Native Test Runner with TypeScript assertion suite

---

## 🗄 Database Choice & Justification: MySQL vs. MongoDB

**Decision: MySQL was chosen.**

### Justification:
1. **Relational Integrity & 1:N Data Model**:
   Habits and their daily progress logs have a clean 1-to-many relationship (`Habit` 1 ➔ N `HabitLog`). Relational foreign keys with `ON DELETE CASCADE` guarantee that deleting a habit automatically cleans up all associated historical logs with zero orphan records.
2. **Database-Level Idempotency**:
   We enforce a composite unique constraint `@@unique([habitId, date])` at the database engine level. This guarantees that concurrent requests or network retries can never produce duplicate log entries for the same habit on the same day.
3. **Optimized Time-Series Indexing**:
   With composite indexing on `(habitId, date)` and indexing on `userId`, single-day lookups, 7-day trend aggregations, and streak scans execute with $O(1)$ to $O(k)$ index seeks.
4. **Why not MongoDB?**:
   - Storing logs as an embedded array within a Habit document leads to unbounded document growth over months/years and frequent subdocument array mutation lock contention.
   - Storing logs in a separate collection requires manual application-level referential integrity and multi-document transactions without native cascading deletes.

---

## 🧠 Assumptions & Edge Cases

### Edge Cases Handled:
1. **Timezone Drift & Date Normalization**:
   - Dates are strictly parsed and stored as ISO date strings (`YYYY-MM-DD`) rather than UTC timestamps. This avoids the classic timezone pitfall where a habit completed at 11:30 PM local time shifts into the next day when converted to UTC.
2. **Streak Continuity Logic**:
   - **Today completed**: Streak continues up to and including today.
   - **Today not yet completed**: If yesterday was completed, the streak remains intact (so a user waking up in the morning doesn't see their active streak falsely drop to 0 before having a chance to log).
   - **Gap detection**: If neither today nor yesterday was completed, active streak breaks to 0.
   - **Longest historical streak**: Tracks the all-time maximum continuous streak independently of the current streak.
3. **Quantitative vs. Boolean Habits**:
   - Supports binary checkoffs (e.g. Meditation done) and quantitative thresholds (e.g. 2,500 ml water target with incremental progress logging).
4. **Optimistic UI Updates**:
   - Frontend applies instant UI state updates on click for snappy UX and synchronizes with backend state.
5. **Database Upserts**:
   - Toggle and log operations use atomic `upsert` queries to handle insert-or-update transitions safely.

### Deliberately NOT Handled (Timebox & Scope Trade-offs):
- **User Authentication / Multi-Tenancy**: A hardcoded `default_user` was used. In a 6-hour timebox, building authentication boilerplate would detract from core business logic, schema design, and streak algorithms.
- **Custom Scheduling Frequencies**: Habits are evaluated on a daily cadence. Flexible schedules (e.g. "3 times per week" or "weekdays only") were omitted for predictable streak calculation.
- **Offline Sync & Service Worker**: Assumes an online network connection; conflict-free replicated data types (CRDTs) or background sync queues are omitted.

---

## 🚀 How to Run Locally

### 1. Prerequisites
- **Node.js**: `v20+` or `v24+`
- **Docker**: For running local MySQL (or an existing MySQL instance)

### 2. Start MySQL via Docker
```bash
docker run --name mysql-health -e MYSQL_ROOT_PASSWORD=password -e MYSQL_DATABASE=health_tracking -p 3306:3306 -d mysql:latest
```

### 3. Setup Backend
```bash
cd backend
npm install
npx prisma migrate dev --name init
```

### 4. Setup Frontend
```bash
cd ../frontend
npm install
```

### 5. Start Development Servers

**Option A (Separate Terminals):**
```bash
# Terminal 1: Backend (Port 4000)
cd backend && npm run dev

# Terminal 2: Frontend (Port 5173)
cd frontend && npm run dev
```

**Option B (From Project Root):**
```bash
npm run dev:backend
npm run dev:frontend
```

Open **`http://localhost:5173`** in your browser.

---

## 🧪 Running Automated Tests

Run the unit test suite for streak calculations and date logic:
```bash
cd backend
npm test
```

---

## 🔮 What I Would Do Differently for Production

1. **Authentication & Multi-Tenant Authorization**:
   - Implement JWT / OAuth 2.0 with middleware extracting verified `userId` from headers.
   - Enforce row-level security and tenant isolation at the query level.
2. **Caching Layer (Redis)**:
   - Cache streak counts and 7-day dashboards in Redis (`user:{id}:stats`). Invalidate cache on log mutations to avoid recalculating streaks on high-traffic read paths.
3. **Timezone Support**:
   - Store user-configured IANA timezones (`e.g. America/New_York`) to calculate local day transitions server-side for automated midnight cron resets and streak freezing.
4. **Push Notifications & Reminder Scheduler**:
   - Background worker (e.g. BullMQ / Temporal) sending push notifications / emails for uncompleted habits before the day ends.
5. **Observability & Health Monitoring**:
   - Add structured logging with Winston/Pino, OpenTelemetry tracing, and Sentry error monitoring.
6. **CI/CD Pipeline**:
   - GitHub Actions workflow running linting, type checks (`tsc --noEmit`), unit/integration tests, and Prisma migration dry-runs before deployment.

---

## 🤖 AI Tool Usage & Engineering Ownership

In accordance with the exercise brief, AI tools were used during development:

- **Tools Used**: Google Gemini, Cursor
- **Where AI Helped**:
  - Scaffolding backend boilerplate (Express routes, Prisma schema setup, TypeScript configurations).
  - Generating initial React component boilerplate and Tailwind CSS styling.
- **Where AI Was Overridden / Corrected**:
  - *Timezone Handling*: Corrected generic timestamp logic to use strict `YYYY-MM-DD` string parsing to prevent date boundary shifts across timezones.
  - *Streak Edge Cases*: Refined the streak calculation to properly handle the active day transition when today's habit is not yet completed.
  - *Data Validation*: Added strict Zod schema validation to secure API endpoints where AI generated raw handlers.
