import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit,
  deleteDoc,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Session, GripType } from '../models/workout';

// Convert Date objects to Firestore Timestamps
const dateToTimestamp = (date: Date | string): Timestamp => {
  if (typeof date === 'string') {
    return Timestamp.fromDate(new Date(date));
  }
  return Timestamp.fromDate(date);
};

// Convert Firestore Timestamps to Date objects
const timestampToDate = (timestamp: Timestamp | Date): Date => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  return timestamp;
};

// Helper to remove undefined values from objects (Firestore doesn't accept undefined)
const removeUndefined = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  if (obj instanceof Date) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefined(item));
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = removeUndefined(value);
      }
    }
    return cleaned;
  }
  return obj;
};

// Session operations
export const sessionService = {
  // Save a session
  async saveSession(userId: string, session: Session) {
    const sessionRef = doc(db, 'users', userId, 'sessions', session.id);
    
    // Clean the session data to remove undefined values
    const cleanedSession = removeUndefined(session);
    
    // Convert dates to timestamps
    const sessionData = {
      ...cleanedSession,
      date: dateToTimestamp(cleanedSession.date),
      startTime: dateToTimestamp(cleanedSession.startTime),
      endTime: dateToTimestamp(cleanedSession.endTime),
      reps: cleanedSession.reps.map((rep: any) => ({
        ...rep,
        startTime: dateToTimestamp(rep.startTime),
        endTime: dateToTimestamp(rep.endTime)
      })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    await setDoc(sessionRef, sessionData);
    return session;
  },

  // Get all sessions for a user
  async getUserSessions(userId: string): Promise<Session[]> {
    try {
      const sessionsRef = collection(db, 'users', userId, 'sessions');
      
      // First check if the collection exists and we have permission
      try {
        const testDoc = doc(sessionsRef, 'test-permission');
        await getDoc(testDoc);
      } catch (permError) {
      }
      
      // Try simple query first
      let snapshot;
      try {
        snapshot = await getDocs(sessionsRef);
      } catch (simpleError) {
        // If simple query fails, it's likely a permission issue
        return [];
      }
      
      // Try ordered query if simple query worked
      try {
        const q = query(sessionsRef, orderBy('date', 'desc'));
        const orderedSnapshot = await getDocs(q);
        snapshot = orderedSnapshot;
      } catch (orderError) {
        // Fall back to unordered results
      }
      
      const sessions = snapshot.docs.map(doc => {
        const data = doc.data();
        
        // Handle both Timestamp and plain objects with seconds/nanoseconds
        const convertDate = (dateField: any) => {
          if (!dateField) {
            return new Date();
          }
          if (dateField instanceof Timestamp) {
            return dateField.toDate();
          } else if (dateField && typeof dateField === 'object' && 'seconds' in dateField) {
            return new Date(dateField.seconds * 1000);
          } else if (dateField instanceof Date) {
            return dateField;
          } else if (typeof dateField === 'string') {
            return new Date(dateField);
          }
          return new Date();
        };
        
        return {
          ...data,
          id: doc.id,
          date: convertDate(data.date),
          startTime: convertDate(data.startTime),
          endTime: convertDate(data.endTime),
          reps: data.reps?.map((rep: any) => ({
            ...rep,
            startTime: convertDate(rep.startTime),
            endTime: convertDate(rep.endTime)
          })) || [],
          stats: data.stats || {
            max: 0,
            power: 0,
            anaerobic: 0,
            endurance: 0,
            volume: 0,
            fails: 0,
            weight: 0
          }
        } as Session;
      });
      
      return sessions;
    } catch (error) {
      console.error('Error getting user sessions:', error);
      if (error instanceof Error) {
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      return []; // Return empty array instead of throwing
    }
  },

  // Get recent sessions
  async getRecentSessions(userId: string, limitCount: number = 10): Promise<Session[]> {
    const sessionsRef = collection(db, 'users', userId, 'sessions');
    const q = query(
      sessionsRef, 
      orderBy('date', 'desc'),
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        date: timestampToDate(data.date),
        startTime: timestampToDate(data.startTime),
        endTime: timestampToDate(data.endTime),
        reps: data.reps?.map((rep: any) => ({
          ...rep,
          startTime: timestampToDate(rep.startTime),
          endTime: timestampToDate(rep.endTime)
        })) || [],
        stats: data.stats || {
          max: 0,
          power: 0,
          anaerobic: 0,
          endurance: 0,
          volume: 0,
          fails: 0,
          weight: 0
        }
      } as Session;
    });
  },

  // Delete a session
  async deleteSession(userId: string, sessionId: string) {
    await deleteDoc(doc(db, 'users', userId, 'sessions', sessionId));
  },
  
  // Delete all sessions for a specific grip type
  async deleteSessionsByGrip(userId: string, gripName: string) {
    const sessionsRef = collection(db, 'users', userId, 'sessions');
    const q = query(sessionsRef);
    const snapshot = await getDocs(q);
    
    const deletionPromises = snapshot.docs
      .filter(doc => doc.data().gripType === gripName)
      .map(doc => deleteDoc(doc.ref));
    
    await Promise.all(deletionPromises);
    return deletionPromises.length;
  },
  
  // Delete all sessions for a user
  async deleteAllSessions(userId: string) {
    const sessionsRef = collection(db, 'users', userId, 'sessions');
    const snapshot = await getDocs(sessionsRef);
    
    const deletionPromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    
    await Promise.all(deletionPromises);
    return deletionPromises.length;
  }
};

// Grip operations
export const gripService = {
  // Save a grip
  async saveGrip(userId: string, grip: GripType) {
    const gripRef = doc(db, 'users', userId, 'grips', grip.id);
    
    // Clean the grip data to remove undefined values
    const cleanedGrip = removeUndefined(grip);
    
    // Convert dates to timestamps
    const gripData = {
      ...cleanedGrip,
      createdAt: cleanedGrip.createdAt ? dateToTimestamp(cleanedGrip.createdAt) : serverTimestamp(),
      lastUsed: cleanedGrip.lastUsed ? dateToTimestamp(cleanedGrip.lastUsed) : null,
      updatedAt: serverTimestamp()
    };
    
    await setDoc(gripRef, gripData);
    return grip;
  },

  // Get all grips for a user
  async getUserGrips(userId: string): Promise<GripType[]> {
    const gripsRef = collection(db, 'users', userId, 'grips');
    const q = query(gripsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt ? timestampToDate(data.createdAt) : new Date(),
        lastUsed: data.lastUsed ? timestampToDate(data.lastUsed) : undefined
      } as GripType;
    });
  },

  // Delete a grip
  async deleteGrip(userId: string, gripId: string) {
    await deleteDoc(doc(db, 'users', userId, 'grips', gripId));
  }
};

// Settings operations
export const settingsService = {
  // Save user settings
  async saveSettings(userId: string, settings: any) {
    const settingsRef = doc(db, 'users', userId, 'settings', 'preferences');
    await setDoc(settingsRef, {
      ...settings,
      updatedAt: serverTimestamp()
    });
  },

  // Get user settings
  async getSettings(userId: string): Promise<any> {
    const settingsRef = doc(db, 'users', userId, 'settings', 'preferences');
    const snapshot = await getDoc(settingsRef);
    
    if (snapshot.exists()) {
      return snapshot.data();
    }
    return null;
  }
};

// Migration helper
export const migrateLocalStorageToFirestore = async (userId: string) => {
  try {
    // Migrate sessions
    const sessionData = localStorage.getItem('workout-session-storage');
    if (sessionData) {
      const { state } = JSON.parse(sessionData);
      if (state?.sessionHistory && state.sessionHistory.length > 0) {
        
        for (const session of state.sessionHistory) {
          await sessionService.saveSession(userId, session);
        }
        
        localStorage.removeItem('workout-session-storage');
      }
    }
    
    // Migrate grips
    const gripData = localStorage.getItem('grip-storage');
    if (gripData) {
      const { state } = JSON.parse(gripData);
      if (state?.grips && state.grips.length > 0) {
        
        for (const grip of state.grips) {
          await gripService.saveGrip(userId, grip);
        }
        
        localStorage.removeItem('grip-storage');
      }
    }
    
    // Migrate settings
    const settingsData = localStorage.getItem('settings-storage');
    if (settingsData) {
      const { state } = JSON.parse(settingsData);
      if (state) {
        await settingsService.saveSettings(userId, state);
        localStorage.removeItem('settings-storage');
      }
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
  }
};