// Granular workout data models for comprehensive tracking

export interface Rep {
  id: string;
  repNumber: number;        // 0-based index within session
  
  // Timing Data
  targetDuration: number;   // Expected seconds from algorithm
  actualDuration: number;   // Achieved seconds
  targetWeight: number;     // Target weight in lbs for this rep
  actualWeight: number;     // Actual weight used in lbs
  startTime: Date;          // Absolute start timestamp
  endTime: Date;            // Absolute end timestamp
  
  // Performance Data
  success: boolean;         // actualDuration >= targetDuration
  failurePoint?: number;    // If failed, seconds when grip failed
  failureType?: 'slip' | 'pump' | 'pain' | 'other';
  
  // Physiological Data
  heartRate?: number;       // If wearing HR monitor
  
  // Rest Period
  restDuration: number;     // Actual rest taken after this rep
  restSkipped?: boolean;    // If user skipped rest early
}

export interface WorkoutSet {
  id: string;
  sessionId: string;
  setNumber: number;        // Order within session
  
  // Configuration
  gripType: string;         // 'crimp', 'open', 'pocket', etc.
  hand: 'left' | 'right';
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
  coefficients: {
    a: number;
    b: number;
    c: number;
    d: number;
    f: number;
    g: number;
  };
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

export interface Session {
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
  
  // Environmental Context (simplified)
  environmental: {
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    daysSinceLastSession: number;
    perceivedReadiness?: number; // Optional 1-10
  };
  
  // Grip Configuration
  gripType: string;         // 'crimp', 'open', 'pocket', etc.
  hand: 'left' | 'right';
  
  // Algorithm Parameters (frozen for this session)
  parameters: {
    power: number;
    anaerobic: number;
    endurance: number;
    firstHangTarget: number;
    restTime: number;
    totalReps: number;
    targetWeight: number;
  };
  
  // Computed Coefficients (stored for reproducibility)
  coefficients: {
    a: number;
    b: number;
    c: number;
    d: number;
    f: number;
    g: number;
  };
  factors: number[];        // Pre-computed decay factors
  
  // Session Metrics
  completedReps: number;
  totalVolume: number;      // Sum of actual durations
  totalWorkTime: number;
  maxHangTime: number;
  estimatedOneRM: number;   // Same as maxHangTime for single session
  sessionIntensity: number; // % of 1RM
  successRate: number;      // % of successful reps
  
  // Component Success Rates
  powerSuccess: number;     // Success % for reps 0-1
  anaerobicSuccess: number; // Success % for reps 2-5
  enduranceSuccess: number; // Success % for reps 6+
  
  // Performance Stats (structured instead of in notes)
  stats: {
    max: number;
    power: number;
    anaerobic: number;
    endurance: number;
    volume: number;
    fails: number;
    weight: number;
  };
  
  // Timing
  startTime: Date;
  endTime: Date;
  totalDuration: number;    // Including rests
  
  // Reps Array
  reps: Rep[];
  
  // User Feedback
  notes?: string;
  tags?: string[];
  
  // Quality Flags
  isComplete: boolean;
  hasAllExpectedData: boolean;
  dataQualityScore: number; // 0-1, based on completeness
}

// Manual Entry Models
export interface QuickEntry {
  date: Date;
  gripType: string;
  hand: 'left' | 'right';
  maxHangTime: number;
  weight?: number; // in pounds (lbs)
  notes?: string;
}

export interface StructuredImport {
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

export interface ZoneBasedEntry {
  maxHang: number;              // Their known max
  powerRange: [number, number]; // "I can do X-Y seconds for 2 reps"
  enduranceReps: number;        // "I can do Z reps at 50% max"
  // System estimates power/anaerobic/endurance parameters
}

// Grip Type Definition
export interface GripType {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  lastUsed?: Date;
  // Current parameters for this grip
  currentParameters: {
    power: number;
    anaerobic: number;
    endurance: number;
    firstHangTarget: number;
    targetWeight: number;     // Target weight in lbs for training
    restTime: number;
    totalReps: number;
  };
  // Performance history
  personalBest: number;
  totalSessions: number;
  totalVolume: number;
  // User's estimated 1RM for this grip (optional)
  estimatedOneRM?: number;
}

// User Statistics
export interface UserStatistics {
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