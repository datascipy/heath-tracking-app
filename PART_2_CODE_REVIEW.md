# 🩺 Pull Request Code Review: Habit Tracking Feature

**Files Under Review**: `server.ts` (Backend API) & `HabitDashboard.tsx` (Frontend Component)  
**Verdict**: 🔴 **Changes Requested** — Critical security vulnerabilities (SQL injection, credential leak), async race conditions, and infinite render loops must be resolved before merging.

---

## 📊 Summary & Prioritized Issues Matrix

| Priority | Issue | File & Location | Category | Impact |
| :--- | :--- | :--- | :--- | :--- |
| **P0 (Blocker)** | SQL Injection Vulnerabilities | `server.ts` (Lines 16, 21, 30, 35) | Security | Data breach, arbitrary query execution |
| **P0 (Blocker)** | Hardcoded DB Credentials | `server.ts` (Lines 7–12) | Security | Production secrets exposed in git |
| **P0 (Blocker)** | Async callback in `forEach` | `server.ts` (Lines 19–25) | Bug / Correctness | API returns empty array `[]` before queries complete |
| **P0 (Blocker)** | Infinite Render Loop | `HabitDashboard.tsx` (Lines 12–16) | Bug / Performance | Infinite API calls, browser freeze & backend DoS |
| **P0 (Blocker)** | Direct State Mutation | `HabitDashboard.tsx` (Lines 34–40) | React Anti-Pattern | UI fails to re-render when habits are logged |
| **P1 (High)** | N+1 Database Query Loop | `server.ts` (Lines 19–25) | Performance | Heavy latency and database connection exhaustion |
| **P1 (High)** | Un-awaited `INSERT` & Race Condition | `server.ts` (Lines 34–38) | Concurrency / Data Integrity | Silent write failures and duplicate log entries |
| **P1 (High)** | Broken Search & Stale State | `HabitDashboard.tsx` (Lines 18–20) | Bug / UX | Dashboard stays completely blank on page load |
| **P1 (High)** | Stack Trace Leak in 500 Handler | `server.ts` (Lines 44–46) | Security | Internal server directory & architecture disclosure |
| **P2 (Medium)** | Array `index` used as React `key` | `HabitDashboard.tsx` (Line 54) | React Best Practice | DOM reconciliation bugs on filter/reorder |
| **P2 (Medium)** | Plaintext PII Logging | `server.ts` (Line 29) | Privacy | User email logged to stdout / log aggregators |
| **P2 (Medium)** | Missing Error Handling & Rollback | `HabitDashboard.tsx` (Lines 41–45) | Resilience / UX | No user feedback or state recovery on network failure |

---

## 🖥️ Backend Review: `server.ts`

---

### 1. SQL Injection in Multiple Queries
- **Priority**: **P0 (Blocker)**
- **Location**: `server.ts` (Lines 16, 21, 30, 35)
- **Why it matters**: 
  Template literals interpolate raw user input (`req.query.userId`, `req.body.habitId`, `req.body.value`) directly into SQL strings. An attacker can supply `' OR 1=1; --` to dump all user habits or drop tables.
- **Suggested Fix**: Use parameterized queries (`?` placeholders) everywhere.
```typescript
// ❌ Before
const [habits] = await db.query(`SELECT * FROM habits WHERE user_id = ${userId}`);

// ✅ After
const [habits] = await db.query('SELECT * FROM habits WHERE user_id = ?', [userId]);
```

---

### 2. Hardcoded Production Credentials
- **Priority**: **P0 (Blocker)**
- **Location**: `server.ts` (Lines 7–12)
- **Why it matters**: 
  Hardcoded production database credentials (`Passw0rd123!`, `prod-db.internal`) committed in source code violate the 12-Factor App methodology and leak infrastructure access to anyone with repository read permissions.
- **Suggested Fix**: Move connection settings to environment variables (`.env`).
```typescript
// ❌ Before
const db = mysql.createPool({ host: "prod-db.internal", user: "root", password: "Passw0rd123!", database: "healthapp" });

// ✅ After
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
```

---

### 3. Async Callback in `forEach` Returning Empty Response
- **Priority**: **P0 (Blocker)**
- **Location**: `server.ts` (Lines 19–25)
- **Why it matters**: 
  `Array.prototype.forEach` does not await async callbacks. `res.json(result)` executes synchronously before any log queries resolve, so the endpoint always returns `[]` to the client.
- **Suggested Fix**: Use `Promise.all` with `.map()` or a single SQL `JOIN` query (see Item 4).
```typescript
// ❌ Before
habits.forEach(async (habit: any) => {
  const [logs] = await db.query(...);
  result.push({ ...habit, logs });
});
res.json(result); // ⚠️ Fires before logs are fetched!

// ✅ After
const result = await Promise.all(
  habits.map(async (habit: any) => {
    const [logs] = await db.query('SELECT * FROM habit_logs WHERE habit_id = ?', [habit.id]);
    return { ...habit, logs };
  })
);
res.json(result);
```

---

### 4. N+1 Database Query Loop
- **Priority**: **P1 (High)**
- **Location**: `server.ts` (Lines 19–25)
- **Why it matters**: 
  Fetching habits (1 query) and then looping through each habit to fetch its logs ($N$ queries) results in $1 + N$ queries. For a user with 20 habits, that is 21 round trips, exhausting the database connection pool under load.
- **Suggested Fix**: Fetch habits and their last 7 days of logs in a single query using a `LEFT JOIN`.
```typescript
// ✅ After (Single Query)
const [rows]: any = await db.query(
  `SELECT h.id, h.name, h.target, hl.id AS log_id, hl.value, hl.log_date
   FROM habits h
   LEFT JOIN habit_logs hl 
     ON h.id = hl.habit_id 
    AND hl.log_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
   WHERE h.user_id = ?`,
  [userId]
);
```

---

### 5. Un-awaited `INSERT` & Concurrency Race Condition
- **Priority**: **P1 (High)**
- **Location**: `server.ts` (Lines 34–38)
- **Why it matters**: 
  1. `db.query(INSERT...)` is not `await`ed. If the insert fails, an unhandled rejection is thrown and the client falsely receives `{ success: true }`.
  2. The check-then-insert pattern (`SELECT ... if length === 0 INSERT`) is non-atomic and susceptible to race conditions under rapid double-clicks.
- **Suggested Fix**: `await` the query and use `ON DUPLICATE KEY UPDATE` with a `UNIQUE(user_id, habit_id, log_date)` database constraint.
```typescript
// ❌ Before
if (existing.length === 0) {
  db.query(`INSERT INTO habit_logs ...`); // Not awaited!
  res.json({ success: true });
}

// ✅ After
await db.query(
  `INSERT INTO habit_logs (user_id, habit_id, value, log_date)
   VALUES (?, ?, ?, CURDATE())
   ON DUPLICATE KEY UPDATE value = VALUES(value)`,
  [userId, habitId, value || "done"]
);
res.json({ success: true });
```

---

### 6. Information Leakage via Stack Trace in 500 Handler
- **Priority**: **P1 (High)**
- **Location**: `server.ts` (Lines 44–46)
- **Why it matters**: 
  Returning `err.stack` in HTTP 500 responses exposes file directory paths, framework versions, database queries, and line numbers to attackers.
- **Suggested Fix**: Log the stack trace server-side and return a sanitized error message.
```typescript
// ❌ Before
res.status(500).json({ error: err.stack });

// ✅ After
console.error("Server Error:", err);
res.status(500).json({ error: "Internal Server Error" });
```

---

### 7. Plaintext PII Logging
- **Priority**: **P2 (Medium)**
- **Location**: `server.ts` (Line 29)
- **Why it matters**: 
  `console.log('User ${email} logged...')` writes personally identifiable information (PII) to stdout/logs, violating GDPR/privacy compliance.
- **Suggested Fix**: Remove email from application logs or mask user identifiers.

---

## ⚛️ Frontend Review: `HabitDashboard.tsx`

---

### 1. Infinite Re-render Loop in `useEffect`
- **Priority**: **P0 (Blocker)**
- **Location**: `HabitDashboard.tsx` (Lines 12–16)
- **Why it matters**: 
  `useEffect` is missing its dependency array (`[]`). Every time `setHabits(data)` updates state, the component re-renders, immediately re-triggering `useEffect`. This produces an infinite loop of network requests that crashes the browser tab and overwhelms the backend.
- **Suggested Fix**: Provide `[userId]` in the dependency array.
```tsx
// ❌ Before
useEffect(() => {
  fetch(`/api/dashboard?userId=${userId}`)
    .then((res) => res.json())
    .then((data) => setHabits(data));
}); // ⚠️ Missing dependency array!

// ✅ After
useEffect(() => {
  fetch(`/api/dashboard?userId=${userId}`)
    .then((res) => res.json())
    .then((data) => setHabits(data));
}, [userId]);
```

---

### 2. Direct React State Mutation in `logHabit`
- **Priority**: **P0 (Blocker)**
- **Location**: `HabitDashboard.tsx` (Lines 34–40)
- **Why it matters**: 
  `const updated = habits;` copies the reference, not the array. `updated.find(...)!.logs.push(...)` directly mutates React state. Because `updated === habits`, React's shallow comparison detects no state change and **skips re-rendering the UI**. Also, `!` causes a runtime crash if `find` returns `undefined`.
- **Suggested Fix**: Update state immutably using `.map()`.
```tsx
// ❌ Before
const updated = habits;
updated.find((h) => h.id === habitId)!.logs.push({ value: "done", log_date: new Date().toISOString() });
setHabits(updated);

// ✅ After
setHabits((prev) =>
  prev.map((h) =>
    h.id === habitId
      ? { ...h, logs: [...h.logs, { value: "done", log_date: new Date().toISOString() }] }
      : h
  )
);
```

---

### 3. Broken Search & Stale Derived State
- **Priority**: **P1 (High)**
- **Location**: `HabitDashboard.tsx` (Lines 18–20)
- **Why it matters**: 
  `filtered` is stored as separate state and only updated when `[search]` changes. When `habits` load from the API on mount, `filtered` is never updated because `habits` is omitted from the dependency array. As a result, the screen stays blank on initial load.
- **Suggested Fix**: Eliminate `filtered` state and compute filtered habits synchronously with `useMemo`.
```tsx
// ❌ Before
const [filtered, setFiltered] = useState<Habit[]>([]);
useEffect(() => {
  setFiltered(habits.filter((h) => h.name.includes(search)));
}, [search]); // ⚠️ Misses `habits`

// ✅ After (No extra useEffect or useState)
const filteredHabits = useMemo(() => {
  const query = search.trim().toLowerCase();
  return query ? habits.filter((h) => h.name.toLowerCase().includes(query)) : habits;
}, [habits, search]);
```

---

### 4. Array `index` Used as React `key`
- **Priority**: **P2 (Medium)**
- **Location**: `HabitDashboard.tsx` (Line 54)
- **Why it matters**: 
  `{filtered.map((habit, index) => <div key={index}>...)}` causes subtle UI glitches and breaks React component reconciliation when filtering or re-ordering items.
- **Suggested Fix**: Use the unique entity identifier `key={habit.id}`.
```tsx
// ❌ Before
{filtered.map((habit, index) => <div key={index}>...</div>)}

// ✅ After
{filteredHabits.map((habit) => <div key={habit.id}>...</div>)}
```

---

### 5. Missing Error Handling & Optimistic Rollback
- **Priority**: **P2 (Medium)**
- **Location**: `HabitDashboard.tsx` (Lines 41–45)
- **Why it matters**: 
  `fetch("/api/logs", ...)` is called without `.catch()` or response checking. If the server fails, the UI displays the habit as logged while the backend never saved it.
- **Suggested Fix**: Add error handling and revert the local state on network error.
```tsx
// ✅ After
try {
  const res = await fetch("/api/logs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, habitId, value: "done" }),
  });
  if (!res.ok) throw new Error("Logging failed");
} catch (err) {
  console.error("Log error:", err);
  // Re-fetch or rollback local state
  fetch(`/api/dashboard?userId=${userId}`).then(r => r.json()).then(setHabits);
}
```
