import { create } from 'zustand';
import type { GripType } from '../models/workout';
import { v4 as uuidv4 } from 'uuid';
import { gripService, sessionService } from '../services/firestore';
import { auth } from '../config/firebase';

interface GripState {
  grips: GripType[];
  selectedGripId: string | null;
  selectedGrip: GripType | null;
  isLoadingGrips: boolean;
  
  // Grip management
  addGrip: (grip: Omit<GripType, 'id' | 'createdAt' | 'personalBest' | 'totalSessions' | 'totalVolume'> & { estimatedOneRM?: number }) => Promise<void>;
  updateGrip: (id: string, updates: Partial<GripType>) => Promise<void>;
  deleteGrip: (id: string) => Promise<void>;
  selectGrip: (id: string) => void;
  
  // Parameter updates for selected grip
  updateSelectedGripParameters: (parameters: Partial<GripType['currentParameters']>) => Promise<void>;
  
  // Performance tracking
  updateGripStats: (id: string, stats: {
    totalSessions: number;
    totalReps: number;
    totalVolume: number;
    averageHangTime: number;
    maxHangTime: number;
    successRate: number;
  }) => Promise<void>;
  
  // Load grips from Firestore
  loadUserGrips: () => Promise<void>;
}

export const useGripStore = create<GripState>((set, get) => ({
      grips: [],
      selectedGripId: null,
      selectedGrip: null,
      isLoadingGrips: false,
      
      addGrip: async (gripData) => {
        const user = auth.currentUser;
        if (!user) {
          console.error('No authenticated user');
          return;
        }
        
        const newGrip: GripType = {
          ...gripData,
          id: uuidv4(),
          createdAt: new Date(),
          personalBest: 0,
          totalSessions: 0,
          totalVolume: 0
        };
        
        try {
          await gripService.saveGrip(user.uid, newGrip);
          set((state) => ({
            grips: [...state.grips, newGrip],
            selectedGripId: newGrip.id,
            selectedGrip: newGrip
          }));
        } catch (error) {
          console.error('Failed to add grip:', error);
        }
      },
      
      updateGrip: async (id, updates) => {
        const user = auth.currentUser;
        if (!user) return;
        
        try {
          const grip = get().grips.find(g => g.id === id);
          if (!grip) return;
          
          const updatedGrip = { ...grip, ...updates };
          await gripService.saveGrip(user.uid, updatedGrip);
          
          set((state) => ({
            grips: state.grips.map(g => 
              g.id === id ? updatedGrip : g
            ),
            selectedGrip: state.selectedGripId === id 
              ? updatedGrip
              : state.selectedGrip
          }));
        } catch (error) {
          console.error('Failed to update grip:', error);
        }
      },
      
      deleteGrip: async (id) => {
        const user = auth.currentUser;
        if (!user) return;
        
        try {
          // Find the grip to get its name
          const grip = get().grips.find(g => g.id === id);
          if (!grip) return;
          
          // Delete the grip
          await gripService.deleteGrip(user.uid, id);
          
          // Delete all sessions associated with this grip
          const deletedCount = await sessionService.deleteSessionsByGrip(user.uid, grip.name);
          console.log(`Deleted ${deletedCount} sessions for grip: ${grip.name}`);
          
          set((state) => {
            const newGrips = state.grips.filter(grip => grip.id !== id);
            const wasSelected = state.selectedGripId === id;
            
            return {
              grips: newGrips,
              selectedGripId: wasSelected ? (newGrips[0]?.id || null) : state.selectedGripId,
              selectedGrip: wasSelected ? (newGrips[0] || null) : state.selectedGrip
            };
          });
        } catch (error) {
          console.error('Failed to delete grip:', error);
        }
      },
      
      selectGrip: (id) => {
        const grip = get().grips.find(g => g.id === id);
        if (grip) {
          set({
            selectedGripId: id,
            selectedGrip: grip
          });
          
          // Update last used (async, but don't await)
          get().updateGrip(id, { lastUsed: new Date() });
        }
      },
      
      updateSelectedGripParameters: async (parameters) => {
        const { selectedGripId, selectedGrip } = get();
        if (!selectedGripId || !selectedGrip) return;
        
        const updatedParams = {
          ...selectedGrip.currentParameters,
          ...parameters
        };
        
        await get().updateGrip(selectedGripId, {
          currentParameters: updatedParams
        });
      },
      
      updateGripStats: async (id, stats) => {
        const grip = get().grips.find(g => g.id === id);
        if (!grip) return;
        
        await get().updateGrip(id, {
          personalBest: Math.max(grip.personalBest, stats.maxHangTime),
          totalSessions: grip.totalSessions + stats.totalSessions,
          totalVolume: grip.totalVolume + stats.totalVolume,
          lastUsed: new Date()
        });
      },
      
      loadUserGrips: async () => {
        const user = auth.currentUser;
        if (!user) return;
        
        set({ isLoadingGrips: true });
        
        try {
          const grips = await gripService.getUserGrips(user.uid);
          
          // Restore selected grip if it was previously selected
          const { selectedGripId } = get();
          const selectedGrip = selectedGripId ? grips.find(g => g.id === selectedGripId) : null;
          
          set({ 
            grips,
            selectedGrip: selectedGrip || grips[0] || null,
            selectedGripId: selectedGrip?.id || grips[0]?.id || null,
            isLoadingGrips: false 
          });
        } catch (error) {
          console.error('Failed to load grips:', error);
          set({ isLoadingGrips: false });
        }
      }
    })
);