/**
 * Force Curve Fitting Algorithm
 * Fits a power law-linear model to weight vs hold time data
 */

import { fitPowerCurveNLS } from './nlsPowerCurve';
import type { PowerCurveSettings } from '../services/powerCurve';

export interface PowerCurvePoint {
  weight: number;
  time: number;
}

export interface PowerCurveModel {
  A: number;      // Exponential amplitude
  B: number;      // Exponential decay rate
  m: number;      // Linear slope
  tau: number;    // Breakpoint weight
  c: number;      // Linear intercept (computed for continuity)
  r2: number;     // R-squared value
  points: PowerCurvePoint[];
  fittedAt: Date;
  // Store pure fits for visualization
  purePowerLaw?: { A: number; B: number };
  pureLinear?: { m: number; c: number };
}

/**
 * Fits a power law-linear model to weight vs hold time data
 * Model form:
 * - Power law for weights ≤ τ: t = A * w^(-B)
 * - Linear for weights > τ: t = m * w + c
 * where c = A * τ^(-B) - m * τ (for continuity)
 */
export function fitPowerCurve(points: PowerCurvePoint[], useNLS: boolean = true, settings?: PowerCurveSettings): PowerCurveModel | null {
  // Try NLS fitting first if enabled
  if (useNLS) {
    console.log('Attempting NLS force curve fitting...');
    const nlsResult = fitPowerCurveNLS(points, settings);
    if (nlsResult && nlsResult.r2 > 0.5) {
      return nlsResult;
    }
    console.log('NLS fitting failed or poor fit, falling back to grid search...');
  }
  
  // Original grid search method as fallback
  // Need at least 4 points
  if (points.length < 4) {
    console.log('Power curve: Not enough points', points.length);
    return null;
  }

  // Sort points by weight
  const sortedPoints = [...points].sort((a, b) => a.weight - b.weight);
  
  // Log the data we're trying to fit
  console.log('Power curve data:', {
    points: sortedPoints.slice(0, 5), // First 5 points
    totalPoints: sortedPoints.length,
    weightRange: [sortedPoints[0].weight, sortedPoints[sortedPoints.length - 1].weight],
    timeRange: [Math.min(...sortedPoints.map(p => p.time)), Math.max(...sortedPoints.map(p => p.time))]
  });
  
  // Log weight distribution
  const weightCounts = new Map<number, number>();
  sortedPoints.forEach(p => {
    weightCounts.set(p.weight, (weightCounts.get(p.weight) || 0) + 1);
  });
  console.log('Weight distribution:', Array.from(weightCounts.entries()).map(([w, c]) => `${w}lbs: ${c} points`).join(', '));
  
  // Check if we have sufficient weight range
  const minWeight = sortedPoints[0].weight;
  const maxWeight = sortedPoints[sortedPoints.length - 1].weight;
  const weightRange = maxWeight - minWeight;
  
  if (weightRange < 30) {
    console.warn(`Warning: Limited weight range (${minWeight}-${maxWeight} lbs). Need wider range for good force curve fit.`);
  }
  
  // Check if we have data in the typical exponential region (< 80 lbs)
  const lowWeightPoints = sortedPoints.filter(p => p.weight < 80).length;
  if (lowWeightPoints < 3) {
    console.warn(`Warning: Only ${lowWeightPoints} data points below 80 lbs. Need more light-weight data for exponential fit.`);
  }
  
  // Get unique weights as potential breakpoints
  const uniqueWeights = [...new Set(sortedPoints.map(p => p.weight))].sort((a, b) => a - b);
  
  // Need at least 2 unique weights for a meaningful fit
  if (uniqueWeights.length < 2) {
    console.log('Power curve: Not enough unique weights', uniqueWeights.length);
    return null;
  }

  let bestModel: PowerCurveModel | null = null;
  let bestObjective = Infinity;
  
  // Also fit pure power law and pure linear to all points for visualization
  console.log('Fitting pure power law to all points...');
  const purePowerLaw = fitPowerLawWeighted(sortedPoints, sortedPoints.map(() => 1));
  console.log('Fitting pure linear to all points...');
  const pureLinear = fitLinear(sortedPoints);
  
  // Estimate 1RM for prior if settings provided
  let estimatedOneRM: number | null = null;
  let expectedBreakpoint: number | null = null;
  
  if (settings?.usePrior && settings.priorLocation > 0) {
    // First check if user provided an estimated 1RM
    if (settings.userEstimatedOneRM && settings.userEstimatedOneRM > 0) {
      estimatedOneRM = settings.userEstimatedOneRM;
      expectedBreakpoint = settings.priorLocation * estimatedOneRM;
      console.log(`Prior: Using user-provided 1RM = ${estimatedOneRM.toFixed(0)} lbs, expected τ = ${expectedBreakpoint.toFixed(0)} lbs (${(settings.priorLocation * 100).toFixed(0)}% of 1RM)`);
    } else {
      // Estimate 1RM from heavier weights
      const maxWeight = sortedPoints[sortedPoints.length - 1].weight;
      
      // Find data points with very short hold times (< 5 seconds) for 1RM estimation
      const nearMaxPoints = sortedPoints.filter(p => p.time <= 5 && p.weight >= maxWeight * 0.7);
      
      console.log(`Prior: Estimating 1RM from ${nearMaxPoints.length} near-max points with time <= 5s`);
      console.log(`  Max recorded: ${maxWeight} lbs`);
      
      if (nearMaxPoints.length >= 2) {
        // Fit a linear model to near-max points
        const linearFit = fitLinear(nearMaxPoints);
        
        if (linearFit && linearFit.m < 0) {
          // 1RM is where time = 0
          estimatedOneRM = -linearFit.c / linearFit.m;
          
          // Basic sanity check - only reject if truly unrealistic (> 5x max weight)
          if (estimatedOneRM > maxWeight * 5) {
            console.log(`  Linear gave very high result (${estimatedOneRM.toFixed(0)} lbs), capping at 5x max`);
            estimatedOneRM = maxWeight * 5;
          }
          
          console.log(`  Linear extrapolation: 1RM = ${estimatedOneRM.toFixed(0)} lbs`);
        } else {
          // If linear fit failed, use a simple estimate based on max weight
          estimatedOneRM = maxWeight * 1.2;
          console.log(`  Linear fit failed, using estimate: 1RM = ${estimatedOneRM.toFixed(0)} lbs`);
        }
        
        expectedBreakpoint = settings.priorLocation * estimatedOneRM;
        console.log(`Prior: 1RM estimate = ${estimatedOneRM.toFixed(0)} lbs, expected τ = ${expectedBreakpoint.toFixed(0)} lbs (${(settings.priorLocation * 100).toFixed(0)}% of 1RM)`);
      } else {
        // Not enough near-max data, use simple estimate
        estimatedOneRM = maxWeight * 1.2;
        expectedBreakpoint = settings.priorLocation * estimatedOneRM;
        console.log(`Prior: Not enough near-max data, using estimate 1RM = ${estimatedOneRM.toFixed(0)} lbs`);
      }
    }
  }
  
  // Create finer grid of potential breakpoints
  // If we have a prior, focus the search around the expected breakpoint
  let minTestWeight, maxTestWeight;
  
  if (expectedBreakpoint && settings?.usePrior) {
    // Search within ±30% of expected breakpoint
    minTestWeight = Math.max(sortedPoints[0].weight + 5, expectedBreakpoint * 0.7);
    maxTestWeight = Math.min(sortedPoints[sortedPoints.length - 1].weight - 5, expectedBreakpoint * 1.3);
  } else {
    // Original search range
    minTestWeight = Math.max(sortedPoints[0].weight + 5, uniqueWeights[0]);
    maxTestWeight = Math.min(sortedPoints[sortedPoints.length - 1].weight - 5, uniqueWeights[uniqueWeights.length - 1]);
  }
  
  const potentialBreakpoints: number[] = [];
  
  // Add every pound as a potential breakpoint
  for (let w = Math.floor(minTestWeight); w <= Math.ceil(maxTestWeight); w += 1) {
    potentialBreakpoints.push(w);
  }
  
  console.log(`\nTesting ${potentialBreakpoints.length} potential breakpoints from ${minTestWeight.toFixed(0)} to ${maxTestWeight.toFixed(0)} lbs`);

  // Try each potential breakpoint
  for (const tau of potentialBreakpoints) {
    
    // Split data
    const leftPoints = sortedPoints.filter(p => p.weight <= tau);
    const rightPoints = sortedPoints.filter(p => p.weight > tau);
    
    // Need at least 2 points on each side
    if (leftPoints.length < 2 || rightPoints.length < 2) {
      continue;
    }
    
    // Additional check: if we're testing a breakpoint far from expected and don't have enough data, skip
    if (expectedBreakpoint && Math.abs(tau - expectedBreakpoint) > expectedBreakpoint * 0.5) {
      // For breakpoints far from expected, require more data points
      if (leftPoints.length < 3 || rightPoints.length < 3) {
        console.log(`Skipping tau=${tau}: too far from expected (${expectedBreakpoint.toFixed(0)}) and insufficient data`);
        continue;
      }
    }
    
    console.log(`\nTesting tau=${tau}lbs: ${leftPoints.length} points ≤ tau, ${rightPoints.length} points > tau`);

    // Fit power law using weighted approach - use all points but weight by distance from tau
    const powerLawWeights = sortedPoints.map(p => {
      if (p.weight <= tau) {
        return 1.0; // Full weight for points below breakpoint
      } else {
        // Exponentially decay weight for points above breakpoint
        const distance = p.weight - tau;
        return Math.exp(-distance / 20); // 20 lb decay constant
      }
    });
    
    const expFit = fitPowerLawWeighted(sortedPoints, powerLawWeights);
    if (!expFit) {
      console.log(`Skipping tau=${tau}: exponential fit failed`);
      continue;
    }

    // Fit linear using weighted approach - use all points but weight by distance from tau  
    const linearWeights = sortedPoints.map(p => {
      if (p.weight > tau) {
        return 1.0; // Full weight for points above breakpoint
      } else {
        // Exponentially decay weight for points below breakpoint
        const distance = tau - p.weight;
        return Math.exp(-distance / 20); // 20 lb decay constant
      }
    });
    
    const linFit = fitLinearWeighted(sortedPoints, linearWeights);
    if (!linFit) {
      console.log(`Skipping tau=${tau}: linear fit failed`);
      continue;
    }

    // Enforce continuity: c = A * tau^(-B) - m * tau
    const { A, B } = expFit;
    const { m } = linFit;
    const c = A * Math.pow(tau, -B) - m * tau;

    // Calculate RSS for this model
    const rss = calculateRSS(sortedPoints, A, B, m, c, tau);
    
    // Calculate objective with prior if enabled
    let objective = rss;
    if (expectedBreakpoint && settings?.usePrior && settings.priorStrength > 0) {
      // Very strong prior - we really want the breakpoint near 70% of 1RM
      const sigma = estimatedOneRM! * 0.05; // Tighter std dev (5% of 1RM)
      const distanceFromExpected = Math.abs(tau - expectedBreakpoint);
      
      // Exponentially increasing penalty as we get further from expected
      const priorPenalty = settings.priorStrength * Math.exp(distanceFromExpected / (sigma * 2)) * distanceFromExpected;
      
      // Make the prior even stronger by scaling with RSS
      objective = rss + priorPenalty * Math.sqrt(sortedPoints.length) * (1 + rss/1000);
      
      console.log(`Tau=${tau}: A=${A.toFixed(2)}, B=${B.toFixed(3)}, m=${m.toFixed(3)}, RSS=${rss.toFixed(2)}, Prior=${priorPenalty.toFixed(2)}, Obj=${objective.toFixed(2)}`);
    } else {
      console.log(`Tau=${tau}: A=${A.toFixed(2)}, B=${B.toFixed(3)}, m=${m.toFixed(3)}, RSS=${rss.toFixed(2)}`);
    }
    
    // Sanity check: A should be reasonable (not too low)
    // If A < 5, the exponential is essentially flat
    if (A < 5) {
      console.log(`  Skipping: A too low (${A.toFixed(2)}), exponential is degenerate`);
      continue;
    }

    if (objective < bestObjective) {
      bestObjective = objective;
      bestModel = {
        A,
        B,
        m,
        tau,
        c,
        r2: 0, // Will calculate after finding best model
        points: sortedPoints,
        fittedAt: new Date(),
        purePowerLaw: purePowerLaw || undefined,
        pureLinear: pureLinear || undefined
      };
    }
  }

  if (!bestModel) {
    console.log('No valid exponential-linear model found, trying simple linear fit');
    
    // Fallback: Try a simple linear fit across all points
    const linearFit = fitLinear(sortedPoints);
    if (linearFit) {
      const { m, c } = linearFit;
      
      // Calculate RSS for linear model
      const rss = sortedPoints.reduce((sum, p) => {
        const predicted = m * p.weight + c;
        return sum + Math.pow(p.time - predicted, 2);
      }, 0);
      
      // Use middle weight as "breakpoint" for visualization
      const tau = (sortedPoints[0].weight + sortedPoints[sortedPoints.length - 1].weight) / 2;
      
      bestModel = {
        A: c, // Use intercept as A for consistency
        B: 0, // No exponential component
        m,
        tau,
        c,
        r2: 0,
        points: sortedPoints,
        fittedAt: new Date(),
        purePowerLaw: purePowerLaw || undefined,
        pureLinear: pureLinear || undefined
      };
      bestObjective = rss;
      
      console.log(`Linear fallback: m=${m.toFixed(3)}, c=${c.toFixed(2)}, RSS=${rss.toFixed(2)}`);
    }
  }
  
  if (!bestModel) {
    return null;
  }

  // Calculate R² based on RSS (need to recalculate without prior)
  const finalRSS = calculateRSS(sortedPoints, bestModel.A, bestModel.B, bestModel.m, bestModel.c, bestModel.tau);
  const meanTime = sortedPoints.reduce((sum, p) => sum + p.time, 0) / sortedPoints.length;
  const tss = sortedPoints.reduce((sum, p) => sum + Math.pow(p.time - meanTime, 2), 0);
  
  console.log(`R² calculation: RSS=${finalRSS.toFixed(2)}, TSS=${tss.toFixed(2)}, Mean time=${meanTime.toFixed(2)}`);
  
  // Ensure R² is between 0 and 1
  if (tss > 0 && finalRSS < tss) {
    bestModel.r2 = 1 - (finalRSS / tss);
  } else if (tss > 0) {
    // If RSS >= TSS, the model is no better than the mean
    bestModel.r2 = 0;
  } else {
    bestModel.r2 = 0;
  }
  
  console.log(`Final model: R²=${bestModel.r2.toFixed(3)}, tau=${bestModel.tau.toFixed(1)}, A=${bestModel.A.toFixed(2)}, B=${bestModel.B.toFixed(3)}, m=${bestModel.m.toFixed(3)}`);
  
  // Additional diagnostic: show predicted vs actual for a few points
  console.log('Model fit diagnostics:');
  const sampleIndices = [0, Math.floor(sortedPoints.length/4), Math.floor(sortedPoints.length/2), Math.floor(3*sortedPoints.length/4), sortedPoints.length-1];
  sampleIndices.forEach(i => {
    if (i < sortedPoints.length) {
      const p = sortedPoints[i];
      const predicted = predictHoldTime(bestModel, p.weight);
      console.log(`  Weight ${p.weight}lbs: actual=${p.time.toFixed(1)}s, predicted=${predicted.toFixed(1)}s, error=${(p.time - predicted).toFixed(1)}s`);
    }
  });

  return bestModel;
}


/**
 * Fit power law model with weights: t = A * w^(-B)
 */
function fitPowerLawWeighted(points: PowerCurvePoint[], weights: number[]): { A: number; B: number } | null {
  // Filter out non-positive times and weights
  const validIndices: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (points[i].time > 0.1 && points[i].weight > 0 && weights[i] > 0.01) {
      validIndices.push(i);
    }
  }
  
  if (validIndices.length < 2) return null;
  
  // Extract valid points and weights
  const validPoints = validIndices.map(i => points[i]);
  const validWeights = validIndices.map(i => weights[i]);
  
  // Log-log weighted regression
  const logX = validPoints.map(p => Math.log(p.weight));
  const logY = validPoints.map(p => Math.log(p.time));
  
  // Weighted least squares in log-log space
  let sumW = 0, sumWLogX = 0, sumWLogY = 0, sumWLogXLogY = 0, sumWLogX2 = 0;
  
  for (let i = 0; i < validPoints.length; i++) {
    const w = validWeights[i];
    sumW += w;
    sumWLogX += w * logX[i];
    sumWLogY += w * logY[i];
    sumWLogXLogY += w * logX[i] * logY[i];
    sumWLogX2 += w * logX[i] * logX[i];
  }
  
  const denominator = sumW * sumWLogX2 - sumWLogX * sumWLogX;
  if (Math.abs(denominator) < 1e-10) return null;
  
  const B = -(sumW * sumWLogXLogY - sumWLogX * sumWLogY) / denominator;
  const lnA = (sumWLogY + B * sumWLogX) / sumW;
  const A = Math.exp(lnA);
  
  // Sanity checks
  if (!isFinite(A) || !isFinite(B) || A <= 0) {
    return null;
  }
  
  // For power law decay, B should be positive
  if (B < 0 || B > 10) {
    return null;
  }
  
  console.log(`  Weighted power law fit: A=${A.toFixed(2)}, B=${B.toFixed(4)}, used ${validPoints.length} points`);
  
  return { A, B };
}

/**
 * Fit linear model: t = m * w + c
 */
function fitLinear(points: PowerCurvePoint[]): { m: number; c: number } | null {
  if (points.length < 2) return null;

  // Standard least squares
  const n = points.length;
  const sumX = points.reduce((sum, p) => sum + p.weight, 0);
  const sumY = points.reduce((sum, p) => sum + p.time, 0);
  const sumXY = points.reduce((sum, p) => sum + p.weight * p.time, 0);
  const sumX2 = points.reduce((sum, p) => sum + p.weight * p.weight, 0);

  const denominator = n * sumX2 - sumX * sumX;
  if (Math.abs(denominator) < 1e-10) return null;

  const m = (n * sumXY - sumX * sumY) / denominator;
  const c = (sumY - m * sumX) / n;

  // For grip strength, slope should be negative (time decreases with weight)
  if (m >= 0) {
    console.log('Linear fit has positive slope, rejecting');
    return null;
  }

  // Basic check: ensure the intercept gives 1RM > max weight
  const implied1RM = -c / m;
  const maxWeight = Math.max(...points.map(p => p.weight));
  
  if (implied1RM <= maxWeight) {
    console.log(`Linear fit implies 1RM (${implied1RM.toFixed(0)} lbs) <= max weight (${maxWeight} lbs), adjusting...`);
    // Find the point with max weight and minimum time
    const maxWeightPoint = points
      .filter(p => p.weight === maxWeight)
      .reduce((min, p) => p.time < min.time ? p : min);
    
    // Force a slope that gives 1RM slightly above max weight
    // Using the relationship: time = m * weight + c, and at 1RM, time = 0
    // So 0 = m * 1RM + c, which gives 1RM = -c/m
    // We want 1RM = maxWeight * 1.05 (5% above max)
    const target1RM = maxWeight * 1.05;
    const newSlope = -maxWeightPoint.time / (target1RM - maxWeight);
    const newIntercept = -newSlope * target1RM;
    
    return { m: newSlope, c: newIntercept };
  }

  return { m, c };
}

/**
 * Fit linear model with weights: t = m * w + c
 */
function fitLinearWeighted(points: PowerCurvePoint[], weights: number[]): { m: number; c: number } | null {
  if (points.length < 2) return null;

  // Weighted least squares
  let sumW = 0, sumWX = 0, sumWY = 0, sumWXY = 0, sumWX2 = 0;
  
  for (let i = 0; i < points.length; i++) {
    const w = weights[i];
    const x = points[i].weight;
    const y = points[i].time;
    
    sumW += w;
    sumWX += w * x;
    sumWY += w * y;
    sumWXY += w * x * y;
    sumWX2 += w * x * x;
  }

  const denominator = sumW * sumWX2 - sumWX * sumWX;
  if (Math.abs(denominator) < 1e-10) return null;

  const m = (sumW * sumWXY - sumWX * sumWY) / denominator;
  const c = (sumWY - m * sumWX) / sumW;

  // For grip strength, slope should be negative (time decreases with weight)
  if (m >= 0) {
    console.log('Weighted linear fit has positive slope, rejecting');
    return null;
  }

  return { m, c };
}

/**
 * Calculate residual sum of squares for the piecewise model
 */
function calculateRSS(
  points: PowerCurvePoint[],
  A: number,
  B: number,
  m: number,
  c: number,
  tau: number
): number {
  return points.reduce((sum, p) => {
    let predicted: number;
    if (p.weight <= 0) {
      predicted = A; // Handle edge case
    } else if (p.weight <= tau) {
      // Power law: t = A * w^(-B)
      predicted = A * Math.pow(p.weight, -B);
    } else {
      predicted = m * p.weight + c;
    }
    return sum + Math.pow(p.time - predicted, 2);
  }, 0);
}

/**
 * Predict hold time for a given weight using the fitted model
 */
export function predictHoldTime(model: PowerCurveModel, weight: number): number {
  // Handle edge case where weight is 0 or negative
  if (weight <= 0) {
    return model.A; // Return max theoretical time
  }
  
  // If B is 0, it's a pure linear model
  if (model.B === 0) {
    return model.m * weight + model.c;
  }
  
  // Otherwise use the piecewise model
  if (weight <= model.tau) {
    // Power law: t = A * w^(-B)
    return model.A * Math.pow(weight, -model.B);
  } else {
    return model.m * weight + model.c;
  }
}

/**
 * Generate smooth curve points for visualization
 */
export function generateCurvePoints(
  model: PowerCurveModel,
  minWeight: number,
  maxWeight: number,
  numPoints: number = 100
): PowerCurvePoint[] {
  const points: PowerCurvePoint[] = [];
  const step = (maxWeight - minWeight) / (numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    const weight = minWeight + i * step;
    const time = predictHoldTime(model, weight);
    // Only include points with positive time values
    if (time > 0) {
      points.push({ weight, time });
    }
  }

  return points;
}

/**
 * Calculate the estimated 1-rep max (1RM) from the force curve model
 * This is the x-intercept of the linear portion where hold time = 0
 * For the linear model: t = m * w + c
 * Setting t = 0: 0 = m * w + c
 * Solving for w: w = -c / m
 */
export function calculate1RMFromPowerCurve(model: PowerCurveModel): number | null {
  // Get the maximum weight from the data points
  const maxRecordedWeight = Math.max(...model.points.map(p => p.weight));
  
  // Need a negative slope (m < 0) for a valid x-intercept
  if (model.m >= 0) {
    console.log('Invalid force curve for 1RM calculation: slope must be negative');
    // Return a simple estimate
    return maxRecordedWeight * 1.1;
  }
  
  // Calculate x-intercept
  const calculatedOneRM = -model.c / model.m;
  
  // Basic sanity check - 1RM must be greater than the maximum recorded weight
  if (calculatedOneRM <= maxRecordedWeight) {
    console.log(`Invalid 1RM calculation: ${calculatedOneRM.toFixed(0)} lbs is not greater than max recorded ${maxRecordedWeight} lbs`);
    // This shouldn't happen with our updated fitLinear, but just in case
    return maxRecordedWeight * 1.05;
  }
  
  // Only apply a sanity check if the result is truly unrealistic (> 5x max weight)
  if (calculatedOneRM > maxRecordedWeight * 5) {
    console.log(`1RM calculation seems very high: ${calculatedOneRM.toFixed(0)} lbs, capping at 5x max`);
    return maxRecordedWeight * 5;
  }
  
  return calculatedOneRM;
}