import type { Session, ZoneBasedEntry, QuickEntry } from '../models/workout';

/**
 * Estimates workout parameters from zone-based entry
 */
export function estimateParametersFromZones(entry: ZoneBasedEntry): {
  power: number;
  anaerobic: number;
  endurance: number;
} {
  // Power: Based on 2-rep performance relative to max
  const powerRatio = (entry.powerRange[0] + entry.powerRange[1]) / 2 / entry.maxHang;
  const power = Math.max(0, Math.min(1, (powerRatio - 0.3) / 0.3));
  
  // Endurance: Based on how many reps at 50%
  const enduranceScore = entry.enduranceReps / 20; // Normalize to 0-1
  const endurance = Math.max(0, Math.min(1, enduranceScore));
  
  // Anaerobic: Interpolate between power and endurance
  const anaerobic = (power + endurance) / 2;
  
  return { power, anaerobic, endurance };
}

/**
 * Analyzes a session to extract performance metrics
 */
export function analyzeSession(session: Session): {
  maxHang: number;
  averageIntensity: number;
  successRateByComponent: {
    power: number;
    anaerobic: number;
    endurance: number;
  };
  volumeDistribution: {
    power: number;
    anaerobic: number;
    endurance: number;
  };
} {
  let maxHang = session.maxHangTime;
  let totalVolume = session.totalVolume;
  let powerVolume = 0;
  let anaerobicVolume = 0;
  let enduranceVolume = 0;
  let powerSuccess = 0;
  let powerTotal = 0;
  let anaerobicSuccess = 0;
  let anaerobicTotal = 0;
  let enduranceSuccess = 0;
  let enduranceTotal = 0;
  
  session.reps.forEach(rep => {
    if (rep.repNumber <= 1) {
      powerVolume += rep.actualDuration;
      powerTotal++;
      if (rep.success) powerSuccess++;
    } else if (rep.repNumber <= 5) {
      anaerobicVolume += rep.actualDuration;
      anaerobicTotal++;
      if (rep.success) anaerobicSuccess++;
    } else {
      enduranceVolume += rep.actualDuration;
      enduranceTotal++;
      if (rep.success) enduranceSuccess++;
    }
  });
  
  return {
    maxHang,
    averageIntensity: totalVolume / (maxHang * session.completedReps),
    successRateByComponent: {
      power: powerTotal > 0 ? (powerSuccess / powerTotal) * 100 : 100,
      anaerobic: anaerobicTotal > 0 ? (anaerobicSuccess / anaerobicTotal) * 100 : 100,
      endurance: enduranceTotal > 0 ? (enduranceSuccess / enduranceTotal) * 100 : 100
    },
    volumeDistribution: {
      power: totalVolume > 0 ? (powerVolume / totalVolume) * 100 : 0,
      anaerobic: totalVolume > 0 ? (anaerobicVolume / totalVolume) * 100 : 0,
      endurance: totalVolume > 0 ? (enduranceVolume / totalVolume) * 100 : 0
    }
  };
}

/**
 * Finds optimal parameters from successful sessions
 */
export function findOptimalParameters(sessions: Session[], gripType: string): {
  power: number;
  anaerobic: number;
  endurance: number;
} | null {
  const relevantSessions = sessions.filter(s => 
    s.gripType === gripType && s.successRate >= 80
  );
  
  if (relevantSessions.length === 0) return null;
  
  let totalPower = 0;
  let totalAnaerobic = 0;
  let totalEndurance = 0;
  let count = relevantSessions.length;
  
  relevantSessions.forEach(session => {
    totalPower += session.parameters.power;
    totalAnaerobic += session.parameters.anaerobic;
    totalEndurance += session.parameters.endurance;
  });
  
  return {
    power: totalPower / count,
    anaerobic: totalAnaerobic / count,
    endurance: totalEndurance / count
  };
}

/**
 * Calculates 1RM trend over time
 */
export function calculate1RMTrend(sessions: Session[], gripType: string): {
  trend: 'improving' | 'maintaining' | 'declining';
  percentChange: number;
} {
  const relevantSessions = sessions
    .filter(s => s.gripType === gripType)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  
  if (relevantSessions.length < 3) {
    return { trend: 'maintaining', percentChange: 0 };
  }
  
  // Get max hangs from first 3 and last 3 sessions
  const getMaxFromSessions = (sessions: Session[]) => {
    return Math.max(...sessions.map(s => s.maxHangTime));
  };
  
  const earlyMax = getMaxFromSessions(relevantSessions.slice(0, 3));
  const recentMax = getMaxFromSessions(relevantSessions.slice(-3));
  
  const percentChange = ((recentMax - earlyMax) / earlyMax) * 100;
  
  let trend: 'improving' | 'maintaining' | 'declining';
  if (percentChange > 5) trend = 'improving';
  else if (percentChange < -5) trend = 'declining';
  else trend = 'maintaining';
  
  return { trend, percentChange };
}

/**
 * Converts quick entries to minimal sessions for bootstrapping
 */
export function quickEntriesToSessions(entries: QuickEntry[]): Session[] {
  return entries.map(entry => {
    const date = entry.date;
    const sessionId = `quick-${date.getTime()}`;
    
    return {
      id: sessionId,
      userId: 'bootstrap',
      date,
      sessionType: 'manual' as const,
      dataSource: {
        app: 'mobetas' as const,
        version: '2.0.0'
      },
      environmental: {
        timeOfDay: 'morning' as const,
        daysSinceLastSession: 0
      },
      
      // Grip Configuration
      gripType: entry.gripType,
      hand: entry.hand,
      
      // Algorithm Parameters
      parameters: {
        power: 0.5,
        anaerobic: 0.5,
        endurance: 0.5,
        firstHangTarget: entry.maxHangTime,
        restTime: 0,
        totalReps: 1,
        targetWeight: entry.weight || 0
      },
      
      // Computed Coefficients
      coefficients: { a: 0.2, b: 0, c: 0.2, d: 0, f: 0.6, g: 0 },
      factors: [1],
      
      // Session Metrics
      completedReps: 1,
      totalVolume: entry.maxHangTime,
      totalWorkTime: entry.maxHangTime,
      maxHangTime: entry.maxHangTime,
      estimatedOneRM: entry.maxHangTime,
      sessionIntensity: 100,
      successRate: 100,
      powerSuccess: 100,
      anaerobicSuccess: 100,
      enduranceSuccess: 100,
      
      // Performance Stats
      stats: {
        max: entry.maxHangTime,
        power: entry.maxHangTime,
        anaerobic: 0,
        endurance: 0,
        volume: entry.maxHangTime,
        fails: 0,
        weight: entry.weight || 0
      },
      
      // Timing
      startTime: date,
      endTime: date,
      totalDuration: entry.maxHangTime,
      
      // Reps
      reps: [{
        id: `${sessionId}-rep-0`,
        repNumber: 0,
        targetDuration: entry.maxHangTime,
        actualDuration: entry.maxHangTime,
        targetWeight: entry.weight || 0,
        actualWeight: entry.weight || 0,
        startTime: date,
        endTime: date,
        success: true,
        restDuration: 0
      }],
      
      notes: entry.notes,
      isComplete: true,
      hasAllExpectedData: false,
      dataQualityScore: 0.3
    };
  });
}

/**
 * Estimates session quality score based on data completeness
 */
export function calculateDataQualityScore(session: Session): number {
  let score = 0;
  let factors = 0;
  
  // Session-level completeness
  if (session.environmental.perceivedReadiness && session.environmental.perceivedReadiness !== 5) { 
    score += 0.1; 
    factors += 0.1; 
  }
  if (session.notes) { score += 0.1; factors += 0.1; }
  if (session.tags && session.tags.length > 0) { score += 0.05; factors += 0.05; }
  
  // Session completeness
  let sessionScore = 0.3; // Base score for having a session
  if (session.completedReps === session.parameters.totalReps) sessionScore += 0.2;
  
  // Rep-level completeness
  const avgRepScore = session.reps.reduce((repSum, rep) => {
    let repScore = 0.2; // Base score for having a rep
    if (rep.failureType !== undefined && !rep.success) repScore += 0.1;
    return repSum + repScore;
  }, 0) / Math.max(session.reps.length, 1);
  
  score += (sessionScore + avgRepScore) * 0.65;
  factors += 0.65;
  
  return Math.min(1, score / factors);
}