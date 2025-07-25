# Mobetas Hang Timer 2.0 — Simplified Technical Specification

Last updated: 2025-07-11

---

## 1. Executive Overview

Mobetas Hang Timer 2.0 is a mobile-first progressive web application (PWA) that enables climbers to design, perform, and analyse finger-board workouts driven by a rigorously modelled three-component exponential decay curve. All coefficients, factors, and published statistics are exposed in-app for transparency and customisability.

### 1.1 Key User Value
- **Train precisely** — an algorithmic timer that adapts every hang's target duration in real time.
- **Understand strengths** — instant power/anaerobic/endurance scores plus long-term analytics.
- **Iterate intelligently** — AI-assisted parameter recommendations based on the user's own history.
- **Own the data** — fully portable CSV exports and privacy-first cloud sync.

### 1.2 Core Features

| Category | Core Functionality |
|----------|-------------------|
| Timer | Three-term exponential decay for target hangs; per-rep success recording; auto-rest countdown |
| Tracking | Power, anaerobic & endurance metrics; volume & work-time; fail count; %1RM |
| History | Cloud-synced sessions; search/filter; CSV export |
| Analytics | Trend charts (1RM, volume), heat-maps, scatter comparison |
| Guidance | Conservative / Moderate / Aggressive parameter sets fed by a similarity search engine |
| Offline | PWA install, local cache, background sync |

### 1.3 Technology Stack

| Layer | Technology |
|-------|------------|
| Front-end | React 18 + Vite + TypeScript |
| State | Zustand (default) or Redux Toolkit |
| Back-end | Firebase — Firestore, Cloud Functions (TypeScript), Cloud Storage, Firebase Auth |
| Hosting / CI | Firebase Hosting + Google Cloud Build (staging & prod channels) |
| Charts | Recharts (default) or D3.js |
| Monitoring | Firebase Performance & Crashlytics, Google Cloud Logging |

---

## 2. Data Models

### 2.1 User & Preferences

```typescript
interface UserPreferences {
  defaultRestTime: number;  // s
  defaultReps: number;      // 1 – 20
  audioEnabled: boolean;
  vibrationEnabled: boolean;
  recommendationWindow: number;   // sessions considered (default 21)
  similarityThreshold: number;    // % distance tolerated (default 10)
}

interface User {
  id: string;
  email: string;
  createdAt: Date;
  preferences: UserPreferences;
}
```

### 2.2 Workout Session

```typescript
// Enum for hand selection
enum Hand {
  LEFT = 'left',
  RIGHT = 'right',
  BOTH = 'both'
}

// Enum for data source
enum DataSource {
  TIMER = 'timer',        // Full timer-based workout
  MANUAL = 'manual',      // Manual entry
  PARTIAL = 'partial'     // Timer started but not completed
}

interface WorkoutParameters {
  power: number;        // 0-1  → 'g' coefficient
  anaerobic: number;    // 0-1  → 'd' coefficient
  endurance: number;    // 0-1  → 'b' coefficient
  restTime: number;     // seconds between hangs
  totalReps: number;    // 1 – 20
  firstHangTarget: number; // baseline seconds for rep 0
}

interface HangResult {
  repNumber: number;      // 0-based
  expectedTime: number;   // target seconds from algorithm
  actualTime: number;     // achieved seconds
  success: boolean;       // actual ≥ target
  timestamp?: Date;       // when this hang was completed
  rpe?: number;           // 1 – 10 (optional)
}

interface DerivedCoefficients {
  a: number;  // fixed at 0.2
  b: number;  // derived from endurance
  c: number;  // fixed at 0.2
  d: number;  // derived from anaerobic
  f: number;  // fixed at 0.6
  g: number;  // derived from power
}

interface ComputedMetrics {
  totalVolume: number;    // ∑actualTime
  totalWorkTime: number;  // ∑actualTime + rest
  maxHangTime: number;    // max(actualTime)
  oneRepMax?: number;     // estimated 1RM based on performance
  percentOneRM?: number;  // workout intensity as % of 1RM
  successRates: {
    power: number;      // success % for reps 1-2
    anaerobic: number;  // success % for reps 3-6
    endurance: number;  // success % for reps 7+
    overall: number;    // success % for all reps
  };
  fails: number;          // count of failed reps
  enduranceAdjusted?: number; // regression-based endurance if applicable
}

interface WorkoutSession {
  // Core identifiers
  id: string;
  userId: string;
  
  // Workout metadata
  date: Date;
  dataSource: DataSource;
  gripType: string;       // User-defined grip type (e.g., "crimp", "pocket", "custom-1")
  hand: Hand;
  
  // Input parameters
  parameters: WorkoutParameters;
  
  // Calculated coefficients (stored for reproducibility)
  coefficients: DerivedCoefficients;
  
  // Raw hang data
  hangResults: HangResult[];
  
  // Computed metrics (can be recalculated from hangResults)
  metrics: ComputedMetrics;
  
  // Optional contextual data
  environmental?: {
    timeOfDay: string;
    daysSinceLastWorkout: number;
    temperature?: number;           // celsius
    humidity?: number;              // percentage
    altitude?: number;              // meters
    priorActivity?: string;         // what they did before
    perceivedReadiness?: number;    // 1-10 scale
  };
  
  // User notes and tags
  notes?: string;
  tags?: string[];                  // e.g., ["morning", "post-climb", "fatigued"]
  
  // Timestamps
  startTime: Date;
  endTime: Date;
  
  // Data quality flags
  isComplete: boolean;              // did they finish all planned reps?
  hasAllExpectedData: boolean;      // are all hangResults populated correctly?
}
```

### 2.4 Manual Entry Support

```typescript
// For manual data entry when timer wasn't used
interface ManualWorkoutEntry {
  // Required fields
  gripType: string;
  hand: Hand;
  date: Date;
  
  // Option 1: Simple summary entry
  summary?: {
    maxHangTime: number;
    totalReps: number;
    totalVolume?: number;
    perceivedDifficulty?: number;  // 1-10
  };
  
  // Option 2: Detailed rep-by-rep entry (if user tracked manually)
  detailedHangs?: {
    repNumber: number;
    actualTime: number;
    rpe?: number;
  }[];
  
  // Always include notes for manual entries
  notes: string;
  tags?: string[];
}

// Helper type for partial timer sessions (started but not completed)
interface PartialWorkoutSession extends WorkoutSession {
  dataSource: DataSource.PARTIAL;
  abandonedAtRep: number;
  reasonForStopping?: string;
}

```typescript
interface DataPoint<T = number> { 
  date: Date; 
  value: T; 
}

interface ProgressMetrics {
  userId: string;
  range: { start: Date; end: Date };
  oneRM: DataPoint[];
  volume: DataPoint[];
  successByParam: {
    power: { value: number; successRate: number; n: number }[];
    anaerobic: { value: number; successRate: number; n: number }[];
    endurance: { value: number; successRate: number; n: number }[];
  };
}
```

---

## 3. Core Algorithms & Timer Logic

### 3.1 Mathematical Model Overview
The target duration for each hang i (0-indexed) is modelled as a weighted sum of three exponentials:

$\text{factor}_i = a·e^{-b·i} + c·e^{-d·i} + f·e^{-g·i}$

where a = 0.2, c = 0.2, f = 0.6 are fixed weights and b, d, g are derived from the user-selected endurance, anaerobic, and power parameters (0-1 range) as described below.

Once the factor is known, the target hang duration is:

$\text{targetSeconds}_i = \text{factor}_i · \text{firstHangTarget}$

### 3.2 Coefficient Derivation

```typescript
function deriveB(endurance: number): number {
  const a = 0.2;
  const tail = 0.05 + endurance * 0.15; // 0.05 – 0.2
  return -Math.log(tail / a) / 19;       // maps endurance→b
}

function deriveD(anaerobic: number, b: number): number {
  const a = 0.2, c = 0.2;
  const repIndex = 3;
  const rep4Factor = 0.22 + anaerobic * 0.19; // 0.22 – 0.41
  return -(1 / repIndex) * Math.log((rep4Factor - a * Math.exp(-b * repIndex)) / c);
}

function deriveG(power: number, b: number, d: number): number {
  const a = 0.2, c = 0.2, f = 0.6;
  const repIndex = 1;
  const rep2Factor = 0.3 + power * 0.3; // 0.3 – 0.6
  return -(1 / repIndex) * Math.log((rep2Factor - a * Math.exp(-b * repIndex) - c * Math.exp(-d * repIndex)) / f);
}
```

### 3.3 Lightweight Stats Engine (workoutStatsCore.js)

```javascript
/* helpers */
const round = (n, p = 2) => { const f = 10 ** p; return Math.round(n * f) / f; };
const determinationCoefficient = (obs, pred) => {
  const mean = obs.reduce((s, [, y]) => s + y, 0) / obs.length;
  const ssyy = obs.reduce((s, [, y]) => s + (y - mean) ** 2, 0);
  const sse = obs.reduce((s, [, y], i) => s + (y - pred[i][1]) ** 2, 0);
  return 1 - sse / ssyy;
};

function expRegression(data, precision = 2) {
  const S = [0, 0, 0, 0, 0, 0];
  data.forEach(([x, y]) => {
    if (y == null) return;
    S[0] += x; S[1] += y; S[2] += x * x * y;
    S[3] += y * Math.log(y); S[4] += x * y * Math.log(y); S[5] += x * y;
  });
  const D = S[1] * S[2] - S[5] ** 2;
  const a = Math.exp((S[2] * S[3] - S[5] * S[4]) / D);
  const b = (S[1] * S[4] - S[5] * S[3]) / D;
  const predict = (x) => [round(x, precision), round(a * Math.exp(b * x), precision)];
  const points = data.map((p) => predict(p[0]));
  return { a: round(a, precision), b: round(b, precision), r2: round(determinationCoefficient(data, points), precision), predict, points };
}

/* core tracker */
class Workout {
  constructor(reps, rest, factors) {
    this.reps = reps;          // 1 – 20
    this.rest = rest;          // seconds
    this.factors = factors;    // pre-computed multipliers
    this.reset();
  }

  reset() {
    this.hangs = this.factors.map(() => 0);   // achieved seconds
    this.attempted = [...this.hangs];         // target seconds (seeded later)
    this.fails = 0;
    this.tailData = [];                       // [[repIdx, seconds]] for reps ≥ 8
  }

  /** Seed targets once first max hang is recorded. */
  seedFromMax(max) {
    this.hangs = this.factors.map((f) => Math.ceil(f * max));
    this.attempted = [...this.hangs];
  }

  /** Record actual hang for rep i. */
  recordHang(i, seconds) {
    this.hangs[i] = seconds;
    if (seconds < this.attempted[i]) this.fails++;
    if (i >= 7) this.tailData.push([i, seconds]);
  }

  /** Shift future targets by Δ seconds. */
  adjustFuture(delta, fromIndex) {
    for (let i = fromIndex + 1; i < this.hangs.length; i++) {
      this.hangs[i] += delta;
      this.attempted[i] += delta;
    }
  }

  /** Core published metrics. */
  stats() {
    const h = this.hangs, a = this.attempted;
    const max = h[0] || 1;
    const power = round(h[1] / max, 2);
    const anaerobic = round(h[3] / max, 2);
    const endurance = round((h[this.reps - 1] || 0) / max, 2);
    const volume = round(h.reduce((s, x) => s + x, 0) / max, 2);

    const success = (nums, dens) => Math.floor((nums / dens) * 100 || 0);
    const successP = success(h[1], a[1]);
    const midAchieved = h[2] + h[3] + h[4] + h[5];
    const midTarget = a[2] + a[3] + a[4] + a[5];
    const successA = success(midAchieved, midTarget);
    const tailAchieved = this.tailData.reduce((s, [, y]) => s + y, 0);
    const tailTarget = this.tailData.reduce((s, _, j) => s + a[7 + j], 0) || 1;
    const successEnd = success(tailAchieved, tailTarget);

    return { max, power, anaerobic, endurance, volume, successP, successA, successEnd, fails: this.fails };
  }

  /** Regression-based endurance (smoothed tail). */
  enduranceAdjusted() {
    if (this.tailData.length < 2) return this.stats().endurance;
    const { predict } = expRegression(this.tailData);
    const virtualRep = this.reps + (20 - this.reps) / 1.75;
    return round(predict(virtualRep)[1] / this.hangs[0], 2);
  }

  /** Get the pre-computed factors array for storage */
  getFactors() {
    return this.factors;
  }

  /** Get the full workout data for database storage */
  getWorkoutData() {
    return {
      factors: this.factors,
      hangs: this.hangs,
      attempted: this.attempted,
      fails: this.fails,
      tailData: this.tailData,
      stats: this.stats(),
      enduranceAdjusted: this.enduranceAdjusted()
    };
  }
}

// Universal export
if (typeof module !== 'undefined' && module.exports) module.exports = { Workout };
export { Workout };
```

### 3.4 Performance Analysis

```typescript
function successPercentage(results: HangResult[], range: [number, number]): number {
  const slice = results.filter(r => r.repNumber >= range[0] && r.repNumber <= range[1]);
  if (!slice.length) return 100;
  const attempted = slice.reduce((s, r) => s + r.expectedTime, 0);
  const achieved = slice.reduce((s, r) => s + r.actualTime, 0);
  return Math.min(100, (achieved / attempted) * 100);
}
```

### 3.5 Recommendation Engine (Similarity Search)
Algorithm:
1. Fetch the last N sessions within recommendationWindow.
2. Compute Euclidean distance in the (power, anaerobic, endurance) space between the current session and history.
3. Retain sessions within similarityThreshold % distance.
4. Split into successful (overall success ≥ 85%) vs unsuccessful.
5. Generate Conservative / Moderate / Aggressive parameter sets by scaling the mean of successful sessions by factors 0.9 / 1.0 / 1.1 (capped to 1.0).

---

## 4. User Interface

### 4.1 Main Timer Screen
- Large, prominent display of current hang time
- Rep counter and progress indicator
- Start/pause/stop controls
- Real-time target vs actual comparison
- Rest timer between hangs
- Quick access to parameter adjustments

### 4.2 Analytics Dashboard
- 1RM trend chart
- Volume progression
- Success rate by parameter heat maps
- Power/anaerobic/endurance balance visualization

### 4.3 History View
- Session list with key metrics
- Search and filter capabilities
- Export to CSV functionality
- Session comparison tools

---

## 5. User Flows

### 5.1 First-Time Onboarding
1. Account creation (email/password)
2. Brief tutorial on the training methodology
3. Initial max hang test to establish baseline
4. First guided workout with default parameters

### 5.2 Workout Execution
1. Select or adjust parameters (or use recommendations)
2. Optional max hang test or use previous max
3. Execute hang sequence with real-time feedback
4. Review session results
5. Save with optional notes

### 5.3 Analysis Review
1. Access history/analytics from main menu
2. Select date range or specific sessions
3. View trends and comparisons
4. Export data if desired

---

## 6. Technical Implementation

### 6.1 State Management
Global state managed with Zustand, including:
- Current workout state
- User preferences
- Cached session history
- UI state (modals, navigation)

### 6.2 Firestore Schema
```
users/
  {userId}/
    profile: User
    preferences: UserPreferences

workout_sessions/
  {sessionId}/
    ...WorkoutSession fields
```

### 6.3 API Endpoints
- POST /api/sessions - Create new workout session
- GET /api/sessions - Fetch user's sessions with pagination
- GET /api/analytics - Generate analytics for date range
- POST /api/recommendations - Get parameter recommendations

### 6.4 Offline Support
- Service Worker for offline recording
- IndexedDB for local session storage
- Background sync when connection restored

---

## 7. Testing Strategy

### 7.1 Unit Tests
- Coefficient derivation functions
- Exponential regression
- Workout.stats() calculations
- Success percentage calculations

### 7.2 Integration Tests
- Complete workout flow
- Data persistence
- Recommendation engine

### 7.3 E2E Tests
- Full user journey from signup to analytics
- Mobile and desktop viewports
- Offline mode functionality

---

## 8. Future Roadmap

### Phase 1 (Current MVP)
- Core timer and tracking functionality
- Basic analytics and history
- PWA with offline support

### Phase 2 (3-6 months)
- Custom grip types defined by users
- Advanced analytics and insights
- Social features (share workouts, leaderboards)

### Phase 3 (6-12 months)
- Integration with wearables
- BLE force sensor support
- AI-powered coaching recommendations
- Multi-device sync

---

## 9. Performance Requirements
- Frame budget: <16ms for smooth animations
- API response: <200ms p95
- Initial load: <3s on 3G
- Offline-first architecture

---

## 10. Security & Privacy
- JWT-based authentication
- Client-side encryption for sensitive data
- GDPR compliance with data export/deletion
- No third-party analytics (privacy-first)