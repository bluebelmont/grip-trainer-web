# Data Collection & Storage Plan for Mobetas Hang Timer

## Overview
A hierarchical data model that captures granular workout data while supporting both manual entry for bootstrapping and automated collection from the timer app.

## Data Hierarchy

### 1. Rep Level (Most Granular)
Each individual hang attempt with precise timing and context.

```typescript
interface Rep {
  id: string;
  setId: string;
  repNumber: number;        // 0-based index within set
  
  // Timing Data
  targetDuration: number;   // Expected seconds from algorithm
  actualDuration: number;   // Achieved seconds
  startTime: Date;          // Absolute start timestamp
  endTime: Date;            // Absolute end timestamp
  
  // Performance Data
  success: boolean;         // actualDuration >= targetDuration
  failurePoint?: number;    // If failed, seconds when grip failed
  failureType?: 'slip' | 'pump' | 'pain' | 'other';
  
  // Physiological Data
  rpe?: number;             // Rate of Perceived Exertion (1-10)
  heartRate?: number;       // If wearing HR monitor
  
  // Rest Period
  restDuration: number;     // Actual rest taken after this rep
  restSkipped?: boolean;    // If user skipped rest early
}
```

### 2. Set Level
A collection of reps performed with consistent parameters.

```typescript
interface Set {
  id: string;
  sessionId: string;
  setNumber: number;        // Order within session
  
  // Configuration
  gripType: string;         // 'crimp', 'open', 'pocket', etc.
  hand: 'left' | 'right' | 'both';
  holdDepth?: number;       // mm for edges/pockets
  
  // Algorithm Parameters (frozen for this set)
  parameters: {
    power: number;
    anaerobic: number;
    endurance: number;
    firstHangTarget: number;
    restTime: number;
    totalReps: number;
  };
  
  // Computed Coefficients (stored for reproducibility)
  coefficients: DerivedCoefficients;
  factors: number[];        // Pre-computed decay factors
  
  // Aggregate Metrics
  completedReps: number;
  totalVolume: number;      // Sum of actual durations
  maxHangTime: number;
  successRate: number;      // % of successful reps
  
  // Component Success Rates
  powerSuccess: number;     // Success % for reps 0-1
  anaerobicSuccess: number; // Success % for reps 2-5
  enduranceSuccess: number; // Success % for reps 6+
  
  // Timing
  startTime: Date;
  endTime: Date;
  totalDuration: number;    // Including rests
  
  // Reps Array
  reps: Rep[];
}
```

### 3. Session Level
A complete workout session containing multiple sets.

```typescript
interface Session {
  id: string;
  userId: string;
  date: Date;
  
  // Session Metadata
  sessionType: 'timer' | 'manual' | 'imported';
  dataSource: {
    app?: 'mobetas' | 'other';
    version?: string;
    importedFrom?: string;  // If imported
  };
  
  // Environmental Context
  environmental: {
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    daysSinceLastSession: number;
    temperature?: number;
    humidity?: number;
    altitude?: number;
    location?: string;
    
    // Pre-session State
    warmupType?: 'none' | 'light' | 'full';
    priorActivity?: string;
    perceivedReadiness: number; // 1-10
    fatigueSources?: string[];  // ['work', 'climbing', 'life']
  };
  
  // Session-wide Metrics
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  totalWorkTime: number;
  
  // Calculated 1RM and Intensity
  estimatedOneRM: number;   // Based on best performance
  sessionIntensity: number; // % of 1RM
  
  // User Feedback
  sessionRPE: number;       // Overall session difficulty (1-10)
  notes?: string;
  tags?: string[];
  
  // Quality Flags
  isComplete: boolean;
  hasAllExpectedData: boolean;
  dataQualityScore: number; // 0-1, based on completeness
  
  // Sets Array
  sets: Set[];
}
```

## Manual Data Entry Models

### 1. Quick Entry (Minimal Bootstrap)
For users to quickly input historical max hangs.

```typescript
interface QuickEntry {
  date: Date;
  gripType: string;
  hand: 'left' | 'right' | 'both';
  maxHangTime: number;
  bodyweight?: number;
  addedWeight?: number;
  notes?: string;
}
```

### 2. Structured Import (From Other Apps)
For importing detailed data from spreadsheets or other apps.

```typescript
interface StructuredImport {
  source: 'beastmaker' | 'crimpd' | 'spreadsheet' | 'custom';
  sessions: {
    date: Date;
    sets: {
      gripType: string;
      reps: {
        duration: number;
        rest?: number;
      }[];
    }[];
  }[];
}
```

### 3. Parameter Estimation Entry
For users who know their training zones but not exact parameters.

```typescript
interface ZoneBasedEntry {
  maxHang: number;              // Their known max
  powerRange: [number, number]; // "I can do X-Y seconds for 2 reps"
  enduranceReps: number;        // "I can do Z reps at 50% max"
  // System estimates power/anaerobic/endurance parameters
}
```

## Computed Global Statistics

### User Profile Statistics
Aggregated across all sessions for recommendations and progress tracking.

```typescript
interface UserStatistics {
  userId: string;
  lastUpdated: Date;
  
  // Performance Baselines (by grip type)
  baselines: Map<string, {
    currentOneRM: number;
    oneRMHistory: { date: Date; value: number }[];
    
    // Optimal Parameters (from successful sessions)
    optimalPower: number;
    optimalAnaerobic: number;
    optimalEndurance: number;
    
    // Performance Ranges
    powerRange: [number, number];
    anaerobicRange: [number, number];
    enduranceRange: [number, number];
  }>;
  
  // Training Patterns
  patterns: {
    preferredGripTypes: string[];
    averageSessionsPerWeek: number;
    averageVolumePerSession: number;
    typicalRestDays: number[];
    
    // Success Correlations
    successFactors: {
      timeOfDay: { [key: string]: number };
      restDays: { [days: number]: number };
      temperature: { correlation: number };
    };
  };
  
  // Progress Metrics
  progress: {
    oneRMTrend: 'improving' | 'maintaining' | 'declining';
    volumeTrend: 'increasing' | 'stable' | 'decreasing';
    consistencyScore: number; // 0-1
    
    // Component Progress
    powerProgress: number;     // % change over time
    anaerobicProgress: number;
    enduranceProgress: number;
  };
}
```

## Firestore Schema

```
users/
  {userId}/
    profile/
    statistics/
    preferences/

sessions/
  {sessionId}/
    ...Session data
    sets/
      {setId}/
        ...Set data
        reps/
          {repId}/
            ...Rep data

// Denormalized for queries
user_sessions/
  {userId}/
    sessions/
      {sessionId}/ (lightweight session summary)

// For global analytics
aggregate_stats/
  daily/
    {date}/
      totalSessions/
      totalVolume/
      activeUsers/
```

## Data Collection Strategy

### 1. Automatic Collection (Timer Mode)
- Every hang duration tracked to millisecond precision
- Rest periods monitored
- Automatic success/failure determination
- Optional RPE prompts between sets

### 2. Manual Entry Flows
- **Quick Max Test**: Single hang entry for baseline
- **Historical Import**: Bulk CSV/JSON upload
- **Session Reconstruction**: Manual entry of recent workout

### 3. Progressive Enhancement
- Start with minimal data (just max hangs)
- Use algorithm to suggest parameters
- Collect detailed data going forward
- Refine recommendations based on actual performance

## Privacy & Export

### Data Ownership
- All data exportable as CSV/JSON
- Account deletion removes all data
- No data sharing without explicit consent
- Local-first with optional sync

### Export Formats
```typescript
interface ExportFormat {
  version: string;
  exportDate: Date;
  user: UserProfile;
  sessions: Session[];
  statistics: UserStatistics;
  rawData: {
    sets: Set[];
    reps: Rep[];
  };
}
```

## Implementation Priority

1. **Phase 1**: Core data models and session storage
2. **Phase 2**: Manual entry and import tools
3. **Phase 3**: Statistics computation and caching
4. **Phase 4**: Advanced analytics and recommendations
5. **Phase 5**: Export and privacy features

This structure allows for both detailed tracking and flexible data input while maintaining the ability to compute meaningful statistics and provide personalized recommendations.