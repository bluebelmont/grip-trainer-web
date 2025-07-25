import { describe, it, expect } from 'vitest';
import { deriveB, deriveD, deriveG, deriveCoefficients, calculateFactors } from './coefficients';

describe('Coefficient Derivation', () => {
  it('should derive b coefficient from endurance', () => {
    // Test edge cases
    const bLow = deriveB(0);
    const bHigh = deriveB(1);
    
    // b should be positive and increase with endurance
    expect(bLow).toBeGreaterThan(0);
    expect(bHigh).toBeLessThan(bLow);
    
    // Test specific value
    const bMid = deriveB(0.5);
    expect(bMid).toBeCloseTo(0.0247, 3);
  });

  it('should derive d coefficient from anaerobic', () => {
    const b = deriveB(0.5);
    const dLow = deriveD(0, b);
    const dHigh = deriveD(1, b);
    
    // d should vary with anaerobic parameter
    expect(dLow).toBeGreaterThan(0);
    expect(dHigh).toBeLessThan(dLow);
  });

  it('should derive g coefficient from power', () => {
    const b = deriveB(0.5);
    const d = deriveD(0.5, b);
    const gLow = deriveG(0, b, d);
    const gHigh = deriveG(1, b, d);
    
    // g should vary with power parameter
    expect(gLow).toBeGreaterThan(0);
    expect(gHigh).toBeLessThan(gLow);
  });

  it('should derive all coefficients correctly', () => {
    const coeffs = deriveCoefficients(0.5, 0.5, 0.5);
    
    expect(coeffs.a).toBe(0.2);
    expect(coeffs.c).toBe(0.2);
    expect(coeffs.f).toBe(0.6);
    expect(coeffs.b).toBeGreaterThan(0);
    expect(coeffs.d).toBeGreaterThan(0);
    expect(coeffs.g).toBeGreaterThan(0);
  });

  it('should calculate decreasing factors', () => {
    const coeffs = deriveCoefficients(0.5, 0.5, 0.5);
    const factors = calculateFactors(coeffs, 10);
    
    expect(factors).toHaveLength(10);
    expect(factors[0]).toBe(1); // First factor should always be 1
    
    // Factors should decrease
    for (let i = 1; i < factors.length; i++) {
      expect(factors[i]).toBeLessThan(factors[i - 1]);
      expect(factors[i]).toBeGreaterThan(0);
    }
  });
});