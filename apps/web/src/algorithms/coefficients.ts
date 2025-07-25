export interface DerivedCoefficients {
  a: number;  // fixed at 0.2
  b: number;  // derived from endurance
  c: number;  // fixed at 0.2
  d: number;  // derived from anaerobic
  f: number;  // fixed at 0.6
  g: number;  // derived from power
}

export function deriveB(endurance: number): number {
  const a = 0.2;
  const tail = 0.05 + endurance * 0.15; // 0.05 – 0.2
  return -Math.log(tail / a) / 19;       // maps endurance→b
}

export function deriveD(anaerobic: number, b: number): number {
  const a = 0.2, c = 0.2;
  const repIndex = 3;
  const rep4Factor = 0.22 + anaerobic * 0.19; // 0.22 – 0.41
  return -(1 / repIndex) * Math.log((rep4Factor - a * Math.exp(-b * repIndex)) / c);
}

export function deriveG(power: number, b: number, d: number): number {
  const a = 0.2, c = 0.2, f = 0.6;
  const repIndex = 1;
  const rep2Factor = 0.3 + power * 0.3; // 0.3 – 0.6
  
  // Calculate the numerator
  const numerator = rep2Factor - a * Math.exp(-b * repIndex) - c * Math.exp(-d * repIndex);
  
  // Ensure numerator is positive to avoid NaN from log
  if (numerator <= 0) {
    // Return a large value to represent very fast decay
    return 10; // This will make the power component decay very quickly
  }
  
  return -(1 / repIndex) * Math.log(numerator / f);
}

export function deriveCoefficients(power: number, anaerobic: number, endurance: number): DerivedCoefficients {
  const b = deriveB(endurance);
  const d = deriveD(anaerobic, b);
  const g = deriveG(power, b, d);
  
  return {
    a: 0.2,
    b,
    c: 0.2,
    d,
    f: 0.6,
    g
  };
}

export function calculateFactors(coefficients: DerivedCoefficients, totalReps: number): number[] {
  const { a, b, c, d, f, g } = coefficients;
  const factors: number[] = [];
  
  for (let i = 0; i < totalReps; i++) {
    const factor = a * Math.exp(-b * i) + c * Math.exp(-d * i) + f * Math.exp(-g * i);
    factors.push(factor);
  }
  
  return factors;
}