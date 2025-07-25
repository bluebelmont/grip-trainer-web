import type { Session, Rep } from '../models/workout';
import { v4 as uuidv4 } from 'uuid';
import { predictHoldTime } from '../algorithms/powerCurve';
import type { PowerCurveModel } from '../algorithms/powerCurve';

/**
 * Default force curve model for data generation
 * This represents a realistic power law-linear decay model
 */
export const DEFAULT_POWER_CURVE: PowerCurveModel = {
  A: 500,     // Amplitude parameter for power law
  B: 0.8,     // Power law exponent (0.8 gives nice decay)
  m: -0.15,   // 0.15 second drop per pound in linear region
  tau: 100,   // Breakpoint at 100 lbs
  c: 0,       // Will be computed for continuity
  r2: 0.85,   // Good fit
  points: [],
  fittedAt: new Date()
};

// Compute c for continuity: c = A * tau^(-B) - m * tau
DEFAULT_POWER_CURVE.c = DEFAULT_POWER_CURVE.A * Math.pow(DEFAULT_POWER_CURVE.tau, -DEFAULT_POWER_CURVE.B) - DEFAULT_POWER_CURVE.m * DEFAULT_POWER_CURVE.tau;

/**
 * Generate realistic session data based on force curve model
 * @param userId - User ID for the session
 * @param gripType - Type of grip (crimp, open, etc.)
 * @param hand - Left or right hand
 * @param weight - Weight in pounds
 * @param numReps - Number of reps to generate
 * @param date - Session date
 * @param powerCurveModel - Optional custom force curve model
 */
export function generateSessionFromPowerCurve(
  userId: string,
  gripType: string,
  hand: 'left' | 'right',
  weight: number,
  numReps: number = 8,
  date: Date = new Date(),
  powerCurveModel: PowerCurveModel = DEFAULT_POWER_CURVE
): Session {
  // Calculate base hold time from force curve
  const baseHoldTime = predictHoldTime(powerCurveModel, weight);
  
  // Generate reps with realistic variation
  const reps: Rep[] = [];
  let totalVolume = 0;
  let maxHangTime = 0;
  let successCount = 0;
  
  for (let i = 0; i < numReps; i++) {
    // Apply fatigue factor (exponential decay)
    const fatigueFactor = 0.3 * Math.exp(-0.15 * i) + 0.2 * Math.exp(-0.05 * i) + 0.5 * Math.exp(-0.02 * i);
    
    // Add noise (±10% variation)
    const noise = (Math.random() - 0.5) * 0.2;
    
    // Calculate target and actual duration
    const targetDuration = Math.round(baseHoldTime * fatigueFactor);
    const actualDuration = Math.max(0, targetDuration * (1 + noise));
    
    // Success if within 90% of target
    const success = actualDuration >= targetDuration * 0.9;
    if (success) successCount++;
    
    totalVolume += actualDuration;
    maxHangTime = Math.max(maxHangTime, actualDuration);
    
    const rep: Rep = {
      id: uuidv4(),
      repNumber: i,
      targetDuration,
      actualDuration: Math.round(actualDuration * 10) / 10, // Round to 0.1s
      targetWeight: weight,
      actualWeight: weight,
      startTime: new Date(date.getTime() + i * 120000), // 2 min between reps
      endTime: new Date(date.getTime() + i * 120000 + actualDuration * 1000),
      success,
      restDuration: i < numReps - 1 ? 120 : 0
    };
    
    reps.push(rep);
  }
  
  // Calculate success rates by zone
  const powerReps = reps.slice(0, 2);
  const anaerobicReps = reps.slice(2, 6);
  const enduranceReps = reps.slice(6);
  
  const calculateSuccessRate = (zoneReps: Rep[]) => 
    zoneReps.length > 0 ? (zoneReps.filter(r => r.success).length / zoneReps.length) * 100 : 100;
  
  const session: Session = {
    id: uuidv4(),
    userId,
    date,
    sessionType: 'timer',
    dataSource: {
      app: 'mobetas',
      version: '2.0.0'
    },
    environmental: {
      timeOfDay: 'morning',
      daysSinceLastSession: 1,
      perceivedReadiness: 7 + Math.random() * 3 // 7-10
    },
    
    // Grip Configuration
    gripType,
    hand,
    
    // Algorithm Parameters (reverse engineered from typical values)
    parameters: {
      power: 0.35,
      anaerobic: 0.25,
      endurance: 0.15,
      firstHangTarget: baseHoldTime,
      restTime: 120,
      totalReps: numReps,
      targetWeight: weight
    },
    
    // Computed Coefficients
    coefficients: { a: 0.2, b: 0.08, c: 0.2, d: 0.15, f: 0.6, g: 0.3 },
    factors: reps.map((_, i) => 
      0.2 * Math.exp(-0.08 * i) + 0.2 * Math.exp(-0.15 * i) + 0.6 * Math.exp(-0.3 * i)
    ),
    
    // Session Metrics
    completedReps: numReps,
    totalVolume: Math.round(totalVolume),
    totalWorkTime: Math.round(totalVolume),
    maxHangTime: Math.round(maxHangTime * 10) / 10,
    estimatedOneRM: Math.round(baseHoldTime * 10) / 10,
    sessionIntensity: 85 + Math.random() * 10,
    successRate: (successCount / numReps) * 100,
    powerSuccess: calculateSuccessRate(powerReps),
    anaerobicSuccess: calculateSuccessRate(anaerobicReps),
    enduranceSuccess: calculateSuccessRate(enduranceReps),
    
    // Performance Stats
    stats: {
      max: Math.round(maxHangTime * 10) / 10,
      power: powerReps.length > 0 ? Math.max(...powerReps.map(r => r.actualDuration)) : 0,
      anaerobic: anaerobicReps.length > 0 ? Math.max(...anaerobicReps.map(r => r.actualDuration)) : 0,
      endurance: enduranceReps.length > 0 ? Math.max(...enduranceReps.map(r => r.actualDuration)) : 0,
      volume: Math.round(totalVolume),
      fails: numReps - successCount,
      weight
    },
    
    // Timing
    startTime: date,
    endTime: new Date(date.getTime() + numReps * 120000),
    totalDuration: numReps * 120,
    
    // Reps Array
    reps,
    
    // Quality Flags
    isComplete: true,
    hasAllExpectedData: true,
    dataQualityScore: 1.0
  };
  
  return session;
}

/**
 * Generate multiple sessions with realistic progression
 */
export function generateSessionHistory(
  userId: string,
  numSessions: number = 30,
  startDate: Date = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
  powerCurveModel: PowerCurveModel = DEFAULT_POWER_CURVE
): Session[] {
  const sessions: Session[] = [];
  const gripTypes = ['crimp', 'open', 'pocket'];
  const hands: ('left' | 'right')[] = ['left', 'right'];
  
  // Define specific weights to test at (ensuring multiple sessions per weight)
  const testWeights = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
  const sessionsPerWeight = Math.ceil(numSessions / testWeights.length);
  
  let sessionIndex = 0;
  for (const weight of testWeights) {
    for (let j = 0; j < sessionsPerWeight && sessionIndex < numSessions; j++) {
      const sessionDate = new Date(startDate.getTime() + (sessionIndex * 2 * 24 * 60 * 60 * 1000)); // Every 2 days
      const gripType = gripTypes[sessionIndex % gripTypes.length];
      const hand = hands[sessionIndex % hands.length];
      
      // Generate session at this specific weight
      const session = generateSessionFromPowerCurve(
        userId,
        gripType,
        hand,
        weight,
        8, // Standard 8 reps
        sessionDate,
        powerCurveModel
      );
      
      sessions.push(session);
      sessionIndex++;
    }
  }
  
  return sessions;
}

/**
 * Generate test data with uniform sampling for curve fitting evaluation
 */
export interface TestDataGenerationParams {
  numPoints: number;          // Total number of data points to generate
  minWeight: number;          // Minimum weight in lbs
  maxWeight: number;          // Maximum weight in lbs
  noiseLevel: number;         // Noise level (0-1, where 0 = no noise, 1 = ±100% variation)
  repsPerWeight?: number;     // Number of reps per weight (default 1)
  powerCurveModel?: PowerCurveModel;  // Model to use for generation
}

export function generateUniformTestData(
  userId: string,
  gripType: string,
  params: TestDataGenerationParams
): Session[] {
  const {
    numPoints,
    minWeight,
    maxWeight,
    noiseLevel,
    repsPerWeight = 1,
    powerCurveModel = DEFAULT_POWER_CURVE
  } = params;
  
  const sessions: Session[] = [];
  const numWeights = Math.ceil(numPoints / repsPerWeight);
  
  // Generate uniformly spaced weights
  const weights: number[] = [];
  for (let i = 0; i < numWeights; i++) {
    const weight = minWeight + (i / (numWeights - 1)) * (maxWeight - minWeight);
    weights.push(weight);
  }
  
  // Generate sessions for each weight
  let totalPoints = 0;
  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
  
  for (let i = 0; i < weights.length && totalPoints < numPoints; i++) {
    const weight = weights[i];
    const sessionDate = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000); // Daily sessions
    
    // Calculate base hold time from force curve
    const baseHoldTime = predictHoldTime(powerCurveModel, weight);
    
    // Create simplified session with just the data points we need
    const reps: Rep[] = [];
    const repsToGenerate = Math.min(repsPerWeight, numPoints - totalPoints);
    
    for (let j = 0; j < repsToGenerate; j++) {
      // Apply noise with specified level
      const noise = noiseLevel > 0 ? (Math.random() - 0.5) * 2 * noiseLevel : 0;
      const actualDuration = Math.max(0.1, baseHoldTime * (1 + noise));
      
      const rep: Rep = {
        id: `${i}-${j}`,
        repNumber: j,
        targetDuration: baseHoldTime,
        actualDuration: Math.round(actualDuration * 10) / 10,
        targetWeight: weight,
        actualWeight: weight,
        startTime: new Date(sessionDate.getTime() + j * 120000),
        endTime: new Date(sessionDate.getTime() + j * 120000 + actualDuration * 1000),
        success: true, // All reps successful for clean test data
        restDuration: 120
      };
      
      reps.push(rep);
      totalPoints++;
    }
    
    // Create minimal session
    const session: Session = {
      id: `test-${i}`,
      userId,
      date: sessionDate,
      sessionType: 'timer',
      dataSource: {
        app: 'mobetas',
        version: '2.0.0'
      },
      environmental: {
        timeOfDay: 'morning',
        daysSinceLastSession: 1,
        perceivedReadiness: 8
      },
      gripType,
      hand: 'left',
      parameters: {
        power: 0.35,
        anaerobic: 0.25,
        endurance: 0.15,
        firstHangTarget: baseHoldTime,
        restTime: 120,
        totalReps: reps.length,
        targetWeight: weight
      },
      coefficients: { a: 0.2, b: 0.08, c: 0.2, d: 0.15, f: 0.6, g: 0.3 },
      factors: reps.map(() => 1),
      completedReps: reps.length,
      totalVolume: reps.reduce((sum, r) => sum + r.actualDuration, 0),
      totalWorkTime: reps.reduce((sum, r) => sum + r.actualDuration, 0),
      maxHangTime: Math.max(...reps.map(r => r.actualDuration)),
      estimatedOneRM: baseHoldTime,
      sessionIntensity: 85,
      successRate: 100,
      powerSuccess: 100,
      anaerobicSuccess: 100,
      enduranceSuccess: 100,
      stats: {
        max: Math.max(...reps.map(r => r.actualDuration)),
        power: reps[0]?.actualDuration || 0,
        anaerobic: reps[0]?.actualDuration || 0,
        endurance: reps[0]?.actualDuration || 0,
        volume: reps.reduce((sum, r) => sum + r.actualDuration, 0),
        fails: 0,
        weight
      },
      startTime: sessionDate,
      endTime: new Date(sessionDate.getTime() + reps.length * 120000),
      totalDuration: reps.length * 120,
      reps,
      isComplete: true,
      hasAllExpectedData: true,
      dataQualityScore: 1.0
    };
    
    sessions.push(session);
  }
  
  return sessions;
}