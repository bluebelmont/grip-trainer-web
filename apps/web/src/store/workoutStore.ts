import { create } from 'zustand';
import { Workout } from '../algorithms/workoutStats';
import { deriveCoefficients, calculateFactors } from '../algorithms/coefficients';

interface WorkoutParameters {
  power: number;        // 0-1
  anaerobic: number;    // 0-1
  endurance: number;    // 0-1
  restTime: number;     // seconds
  totalReps: number;    // 1-20
  firstHangTarget: number; // baseline seconds
  targetWeight: number; // target weight in lbs
}

interface WorkoutState {
  // Parameters
  parameters: WorkoutParameters;
  
  // Workout instance
  workout: Workout | null;
  
  // UI state
  isRunning: boolean;
  isPaused: boolean;
  currentRep: number;
  currentTime: number;
  isResting: boolean;
  isCountingDown: boolean;
  countdownTime: number;
  workoutComplete: boolean;
  
  // Chart data
  chartData: Array<{ rep: number; factor: number; isCompleted?: boolean; target?: number; actual?: number }>;
  
  // Actions
  updateParameter: (key: keyof WorkoutParameters, value: number) => void;
  initializeWorkout: () => void;
  startWorkout: () => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  stopWorkout: () => void;
  recordHang: (actualTime: number) => void;
  updateCurrentTime: (time: number) => void;
  setIsResting: (resting: boolean) => void;
  setIsCountingDown: (counting: boolean) => void;
  setCountdownTime: (time: number) => void;
  skipRest: () => void;
  clearChart: () => void;
  resetAll: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  // Initial parameters
  parameters: {
    power: 0.35,
    anaerobic: 0.23,
    endurance: 0.15,
    restTime: 20,
    totalReps: 4,
    firstHangTarget: 40,
    targetWeight: 20,  // default 20 lbs
  },
  
  // Initial state
  workout: null,
  isRunning: false,
  isPaused: false,
  currentRep: 0,
  currentTime: 0,
  isResting: false,
  isCountingDown: false,
  countdownTime: 0,
  workoutComplete: false,
  chartData: [],
  
  // Actions
  updateParameter: (key, value) => {
    set((state) => ({
      parameters: { ...state.parameters, [key]: value }
    }));
    
    // Reinitialize workout with new parameters
    const state = get();
    if (!state.isRunning) {
      state.initializeWorkout();
    }
  },
  
  initializeWorkout: () => {
    const { parameters } = get();
    const coefficients = deriveCoefficients(
      parameters.power,
      parameters.anaerobic,
      parameters.endurance
    );
    const factors = calculateFactors(coefficients, parameters.totalReps);
    const workout = new Workout(parameters.totalReps, parameters.restTime, factors);
    
    // Create chart data
    const chartData = factors.map((factor, index) => ({
      rep: index,
      factor: factor,
      isCompleted: false
    }));
    
    set({ workout, chartData, workoutComplete: false });
  },
  
  startWorkout: () => {
    const { workout, parameters } = get();
    if (!workout) return;
    
    // Seed workout with first hang target
    workout.seedFromMax(parameters.firstHangTarget);
    
    // Don't set targets initially - wait for first hang to complete
    // This matches the reference implementation where targets are calculated after first hang
    
    set({
      isRunning: true,
      isPaused: false,
      currentRep: 0,
      currentTime: 0,
      isResting: false,
      isCountingDown: true,  // Start with countdown
      workoutComplete: false
    });
  },
  
  pauseWorkout: () => set({ isPaused: true }),
  
  resumeWorkout: () => set({ isPaused: false }),
  
  stopWorkout: () => {
    set({
      isRunning: false,
      isPaused: false,
      currentRep: 0,
      currentTime: 0,
      isResting: false
      // Note: We don't clear chartData here to keep the graph visible
    });
  },
  
  recordHang: (actualTime) => {
    const { workout, currentRep, chartData, parameters } = get();
    if (!workout) return;
    
    workout.recordHang(currentRep, actualTime);
    
    // Store the next rep index before any state updates
    const nextRep = currentRep + 1;
    const isLastRep = nextRep >= parameters.totalReps;
    
    // If this is the first rep, recalculate all subsequent targets based on actual performance
    if (currentRep === 0) {
      // Store the original target for comparison
      const originalTarget = workout.attempted[0];
      
      // Recalculate all targets based on actual first hang
      workout.seedFromMax(actualTime);
      
      // IMPORTANT: Set the first target to match the actual time exactly
      // This ensures the curve passes through the first actual point
      workout.attempted[0] = actualTime;
      
      // Update chart data with new targets and actual first hang
      const updatedChartData = chartData.map((point, index) => ({
        ...point,
        target: workout.attempted[index],
        actual: index === 0 ? actualTime : undefined,
        isCompleted: index === 0,
        originalTarget: index === 0 ? originalTarget : undefined
      }));
      
      set({ chartData: updatedChartData });
    } else {
      // Update chart data with actual hang time
      const newChartData = [...chartData];
      newChartData[currentRep] = { 
        ...newChartData[currentRep], 
        actual: actualTime,
        isCompleted: true 
      };
      set({ chartData: newChartData });
    }
    
    if (isLastRep) {
      // Workout complete - stop everything but keep chartData
      set({
        currentRep: nextRep,
        isRunning: false,
        isPaused: false,
        isResting: false,
        currentTime: 0,
        // Explicitly set a flag to indicate workout is complete
        workoutComplete: true
      });
    } else {
      // Continue to next rep after rest
      set({
        currentRep: nextRep,
        isResting: true,
        currentTime: 0
      });
    }
  },
  
  updateCurrentTime: (time) => set({ currentTime: time }),
  
  setIsResting: (resting) => set({ isResting: resting }),
  
  setIsCountingDown: (counting) => set({ isCountingDown: counting }),
  
  setCountdownTime: (time) => set({ countdownTime: time }),
  
  skipRest: () => {
    set({
      isResting: false,
      currentTime: 0
    });
  },
  
  clearChart: () => {
    const { parameters } = get();
    const coefficients = deriveCoefficients(
      parameters.power,
      parameters.anaerobic,
      parameters.endurance
    );
    const factors = calculateFactors(coefficients, parameters.totalReps);
    
    const chartData = factors.map((factor, index) => ({
      rep: index,
      factor: factor,
      isCompleted: false
    }));
    
    set({ chartData });
  },
  
  resetAll: () => {
    set({
      parameters: {
        power: 0.35,
        anaerobic: 0.23,
        endurance: 0.15,
        restTime: 20,
        totalReps: 4,
        firstHangTarget: 40,
        targetWeight: 20,
      },
      workout: null,
      isRunning: false,
      isPaused: false,
      currentRep: 0,
      currentTime: 0,
      isResting: false,
      isCountingDown: false,
      countdownTime: 0,
      workoutComplete: false,
      chartData: []
    });
  }
}));