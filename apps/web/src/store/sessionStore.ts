import { create } from 'zustand';
import type { Session, Rep } from '../models/workout';
import { v4 as uuidv4 } from 'uuid';
import { sessionService } from '../services/firestore';
import { auth } from '../config/firebase';

interface SessionState {
  // Current session being recorded
  currentSession: Session | null;
  currentRep: Rep | null;
  
  // Session management
  startSession: (
    userId: string,
    gripType: string,
    hand: 'left' | 'right',
    parameters: Session['parameters'],
    environmental?: Partial<Session['environmental']>
  ) => void;
  startRep: (repNumber: number, targetDuration: number, targetWeight: number) => void;
  endRep: (actualDuration: number, success: boolean) => void;
  endSession: (notes?: string, tags?: string[]) => void;
  
  // Data entry helpers
  recordFailure: (failurePoint: number, failureType: Rep['failureType']) => void;
  skipRest: () => void;
  
  // Manual entry
  addQuickEntry: (entry: {
    gripType: string;
    hand: 'left' | 'right';
    maxHangTime: number;
    weight?: number;
    notes?: string;
    date?: Date;
  }) => Session;
  
  // Session history
  sessionHistory: Session[];
  isLoadingHistory: boolean;
  
  // Actions
  saveSession: (session: Session) => void;
  loadUserSessions: () => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  deleteAllSessions: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  currentSession: null,
  currentRep: null,
  sessionHistory: [],
  isLoadingHistory: false,
  
  startSession: (userId, gripType, hand, parameters, environmental) => {
    const now = new Date();
    const timeOfDay = (() => {
      const hour = now.getHours();
      if (hour < 6) return 'night';
      if (hour < 12) return 'morning';
      if (hour < 18) return 'afternoon';
      if (hour < 22) return 'evening';
      return 'night';
    })() as Session['environmental']['timeOfDay'];
    
    const session: Session = {
      id: uuidv4(),
      userId,
      date: now,
      sessionType: 'timer',
      dataSource: {
        app: 'mobetas',
        version: '2.0.0'
      },
      environmental: {
        timeOfDay,
        daysSinceLastSession: 0, // TODO: Calculate from history
        ...environmental
      },
      
      // Grip Configuration
      gripType,
      hand,
      
      // Algorithm Parameters
      parameters,
      
      // Computed Coefficients (will be calculated later)
      coefficients: {
        a: 0.2,
        b: 0,
        c: 0.2,
        d: 0,
        f: 0.6,
        g: 0
      },
      factors: [],
      
      // Session Metrics (to be updated as workout progresses)
      completedReps: 0,
      totalVolume: 0,
      totalWorkTime: 0,
      maxHangTime: 0,
      estimatedOneRM: 0,
      sessionIntensity: 0,
      successRate: 0,
      powerSuccess: 0,
      anaerobicSuccess: 0,
      enduranceSuccess: 0,
      
      // Performance Stats
      stats: {
        max: 0,
        power: 0,
        anaerobic: 0,
        endurance: 0,
        volume: 0,
        fails: 0,
        weight: parameters.targetWeight
      },
      
      // Timing
      startTime: now,
      endTime: now,
      totalDuration: 0,
      
      // Reps Array
      reps: [],
      
      // Quality Flags
      isComplete: false,
      hasAllExpectedData: true,
      dataQualityScore: 1.0
    };
    
    set({ currentSession: session });
  },
  
  
  startRep: (repNumber, targetDuration, targetWeight) => {
    const { currentSession } = get();
    if (!currentSession) {
      return;
    }
    
    const rep: Rep = {
      id: uuidv4(),
      repNumber,
      targetDuration,
      actualDuration: 0,
      targetWeight,
      actualWeight: targetWeight,
      startTime: new Date(),
      endTime: new Date(),
      success: false,
      restDuration: currentSession.parameters.restTime
    };
    
    set({ currentRep: rep });
  },
  
  endRep: (actualDuration, success) => {
    const { currentRep, currentSession } = get();
    if (!currentRep || !currentSession) {
      return;
    }
    
    const updatedRep: Rep = {
      ...currentRep,
      actualDuration,
      success,
      endTime: new Date()
    };
    
    const updatedSession = {
      ...currentSession,
      reps: [...currentSession.reps, updatedRep],
      completedReps: currentSession.completedReps + 1,
      totalVolume: currentSession.totalVolume + actualDuration,
      maxHangTime: Math.max(currentSession.maxHangTime, actualDuration)
    };
    
    set({ 
      currentRep: null,
      currentSession: updatedSession 
    });
  },
  
  
  endSession: (notes, tags) => {
    const { currentSession } = get();
    if (!currentSession) return;
    
    // Calculate success rates
    const powerReps = currentSession.reps.filter(r => r.repNumber <= 1);
    const anaerobicReps = currentSession.reps.filter(r => r.repNumber >= 2 && r.repNumber <= 5);
    const enduranceReps = currentSession.reps.filter(r => r.repNumber >= 6);
    
    const calculateSuccessRate = (reps: Rep[]) => {
      if (reps.length === 0) return 100;
      return (reps.filter(r => r.success).length / reps.length) * 100;
    };
    
    // Calculate performance stats
    const stats = {
      max: currentSession.maxHangTime,
      power: powerReps.length > 0 ? Math.max(...powerReps.map(r => r.actualDuration)) : 0,
      anaerobic: anaerobicReps.length > 0 ? Math.max(...anaerobicReps.map(r => r.actualDuration)) : 0,
      endurance: enduranceReps.length > 0 ? Math.max(...enduranceReps.map(r => r.actualDuration)) : 0,
      volume: currentSession.totalVolume,
      fails: currentSession.reps.filter(r => !r.success).length,
      weight: currentSession.parameters.targetWeight
    };
    
    const endTime = new Date();
    const totalDuration = (endTime.getTime() - currentSession.startTime.getTime()) / 1000;
    
    const completedSession: Session = {
      ...currentSession,
      notes,
      tags,
      endTime,
      totalDuration,
      totalWorkTime: currentSession.totalVolume,
      sessionIntensity: currentSession.estimatedOneRM > 0 ? currentSession.totalVolume / currentSession.estimatedOneRM : 0,
      successRate: calculateSuccessRate(currentSession.reps),
      powerSuccess: calculateSuccessRate(powerReps),
      anaerobicSuccess: calculateSuccessRate(anaerobicReps),
      enduranceSuccess: calculateSuccessRate(enduranceReps),
      stats,
      isComplete: true
    };
    
    get().saveSession(completedSession);
    
    set({ currentSession: null });
  },
  
  recordFailure: (failurePoint, failureType) => {
    const { currentRep } = get();
    if (!currentRep) return;
    
    set({
      currentRep: {
        ...currentRep,
        failurePoint,
        failureType
      }
    });
  },
  
  skipRest: () => {
    const { currentRep } = get();
    if (!currentRep) return;
    
    set({
      currentRep: {
        ...currentRep,
        restSkipped: true
      }
    });
  },
  
  addQuickEntry: (entry) => {
    const user = auth.currentUser;
    if (!user) {
      console.error('No authenticated user for quick entry');
      return null as any;
    }
    
    const sessionDate = entry.date || new Date();
    const session: Session = {
      id: uuidv4(),
      userId: user.uid,
      date: sessionDate,
      sessionType: 'manual',
      dataSource: {
        app: 'mobetas',
        version: '2.0.0'
      },
      environmental: {
        timeOfDay: 'morning',
        daysSinceLastSession: 0
      },
      
      // Grip Configuration
      gripType: entry.gripType,
      hand: entry.hand,
      
      // Algorithm Parameters
      parameters: {
        power: 0.35,
        anaerobic: 0.23,
        endurance: 0.15,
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
      startTime: sessionDate,
      endTime: sessionDate,
      totalDuration: entry.maxHangTime,
      
      // Reps
      reps: [{
        id: uuidv4(),
        repNumber: 0,
        targetDuration: entry.maxHangTime,
        actualDuration: entry.maxHangTime,
        targetWeight: entry.weight || 0,
        actualWeight: entry.weight || 0,
        startTime: sessionDate,
        endTime: sessionDate,
        success: true,
        restDuration: 0
      }],
      
      notes: entry.notes,
      isComplete: true,
      hasAllExpectedData: false,
      dataQualityScore: 0.3
    };
    
    get().saveSession(session);
    return session;
  },
  
  saveSession: async (session) => {
    
    // Validate session data before saving
    const validateSession = (s: Session) => {
      const undefinedFields: string[] = [];
      const checkObject = (obj: any, path: string) => {
        for (const [key, value] of Object.entries(obj)) {
          if (value === undefined) {
            undefinedFields.push(`${path}.${key}`);
          } else if (value && typeof value === 'object' && !(value instanceof Date)) {
            if (Array.isArray(value)) {
              value.forEach((item, index) => {
                if (typeof item === 'object') {
                  checkObject(item, `${path}.${key}[${index}]`);
                }
              });
            } else {
              checkObject(value, `${path}.${key}`);
            }
          }
        }
      };
      checkObject(s, 'session');
      return undefinedFields;
    };
    
    const undefinedFields = validateSession(session);
    if (undefinedFields.length > 0) {
    }
    
    // Save to Firestore if user is authenticated
    const user = auth.currentUser;
    if (user) {
      try {
        await sessionService.saveSession(user.uid, session);
        console.log('✅ Session saved to Firestore successfully');
        
        // Update local state
        set((state) => {
          const newHistory = [...state.sessionHistory, session];
          return { sessionHistory: newHistory };
        });
      } catch (error) {
        console.error('Failed to save session to Firestore:', error);
        console.error('Session data that failed:', JSON.stringify(session, null, 2));
      }
    } else {
    }
  },
  
  loadUserSessions: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    set({ isLoadingHistory: true });
    
    try {
      const sessions = await sessionService.getUserSessions(user.uid);
      set({ sessionHistory: sessions, isLoadingHistory: false });
    } catch (error) {
      console.error('Failed to load sessions:', error);
      set({ isLoadingHistory: false });
    }
  },
  
  deleteSession: async (sessionId) => {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      await sessionService.deleteSession(user.uid, sessionId);
      set((state) => ({
        sessionHistory: state.sessionHistory.filter(s => s.id !== sessionId)
      }));
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  },
  
  deleteAllSessions: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      const deletedCount = await sessionService.deleteAllSessions(user.uid);
      console.log(`Deleted ${deletedCount} sessions`);
      set({ sessionHistory: [] });
    } catch (error) {
      console.error('Failed to delete all sessions:', error);
    }
  }
}));