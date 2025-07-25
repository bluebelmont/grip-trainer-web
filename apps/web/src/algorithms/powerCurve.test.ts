import { describe, it, expect } from 'vitest';
import { fitPowerCurve, predictHoldTime, generateCurvePoints } from './powerCurve';
import type { PowerCurvePoint } from './powerCurve';

describe('Power Curve Algorithm', () => {
  it('should return null for insufficient data points', () => {
    const points: PowerCurvePoint[] = [
      { weight: 10, time: 30 },
      { weight: 20, time: 20 }
    ];
    
    const result = fitPowerCurve(points);
    expect(result).toBeNull();
  });

  it('should fit a power curve with valid data', () => {
    // Generate synthetic data that follows exponential-linear pattern
    const points: PowerCurvePoint[] = [
      { weight: 0, time: 35 },
      { weight: 5, time: 28 },
      { weight: 10, time: 22 },
      { weight: 15, time: 17 },
      { weight: 20, time: 14 },
      { weight: 25, time: 11 },
      { weight: 30, time: 8 },
      { weight: 35, time: 5 }
    ];
    
    const result = fitPowerCurve(points);
    
    expect(result).not.toBeNull();
    expect(result!.A).toBeGreaterThan(0);
    expect(result!.B).toBeGreaterThan(0);
    expect(result!.tau).toBeGreaterThan(0);
    expect(result!.tau).toBeLessThan(35);
    expect(result!.r2).toBeGreaterThan(0.7); // Should have decent fit
    expect(result!.points).toHaveLength(8);
  });

  it('should predict hold times correctly', () => {
    const model = {
      A: 30,
      B: 0.05,
      m: -0.5,
      tau: 20,
      c: 10,
      r2: 0.9,
      points: [],
      fittedAt: new Date()
    };
    
    // Test exponential region (weight <= tau)
    const exponentialPrediction = predictHoldTime(model, 10);
    expect(exponentialPrediction).toBeCloseTo(30 * Math.exp(-0.05 * 10), 1);
    
    // Test linear region (weight > tau)
    const linearPrediction = predictHoldTime(model, 30);
    expect(linearPrediction).toBeCloseTo(-0.5 * 30 + 10, 1);
  });

  it('should generate smooth curve points', () => {
    const model = {
      A: 30,
      B: 0.05,
      m: -0.5,
      tau: 20,
      c: 10,
      r2: 0.9,
      points: [],
      fittedAt: new Date()
    };
    
    const curvePoints = generateCurvePoints(model, 0, 40, 10);
    
    expect(curvePoints).toHaveLength(10);
    expect(curvePoints[0].weight).toBe(0);
    expect(curvePoints[9].weight).toBeCloseTo(40, 1);
    
    // Check that times decrease monotonically
    for (let i = 1; i < curvePoints.length; i++) {
      expect(curvePoints[i].time).toBeLessThan(curvePoints[i - 1].time);
    }
  });

  it('should handle edge cases gracefully', () => {
    // All points at same weight
    const sameWeight: PowerCurvePoint[] = [
      { weight: 20, time: 10 },
      { weight: 20, time: 12 },
      { weight: 20, time: 11 },
      { weight: 20, time: 13 }
    ];
    expect(fitPowerCurve(sameWeight)).toBeNull();
    
    // Only two unique weights
    const twoWeights: PowerCurvePoint[] = [
      { weight: 10, time: 20 },
      { weight: 10, time: 22 },
      { weight: 20, time: 10 },
      { weight: 20, time: 12 }
    ];
    expect(fitPowerCurve(twoWeights)).toBeNull();
  });
});