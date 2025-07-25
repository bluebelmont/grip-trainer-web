import type { Session } from '../models/workout';
import type { PowerCurvePoint, PowerCurveModel } from '../algorithms/powerCurve';
import { fitPowerCurve } from '../algorithms/powerCurve';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface PowerCurveSettings {
  enabled: boolean;
  sessionsUsed: number; // 5-200, default 30
  usePrior: boolean; // Use Bayesian prior for breakpoint
  priorStrength: number; // 0-1, how strongly to enforce prior
  priorLocation: number; // Expected breakpoint as fraction of 1RM (default 0.7)
  userEstimatedOneRM?: number; // User-provided 1RM estimate (optional)
}

export const DEFAULT_POWER_CURVE_SETTINGS: PowerCurveSettings = {
  enabled: true,
  sessionsUsed: 200,  // Use all available sessions
  usePrior: true,
  priorStrength: 2.0, // Extremely strong prior to force physiologically reasonable breakpoint
  priorLocation: 0.7  // Breakpoint at 70% of 1RM
};

/**
 * Aggregates session data for force curve fitting
 * - Filters to last N sessions with weight data
 * - Takes the longest successful rep from each session
 * - Returns points ready for curve fitting
 */
export function aggregateSessionData(
  sessions: Session[],
  gripType?: string,
  hand?: 'left' | 'right'
): PowerCurvePoint[] {
  // Filter sessions with valid weight and time data
  const validSessions = sessions
    .filter(session => {
      // Filter by grip type if specified
      if (gripType && session.gripType !== gripType) {
        return false;
      }
      // Filter by hand if specified
      if (hand && session.hand !== hand) {
        return false;
      }
      // Must have completed reps with weight > 0
      return session.reps.some(rep => 
        rep.success && 
        rep.actualWeight > 0 && 
        rep.actualDuration > 0
      );
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime()); // Most recent first
    // Use ALL sessions for now - don't limit by settings.sessionsUsed

  // Use ALL successful reps from all sessions
  const points: PowerCurvePoint[] = [];
  
  validSessions.forEach((session, idx) => {
    // Add ALL successful reps from this session
    session.reps.forEach(rep => {
      if (rep.success && rep.actualWeight > 0 && rep.actualDuration > 0) {
        points.push({ weight: rep.actualWeight, time: rep.actualDuration });
      }
    });
    
    // Log first few sessions to debug
    if (idx < 3) {
      const successfulReps = session.reps.filter(r => r.success).length;
      console.log(`Session ${idx}: ${successfulReps} successful reps at various weights`);
    }
  });
  
  console.log(`Aggregated ${points.length} data points from ${validSessions.length} sessions` + 
    (gripType ? ` for grip: ${gripType}` : '') + 
    (hand ? ` ${hand} hand` : '') + 
    ` (all successful reps)`);

  return points;
}

/**
 * Compute force curve for a user's sessions
 */
export async function computePowerCurve(
  userId: string,
  sessions: Session[],
  settings: PowerCurveSettings,
  gripType?: { name?: string; estimatedOneRM?: number },
  hand?: 'left' | 'right'
): Promise<PowerCurveModel | null> {
  if (!settings.enabled) {
    return null;
  }

  // Aggregate data filtered by grip and hand
  const points = aggregateSessionData(sessions, gripType?.name, hand);

  // Need at least 4 distinct weights
  if (points.length < 4) {
    return null;
  }

  // Create settings with user's estimated 1RM if available
  const settingsWithUserOneRM = {
    ...settings,
    userEstimatedOneRM: gripType?.estimatedOneRM
  };
  
  // Fit the model with prior settings
  const model = fitPowerCurve(points, true, settingsWithUserOneRM);
  
  // Log for debugging
  console.log('Power curve fitting:', {
    pointsCount: points.length,
    weightRange: [Math.min(...points.map(p => p.weight)), Math.max(...points.map(p => p.weight))],
    timeRange: [Math.min(...points.map(p => p.time)), Math.max(...points.map(p => p.time))],
    modelSuccess: !!model,
    r2: model?.r2,
    // Log sample of actual data points
    samplePoints: points.slice(0, 10).map(p => ({ w: p.weight, t: p.time.toFixed(1) })),
    // Log fitted parameters if successful
    fittedParams: model ? {
      A: model.A.toFixed(1),
      B: model.B.toFixed(3),
      m: model.m.toFixed(3),
      tau: model.tau
    } : null
  });

  // Save to Firestore if successful
  if (model && userId) {
    await savePowerCurveModel(userId, model);
  }

  return model;
}

/**
 * Save force curve model to Firestore
 */
async function savePowerCurveModel(
  userId: string,
  model: PowerCurveModel
): Promise<void> {
  const powerCurveRef = doc(db, 'users', userId, 'analytics', 'powerCurve');
  
  // Convert model to Firestore-friendly format
  const firestoreModel = {
    A: model.A,
    B: model.B,
    m: model.m,
    tau: model.tau,
    c: model.c,
    r2: model.r2,
    fittedAt: model.fittedAt,
    pointsCount: model.points.length,
    // Store a sample of points for reference (not all to save space)
    samplePoints: model.points.slice(0, 10).map(p => ({
      weight: p.weight,
      time: p.time
    }))
  };

  await setDoc(powerCurveRef, firestoreModel);
}

/**
 * Load saved force curve model from Firestore
 */
export async function loadPowerCurveModel(
  userId: string
): Promise<PowerCurveModel | null> {
  try {
    const powerCurveRef = doc(db, 'users', userId, 'analytics', 'powerCurve');
    const snapshot = await getDoc(powerCurveRef);

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.data();
    
    // Reconstruct model
    const model: PowerCurveModel = {
      A: data.A,
      B: data.B,
      m: data.m,
      tau: data.tau,
      c: data.c,
      r2: data.r2,
      fittedAt: data.fittedAt.toDate(),
      points: data.samplePoints || []
    };

    return model;
  } catch (error) {
    console.error('Failed to load force curve model:', error);
    return null;
  }
}

/**
 * Get user's force curve settings
 */
export async function getPowerCurveSettings(
  userId: string
): Promise<PowerCurveSettings> {
  try {
    const userRef = doc(db, 'users', userId);
    const snapshot = await getDoc(userRef);

    if (snapshot.exists()) {
      const data = snapshot.data();
      const settings = data.settings?.analytics?.powerCurve;
      
      if (settings) {
        return {
          enabled: settings.enabled ?? DEFAULT_POWER_CURVE_SETTINGS.enabled,
          sessionsUsed: Math.max(5, Math.min(200, settings.sessionsUsed ?? DEFAULT_POWER_CURVE_SETTINGS.sessionsUsed)),
          usePrior: settings.usePrior ?? DEFAULT_POWER_CURVE_SETTINGS.usePrior,
          priorStrength: settings.priorStrength ?? DEFAULT_POWER_CURVE_SETTINGS.priorStrength,
          priorLocation: settings.priorLocation ?? DEFAULT_POWER_CURVE_SETTINGS.priorLocation
        };
      }
    }

    return DEFAULT_POWER_CURVE_SETTINGS;
  } catch (error) {
    console.error('Failed to load force curve settings:', error);
    return DEFAULT_POWER_CURVE_SETTINGS;
  }
}

/**
 * Update user's force curve settings
 */
export async function updatePowerCurveSettings(
  userId: string,
  settings: Partial<PowerCurveSettings>
): Promise<void> {
  const userRef = doc(db, 'users', userId);
  
  // Validate sessionsUsed range
  if (settings.sessionsUsed !== undefined) {
    settings.sessionsUsed = Math.max(5, Math.min(200, settings.sessionsUsed));
  }

  await setDoc(userRef, {
    settings: {
      analytics: {
        powerCurve: settings
      }
    }
  }, { merge: true });
}