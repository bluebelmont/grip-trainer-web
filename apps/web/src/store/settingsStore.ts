import { create } from 'zustand';
import { settingsService } from '../services/firestore';
import { auth } from '../config/firebase';
import type { PowerCurveSettings } from '../services/powerCurve';
import { DEFAULT_POWER_CURVE_SETTINGS } from '../services/powerCurve';
import type { PowerCurveModel } from '../algorithms/powerCurve';

interface SettingsState {
  // Timer settings
  defaultCountdown: number; // seconds
  isLoadingSettings: boolean;
  
  // Analytics settings
  powerCurve: PowerCurveSettings;
  lastGenerationModel: PowerCurveModel | null;
  
  // Actions
  updateDefaultCountdown: (seconds: number) => Promise<void>;
  updatePowerCurveSettings: (settings: Partial<PowerCurveSettings>) => Promise<void>;
  setLastGenerationModel: (model: PowerCurveModel) => void;
  loadUserSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  // Default settings
  defaultCountdown: 10,
  isLoadingSettings: false,
  powerCurve: DEFAULT_POWER_CURVE_SETTINGS,
  lastGenerationModel: null,
  
  // Actions
  updateDefaultCountdown: async (seconds) => {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      await settingsService.saveSettings(user.uid, { defaultCountdown: seconds });
      set({ defaultCountdown: seconds });
    } catch (error) {
      console.error('Failed to update countdown:', error);
    }
  },
  
  updatePowerCurveSettings: async (newSettings) => {
    const user = auth.currentUser;
    if (!user) return;
    
    const currentSettings = get().powerCurve;
    const updatedSettings = { ...currentSettings, ...newSettings };
    
    try {
      await settingsService.saveSettings(user.uid, { 
        analytics: { 
          powerCurve: updatedSettings 
        } 
      });
      set({ powerCurve: updatedSettings });
    } catch (error) {
      console.error('Failed to update power curve settings:', error);
    }
  },
  
  setLastGenerationModel: (model) => {
    set({ lastGenerationModel: model });
    // Also save to localStorage for persistence
    localStorage.setItem('lastGenerationModel', JSON.stringify(model));
  },
  
  loadUserSettings: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    set({ isLoadingSettings: true });
    
    try {
      const settings = await settingsService.getSettings(user.uid);
      if (settings) {
        set({ 
          defaultCountdown: settings.defaultCountdown || 10,
          powerCurve: settings.analytics?.powerCurve || DEFAULT_POWER_CURVE_SETTINGS,
          isLoadingSettings: false 
        });
      } else {
        // No settings found, save defaults
        await settingsService.saveSettings(user.uid, { 
          defaultCountdown: 10,
          analytics: { powerCurve: DEFAULT_POWER_CURVE_SETTINGS }
        });
        set({ isLoadingSettings: false });
      }
      
      // Also load last generation model from localStorage
      const savedModel = localStorage.getItem('lastGenerationModel');
      if (savedModel) {
        try {
          const model = JSON.parse(savedModel);
          set({ lastGenerationModel: model });
        } catch (e) {
          console.error('Failed to parse saved generation model:', e);
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      set({ isLoadingSettings: false });
    }
  }
}));