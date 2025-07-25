/**
 * Non-linear least squares fitting for force curve model
 * This implementation uses the Levenberg-Marquardt algorithm
 */

import type { PowerCurvePoint, PowerCurveModel } from './powerCurve';
import type { PowerCurveSettings } from '../services/powerCurve';

// Import the weighted fitting functions from powerCurve.ts
// Since they're not exported, we'll create simple versions here
function fitPowerLawWeighted(points: PowerCurvePoint[], weights: number[]): { A: number; B: number } | null {
  // Filter out non-positive times
  const validIndices: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (points[i].time > 0.1 && points[i].weight > 0) {
      validIndices.push(i);
    }
  }
  
  if (validIndices.length < 2) return null;
  
  const validPoints = validIndices.map(i => points[i]);
  const validWeights = validIndices.map(i => weights[i]);
  
  // Log-log regression
  const logX = validPoints.map(p => Math.log(p.weight));
  const logY = validPoints.map(p => Math.log(p.time));
  
  // Weighted least squares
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
  
  if (!isFinite(A) || !isFinite(B) || A <= 0 || B < 0 || B > 10) {
    return null;
  }
  
  return { A, B };
}

function fitLinearStandard(points: PowerCurvePoint[]): { m: number; c: number } | null {
  if (points.length < 2) return null;

  const n = points.length;
  const sumX = points.reduce((sum, p) => sum + p.weight, 0);
  const sumY = points.reduce((sum, p) => sum + p.time, 0);
  const sumXY = points.reduce((sum, p) => sum + p.weight * p.time, 0);
  const sumX2 = points.reduce((sum, p) => sum + p.weight * p.weight, 0);

  const denominator = n * sumX2 - sumX * sumX;
  if (Math.abs(denominator) < 1e-10) return null;

  const m = (n * sumXY - sumX * sumY) / denominator;
  const c = (sumY - m * sumX) / n;

  // For grip strength, slope should be negative
  if (m >= 0) return null;

  return { m, c };
}

/**
 * Compute residuals for the force curve model
 */
function computeResiduals(
  points: PowerCurvePoint[],
  A: number,
  B: number,
  m: number,
  tau: number
): number[] {
  // Compute c for continuity
  const c = A * Math.pow(tau, -B) - m * tau;
  
  return points.map(p => {
    let predicted: number;
    if (p.weight <= 0) {
      predicted = A;
    } else if (p.weight <= tau) {
      predicted = A * Math.pow(p.weight, -B);
    } else {
      predicted = m * p.weight + c;
    }
    return p.time - predicted;
  });
}

/**
 * Compute sum of squared residuals
 */
function computeSSR(
  points: PowerCurvePoint[],
  A: number,
  B: number,
  m: number,
  tau: number
): number {
  const residuals = computeResiduals(points, A, B, m, tau);
  return residuals.reduce((sum, r) => sum + r * r, 0);
}

/**
 * Compute objective function with optional prior
 */
function computeObjective(
  points: PowerCurvePoint[],
  A: number,
  B: number,
  m: number,
  tau: number,
  expectedBreakpoint?: number | null,
  priorSigma?: number | null,
  priorStrength?: number
): number {
  const ssr = computeSSR(points, A, B, m, tau);
  
  // Add prior penalty if enabled
  if (expectedBreakpoint && priorSigma && priorStrength && priorStrength > 0) {
    const priorPenalty = priorStrength * Math.pow(tau - expectedBreakpoint, 2) / (2 * priorSigma * priorSigma);
    return ssr + priorPenalty * points.length; // Scale by data size
  }
  
  return ssr;
}

/**
 * Estimate initial parameters from data
 */
export function estimateInitialParameters(points: PowerCurvePoint[]): {
  A: number;
  B: number;
  m: number;
  tau: number;
} {
  // Sort by weight
  const sorted = [...points].sort((a, b) => a.weight - b.weight);
  const n = sorted.length;
  
  // Estimate tau from point of maximum curvature change
  // Start with median weight as initial guess
  let tau = sorted[Math.floor(n / 2)].weight;
  
  // Estimate A from low weight region (first 25%)
  const lowWeightPoints = sorted.slice(0, Math.max(2, Math.floor(n * 0.25)));
  
  // Estimate m from high weight region (last 25%)
  const highWeightPoints = sorted.slice(Math.floor(n * 0.75));
  let m: number;
  if (highWeightPoints.length >= 2) {
    const x1 = highWeightPoints[0].weight;
    const y1 = highWeightPoints[0].time;
    const x2 = highWeightPoints[highWeightPoints.length - 1].weight;
    const y2 = highWeightPoints[highWeightPoints.length - 1].time;
    m = (y2 - y1) / (x2 - x1);
  } else {
    m = -0.15; // Default slope
  }
  
  // Ensure m is negative (time decreases with weight)
  if (m >= 0) m = -0.15;
  
  // Estimate B and A from power law fit in low weight region
  let B = 1.0; // Default power exponent
  let A = 100; // Default amplitude
  
  // Filter out zero weights for log-log regression
  const validLowPoints = lowWeightPoints.filter(p => p.weight > 0 && p.time > 0);
  if (validLowPoints.length >= 2) {
    // Log-log regression to estimate A and B
    const logW = validLowPoints.map(p => Math.log(p.weight));
    const logT = validLowPoints.map(p => Math.log(p.time));
    
    const n_low = logW.length;
    const sumLogW = logW.reduce((a, b) => a + b, 0);
    const sumLogT = logT.reduce((a, b) => a + b, 0);
    const sumLogWLogT = logW.reduce((sum, lw, i) => sum + lw * logT[i], 0);
    const sumLogW2 = logW.reduce((sum, lw) => sum + lw * lw, 0);
    
    const denominator = n_low * sumLogW2 - sumLogW * sumLogW;
    if (Math.abs(denominator) > 1e-10) {
      B = -(n_low * sumLogWLogT - sumLogW * sumLogT) / denominator;
      const lnA = (sumLogT + B * sumLogW) / n_low;
      A = Math.exp(lnA);
      
      // Ensure reasonable values
      B = Math.max(0.1, Math.min(3.0, B));
      A = Math.max(10, Math.min(500, A));
    }
  }
  
  // Refine tau estimate by finding best split point
  const weights = [...new Set(sorted.map(p => p.weight))].sort((a, b) => a - b);
  let bestTau = tau;
  let bestError = Infinity;
  
  for (const w of weights.slice(1, -1)) {
    const leftPoints = sorted.filter(p => p.weight <= w);
    const rightPoints = sorted.filter(p => p.weight > w);
    
    if (leftPoints.length >= 2 && rightPoints.length >= 2) {
      // Simple error metric: variance in each region
      const leftVar = variance(leftPoints.map(p => p.weight > 0 ? p.time / Math.pow(p.weight, -B) : 0));
      const rightVar = variance(rightPoints.map(p => p.time - m * p.weight));
      const error = leftVar + rightVar;
      
      if (error < bestError) {
        bestError = error;
        bestTau = w;
      }
    }
  }
  
  tau = bestTau;
  
  console.log('Initial parameter estimates:', { A, B, m, tau });
  
  return { A, B, m, tau };
}

/**
 * Calculate variance of an array
 */
function variance(values: number[]): number {
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
}

/**
 * Levenberg-Marquardt optimization step
 */
function lmStep(
  points: PowerCurvePoint[],
  A: number,
  B: number,
  m: number,
  tau: number,
  lambda: number,
  expectedBreakpoint?: number | null,
  priorSigma?: number | null,
  priorStrength?: number
): { A: number; B: number; m: number; tau: number; improved: boolean } {
  const h = 0.0001; // Small step for numerical derivatives
  const n = points.length;
  
  // Current objective
  const currentObjective = computeObjective(points, A, B, m, tau, expectedBreakpoint, priorSigma, priorStrength);
  
  // Compute Jacobian matrix (numerical derivatives)
  const J: number[][] = [];
  
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    
    // Partial derivatives with respect to each parameter
    // ∂r/∂A
    const rA1 = computeResiduals(points, A + h, B, m, tau)[i];
    const rA2 = computeResiduals(points, A - h, B, m, tau)[i];
    row.push((rA1 - rA2) / (2 * h));
    
    // ∂r/∂B
    const rB1 = computeResiduals(points, A, B + h, m, tau)[i];
    const rB2 = computeResiduals(points, A, B - h, m, tau)[i];
    row.push((rB1 - rB2) / (2 * h));
    
    // ∂r/∂m
    const rm1 = computeResiduals(points, A, B, m + h, tau)[i];
    const rm2 = computeResiduals(points, A, B, m - h, tau)[i];
    row.push((rm1 - rm2) / (2 * h));
    
    // ∂r/∂tau
    const rtau1 = computeResiduals(points, A, B, m, tau + h)[i];
    const rtau2 = computeResiduals(points, A, B, m, tau - h)[i];
    row.push((rtau1 - rtau2) / (2 * h));
    
    J.push(row);
  }
  
  // Compute J^T * J
  const JTJ = matrixMultiply(transpose(J), J);
  
  // Add lambda to diagonal (Levenberg-Marquardt modification)
  for (let i = 0; i < 4; i++) {
    JTJ[i][i] += lambda;
  }
  
  // Compute J^T * residuals
  const residuals = computeResiduals(points, A, B, m, tau);
  const JTr = matrixVectorMultiply(transpose(J), residuals);
  
  // Solve (J^T * J + lambda * I) * delta = -J^T * r
  const delta = solve4x4(JTJ, JTr.map(x => -x));
  
  if (!delta) {
    return { A, B, m, tau, improved: false };
  }
  
  // Update parameters
  let newA = A + delta[0];
  let newB = B + delta[1];
  let newM = m + delta[2];
  let newTau = tau + delta[3];
  
  // Enforce constraints
  newA = Math.max(1, newA);
  newB = Math.max(0.1, Math.min(3.0, newB)); // Power law exponent typically 0.1-3.0
  if (newM >= 0) newM = m; // Keep m negative
  newTau = Math.max(points[0].weight + 5, Math.min(points[points.length - 1].weight - 5, newTau));
  
  // Check if new parameters improve fit
  const newObjective = computeObjective(points, newA, newB, newM, newTau, expectedBreakpoint, priorSigma, priorStrength);
  
  return {
    A: newA,
    B: newB,
    m: newM,
    tau: newTau,
    improved: newObjective < currentObjective
  };
}

/**
 * Matrix multiplication
 */
function matrixMultiply(A: number[][], B: number[][]): number[][] {
  const result: number[][] = [];
  for (let i = 0; i < A.length; i++) {
    result[i] = [];
    for (let j = 0; j < B[0].length; j++) {
      let sum = 0;
      for (let k = 0; k < A[0].length; k++) {
        sum += A[i][k] * B[k][j];
      }
      result[i][j] = sum;
    }
  }
  return result;
}

/**
 * Matrix-vector multiplication
 */
function matrixVectorMultiply(A: number[][], v: number[]): number[] {
  return A.map(row => row.reduce((sum, val, i) => sum + val * v[i], 0));
}

/**
 * Matrix transpose
 */
function transpose(A: number[][]): number[][] {
  return A[0].map((_, i) => A.map(row => row[i]));
}

/**
 * Solve 4x4 linear system using Gaussian elimination
 */
function solve4x4(A: number[][], b: number[]): number[] | null {
  // Create augmented matrix
  const aug = A.map((row, i) => [...row, b[i]]);
  const n = 4;
  
  // Forward elimination
  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) {
        maxRow = k;
      }
    }
    
    // Swap rows
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];
    
    // Check for zero pivot
    if (Math.abs(aug[i][i]) < 1e-10) {
      return null;
    }
    
    // Eliminate column
    for (let k = i + 1; k < n; k++) {
      const factor = aug[k][i] / aug[i][i];
      for (let j = i; j < n + 1; j++) {
        aug[k][j] -= factor * aug[i][j];
      }
    }
  }
  
  // Back substitution
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= aug[i][j] * x[j];
    }
    x[i] /= aug[i][i];
  }
  
  return x;
}

/**
 * Fit force curve using non-linear least squares
 */
export function fitPowerCurveNLS(points: PowerCurvePoint[], settings?: PowerCurveSettings): PowerCurveModel | null {
  if (points.length < 4) {
    console.log('NLS: Not enough points for fitting');
    return null;
  }
  
  // Sort points by weight
  const sortedPoints = [...points].sort((a, b) => a.weight - b.weight);
  
  // Estimate 1RM for prior if settings provided
  let expectedBreakpoint: number | null = null;
  let priorSigma: number | null = null;
  
  if (settings?.usePrior && settings.priorLocation > 0) {
    // First check if user provided an estimated 1RM
    if (settings.userEstimatedOneRM && settings.userEstimatedOneRM > 0) {
      const estimatedOneRM = settings.userEstimatedOneRM;
      expectedBreakpoint = settings.priorLocation * estimatedOneRM;
      priorSigma = 0.15 * estimatedOneRM; // 15% of 1RM
      console.log(`NLS Prior: Using user-provided 1RM = ${estimatedOneRM.toFixed(0)} lbs, expected τ = ${expectedBreakpoint.toFixed(0)} lbs`);
    } else {
      // Estimate 1RM from heavier weights (use weights > 80% of max weight)
      const maxWeight = sortedPoints[sortedPoints.length - 1].weight;
      const heavyWeightThreshold = maxWeight * 0.8;
      const heavyPoints = sortedPoints.filter(p => p.weight >= heavyWeightThreshold);
      
      if (heavyPoints.length >= 2) {
        // Simple linear regression on heavy points
        const n = heavyPoints.length;
        const sumX = heavyPoints.reduce((sum, p) => sum + p.weight, 0);
        const sumY = heavyPoints.reduce((sum, p) => sum + p.time, 0);
        const sumXY = heavyPoints.reduce((sum, p) => sum + p.weight * p.time, 0);
        const sumX2 = heavyPoints.reduce((sum, p) => sum + p.weight * p.weight, 0);
        
        const m_est = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const c_est = (sumY - m_est * sumX) / n;
        
        if (m_est < 0) {
          const estimatedOneRM = -c_est / m_est;
          if (estimatedOneRM > maxWeight && estimatedOneRM < maxWeight * 2.5) {
            expectedBreakpoint = settings.priorLocation * estimatedOneRM;
            priorSigma = 0.15 * estimatedOneRM; // 15% of 1RM
            console.log(`NLS Prior: Auto-estimated 1RM = ${estimatedOneRM.toFixed(0)} lbs, expected τ = ${expectedBreakpoint.toFixed(0)} lbs`);
          }
        }
      }
    }
  }
  
  // Get initial parameter estimates
  let { A, B, m, tau } = estimateInitialParameters(sortedPoints);
  
  // Levenberg-Marquardt parameters
  let lambda = 0.01;
  const maxIterations = 100;
  const tolerance = 1e-6;
  let previousSSR = computeSSR(sortedPoints, A, B, m, tau);
  
  console.log('NLS: Starting optimization');
  console.log(`  Initial SSR: ${previousSSR.toFixed(2)}`);
  
  // Optimization loop
  for (let iter = 0; iter < maxIterations; iter++) {
    const result = lmStep(sortedPoints, A, B, m, tau, lambda, expectedBreakpoint, priorSigma, settings?.priorStrength);
    
    if (result.improved) {
      // Accept new parameters
      A = result.A;
      B = result.B;
      m = result.m;
      tau = result.tau;
      
      const currentSSR = computeSSR(sortedPoints, A, B, m, tau);
      const improvement = Math.abs(previousSSR - currentSSR) / previousSSR;
      
      if (iter % 10 === 0) {
        console.log(`  Iter ${iter}: SSR=${currentSSR.toFixed(2)}, improvement=${improvement.toFixed(6)}`);
      }
      
      // Check convergence
      if (improvement < tolerance) {
        console.log(`NLS: Converged after ${iter + 1} iterations`);
        break;
      }
      
      previousSSR = currentSSR;
      lambda *= 0.1; // Decrease lambda (more Newton-like)
    } else {
      // Reject new parameters, increase lambda
      lambda *= 10; // Increase lambda (more gradient descent-like)
      
      if (lambda > 1e6) {
        console.log('NLS: Lambda too large, stopping');
        break;
      }
    }
  }
  
  // Compute final c for continuity
  const c = A * Math.pow(tau, -B) - m * tau;
  
  // Calculate R²
  const meanTime = sortedPoints.reduce((sum, p) => sum + p.time, 0) / sortedPoints.length;
  const tss = sortedPoints.reduce((sum, p) => sum + Math.pow(p.time - meanTime, 2), 0);
  const rss = computeSSR(sortedPoints, A, B, m, tau);
  const r2 = 1 - (rss / tss);
  
  console.log(`NLS: Final parameters: A=${A.toFixed(1)}, B=${B.toFixed(3)}, m=${m.toFixed(3)}, tau=${tau.toFixed(1)}, R²=${r2.toFixed(3)}`);
  
  // Also fit pure power law and pure linear to all points for visualization
  console.log('NLS: Fitting pure models for visualization...');
  
  // Pure power law - fit to all data with equal weights
  const purePowerLaw = fitPowerLawWeighted(sortedPoints, sortedPoints.map(() => 1));
  
  // Pure linear - standard least squares on all data
  const pureLinear = fitLinearStandard(sortedPoints);
  
  return {
    A,
    B,
    m,
    tau,
    c,
    r2,
    points: sortedPoints,
    fittedAt: new Date(),
    purePowerLaw: purePowerLaw || undefined,
    pureLinear: pureLinear || undefined
  };
}