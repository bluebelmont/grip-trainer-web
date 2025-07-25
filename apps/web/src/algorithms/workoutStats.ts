/* helpers */
const round = (n: number, p = 2): number => { 
  const f = 10 ** p; 
  return Math.round(n * f) / f; 
};

const determinationCoefficient = (obs: [number, number][], pred: [number, number][]): number => {
  const mean = obs.reduce((s, [, y]) => s + y, 0) / obs.length;
  const ssyy = obs.reduce((s, [, y]) => s + (y - mean) ** 2, 0);
  const sse = obs.reduce((s, [, y], i) => s + (y - pred[i][1]) ** 2, 0);
  return 1 - sse / ssyy;
};

function expRegression(data: [number, number][], precision = 2) {
  const S = [0, 0, 0, 0, 0, 0];
  data.forEach(([x, y]) => {
    if (y == null) return;
    S[0] += x; S[1] += y; S[2] += x * x * y;
    S[3] += y * Math.log(y); S[4] += x * y * Math.log(y); S[5] += x * y;
  });
  const D = S[1] * S[2] - S[5] ** 2;
  const a = Math.exp((S[2] * S[3] - S[5] * S[4]) / D);
  const b = (S[1] * S[4] - S[5] * S[3]) / D;
  const predict = (x: number): [number, number] => [round(x, precision), round(a * Math.exp(b * x), precision)];
  const points = data.map((p) => predict(p[0]));
  return { a: round(a, precision), b: round(b, precision), r2: round(determinationCoefficient(data, points), precision), predict, points };
}

export interface WorkoutStats {
  max: number;
  power: number;
  anaerobic: number;
  endurance: number;
  volume: number;
  successP: number;
  successA: number;
  successEnd: number;
  fails: number;
}

export interface WorkoutData {
  factors: number[];
  hangs: number[];
  attempted: number[];
  fails: number;
  tailData: [number, number][];
  stats: WorkoutStats;
  enduranceAdjusted: number;
}

/* core tracker */
export class Workout {
  reps: number;
  rest: number;
  factors: number[] = [];
  hangs: number[] = [];
  attempted: number[] = [];
  fails: number = 0;
  tailData: [number, number][] = [];

  constructor(reps: number, rest: number, factors: number[]) {
    this.reps = reps;          // 1 – 20
    this.rest = rest;          // seconds
    this.factors = factors;    // pre-computed multipliers
    this.reset();
  }

  reset() {
    this.hangs = this.factors.map(() => 0);   // achieved seconds
    this.attempted = [...this.hangs];         // target seconds (seeded later)
    this.fails = 0;
    this.tailData = [];                       // [[repIdx, seconds]] for reps ≥ 8
  }

  /** Seed targets once first max hang is recorded. */
  seedFromMax(max: number) {
    // Calculate targets based on the actual first hang and factors
    this.attempted = this.factors.map((f) => Math.ceil(f * max));
    // Don't overwrite hangs - they should only contain actual recorded values
  }

  /** Record actual hang for rep i. */
  recordHang(i: number, seconds: number) {
    this.hangs[i] = seconds;
    if (seconds < this.attempted[i]) this.fails++;
    if (i >= 7) this.tailData.push([i, seconds]);
  }

  /** Shift future targets by Δ seconds. */
  adjustFuture(delta: number, fromIndex: number) {
    for (let i = fromIndex + 1; i < this.hangs.length; i++) {
      this.hangs[i] += delta;
      this.attempted[i] += delta;
    }
  }

  /** Core published metrics. */
  stats(): WorkoutStats {
    const h = this.hangs, a = this.attempted;
    const max = h[0] || 1;
    const power = h[1] > 0 ? round(h[1] / max, 2) : 0;
    const anaerobic = h[3] > 0 ? round(h[3] / max, 2) : 0;
    const endurance = (h[this.reps - 1] || 0) > 0 ? round((h[this.reps - 1] || 0) / max, 2) : 0;
    const volume = round(h.reduce((s, x) => s + x, 0) / max, 2);

    const success = (nums: number, dens: number) => Math.floor((nums / dens) * 100 || 0);
    const successP = success(h[1], a[1]);
    const midAchieved = h[2] + h[3] + h[4] + h[5];
    const midTarget = a[2] + a[3] + a[4] + a[5];
    const successA = success(midAchieved, midTarget);
    const tailAchieved = this.tailData.reduce((s, [, y]) => s + y, 0);
    const tailTarget = this.tailData.reduce((s, _, j) => s + a[7 + j], 0) || 1;
    const successEnd = success(tailAchieved, tailTarget);

    return { max, power, anaerobic, endurance, volume, successP, successA, successEnd, fails: this.fails };
  }

  /** Regression-based endurance (smoothed tail). */
  enduranceAdjusted(): number {
    if (this.tailData.length < 2) return this.stats().endurance;
    const { predict } = expRegression(this.tailData);
    const virtualRep = this.reps + (20 - this.reps) / 1.75;
    return round(predict(virtualRep)[1] / this.hangs[0], 2);
  }

  /** Get the pre-computed factors array for storage */
  getFactors(): number[] {
    return this.factors;
  }

  /** Get the full workout data for database storage */
  getWorkoutData(): WorkoutData {
    return {
      factors: this.factors,
      hangs: this.hangs,
      attempted: this.attempted,
      fails: this.fails,
      tailData: this.tailData,
      stats: this.stats(),
      enduranceAdjusted: this.enduranceAdjusted()
    };
  }
}