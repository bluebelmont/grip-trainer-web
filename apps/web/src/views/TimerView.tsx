import React, { useState, useEffect, useRef } from 'react';
import { WorkoutCurve } from '../components/WorkoutCurve';
import { Timer } from '../components/Timer';
import { ParameterSlider } from '../components/ParameterSlider';
import { NumberInput } from '../components/NumberInput';
import { GripSelector } from '../components/GripSelector';
import { useWorkoutStore } from '../store/workoutStore';
import { useSessionStore } from '../store/sessionStore';
import { useGripStore } from '../store/gripStore';
import { useSettingsStore } from '../store/settingsStore';
import { auth } from '../config/firebase';
import { ChevronDown, ChevronUp } from 'lucide-react';

export const TimerView: React.FC = () => {
  const {
    parameters,
    updateParameter,
    initializeWorkout,
    clearChart,
    resetAll,
    isRunning,
    currentRep,
    workout
  } = useWorkoutStore();
  
  const { currentSession } = useSessionStore();
  const { selectedGrip, updateSelectedGripParameters, updateGripStats } = useGripStore();
  const { defaultCountdown } = useSettingsStore();
  
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [hand, setHand] = useState<'left' | 'right'>('left');
  const [showReadinessPrompt, setShowReadinessPrompt] = useState(false);
  const [perceivedReadiness, setPerceivedReadiness] = useState<number | undefined>(undefined);
  const [customCountdown, setCustomCountdown] = useState<number | null>(null);
  
  // Initialize workout and sync with selected grip
  useEffect(() => {
    if (selectedGrip) {
      // Update workout parameters with grip's saved parameters
      Object.entries(selectedGrip.currentParameters).forEach(([key, value]) => {
        if (key === 'firstHangTarget' || key === 'restTime' || key === 'totalReps' || key === 'power' || key === 'anaerobic' || key === 'endurance' || key === 'targetWeight') {
          updateParameter(key, value);
        }
      });
    }
    initializeWorkout();
  }, [selectedGrip?.id]); // Only re-run when grip selection changes, not on every store update
  
  // Start session tracking when workout begins
  const hasStartedSession = useRef(false);
  
  useEffect(() => {
    
    // Get fresh store state to avoid stale closures
    const sessionStore = useSessionStore.getState();
    const currentSessionNow = sessionStore.currentSession;
    
    if (isRunning && !currentSessionNow && selectedGrip && !hasStartedSession.current) {
      hasStartedSession.current = true;
      
      // Get user ID from auth
      const user = auth.currentUser;
      if (!user) {
        return;
      }
      
      // Use store methods directly to avoid closure issues
      sessionStore.startSession(
        user.uid, 
        selectedGrip.name, 
        hand, 
        parameters,
        { perceivedReadiness }
      );
    }
    
    // Reset flag when workout stops
    if (!isRunning) {
      hasStartedSession.current = false;
    }
  }, [isRunning, selectedGrip?.id, hand, perceivedReadiness, parameters.totalReps]); // Only essential deps
  
  // Save parameter changes to selected grip
  const handleParameterChange = async (param: string, value: number) => {
    if (param === 'firstHangTarget' || param === 'restTime' || param === 'totalReps' || param === 'power' || param === 'anaerobic' || param === 'endurance' || param === 'targetWeight') {
      updateParameter(param, value);
    }
    if (selectedGrip) {
      // Don't await this - update UI immediately and save in background
      updateSelectedGripParameters({ [param]: value });
    }
  };
  
  // Handle workout completion when workoutComplete flag is set
  const workoutComplete = useWorkoutStore(state => state.workoutComplete);
  const [hasEndedWorkout, setHasEndedWorkout] = useState(false);
  
  useEffect(() => {
    
    if (workoutComplete && !hasEndedWorkout && workout) {
      setHasEndedWorkout(true);
      
      // Use a small delay to ensure the last rep has been recorded
      setTimeout(() => {
        // Get fresh session state from the store
        const sessionStore = useSessionStore.getState();
        
        if (sessionStore.currentSession) {
          // Auto-save the session with structured stats instead of notes
          sessionStore.endSession();
          
          // Update grip stats if grip is selected
          if (selectedGrip) {
            const totalHangs = workout.hangs.filter(h => h > 0).length;
            const successfulHangs = workout.hangs.filter((h, i) => h >= workout.attempted[i]).length;
            const successRate = totalHangs > 0 ? (successfulHangs / totalHangs) * 100 : 0;
            
            updateGripStats(selectedGrip.id, {
              totalSessions: 1,
              totalReps: totalHangs,
              totalVolume: workout.hangs.reduce((sum, h) => sum + h, 0),
              averageHangTime: totalHangs > 0 ? workout.hangs.reduce((sum, h) => sum + h, 0) / totalHangs : 0,
              maxHangTime: Math.max(...workout.hangs),
              successRate: successRate
            });
          }
          
        }
      }, 100); // Small delay to ensure last rep is recorded
    }
  }, [workoutComplete, hasEndedWorkout, workout, parameters.targetWeight, selectedGrip, updateGripStats]);
  
  // Reset the hasEndedWorkout flag when starting a new workout
  useEffect(() => {
    if (isRunning) {
      setHasEndedWorkout(false);
    }
  }, [isRunning]);
  
  
  return (
    <div className="timer-view">
      {!selectedGrip ? (
        <GripSelector />
      ) : (
        <>
          <div className="session-info">
            {!isRunning && (
              <>
                <GripSelector />
            
            <div className="hand-selection">
              <label>Hand</label>
              <div className="hand-buttons">
                <button 
                  className={`hand-btn ${hand === 'left' ? 'active' : ''}`}
                  onClick={() => setHand('left')}
                >
                  Left
                </button>
                <button 
                  className={`hand-btn ${hand === 'right' ? 'active' : ''}`}
                  onClick={() => setHand('right')}
                >
                  Right
                </button>
              </div>
            </div>
            
            <div className="readiness-selection">
              {!showReadinessPrompt ? (
                <button 
                  className="readiness-prompt-btn"
                  onClick={() => setShowReadinessPrompt(true)}
                >
                  How are you feeling physically? (optional)
                </button>
              ) : (
                <>
                  <label>Rate your physical readiness ({perceivedReadiness || 5}/10)</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={perceivedReadiness || 5}
                    onChange={(e) => setPerceivedReadiness(parseInt(e.target.value))}
                    className="readiness-slider"
                  />
                  <button 
                    className="readiness-clear-btn"
                    onClick={() => {
                      setPerceivedReadiness(undefined);
                      setShowReadinessPrompt(false);
                    }}
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </>
        )}
        
        {isRunning && currentSession && (
          <div className="live-stats">
            <div className="stat">
              <span className="stat-label">Grip</span>
              <span className="stat-value">{currentSession.gripType}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Rep</span>
              <span className="stat-value">{currentRep + 1}/{parameters.totalReps}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Volume</span>
              <span className="stat-value">{currentSession.totalVolume.toFixed(1)}s</span>
            </div>
            <div className="stat">
              <span className="stat-label">Success</span>
              <span className="stat-value">{currentSession.successRate.toFixed(0)}%</span>
            </div>
          </div>
        )}
      </div>
      
      <WorkoutCurve />
      
      <Timer customCountdown={customCountdown || undefined} />
      
      <div className="controls">
        <NumberInput
          label="First Hang Target"
          value={parameters.firstHangTarget}
          onChange={(value) => handleParameterChange('firstHangTarget', value)}
          min={1}
          max={120}
        />
        
        <NumberInput
          label="Rest"
          value={parameters.restTime}
          onChange={(value) => handleParameterChange('restTime', value)}
          min={5}
          max={120}
          step={5}
        />
        
        <NumberInput
          label="Target Weight (lbs)"
          value={parameters.targetWeight}
          onChange={(value) => handleParameterChange('targetWeight', value)}
          min={0}
          max={300}
          step={5}
        />
        
        <NumberInput
          label="Countdown (seconds)"
          value={customCountdown !== null ? customCountdown : defaultCountdown}
          onChange={(value) => setCustomCountdown(value)}
          min={0}
          max={30}
          step={1}
        />
        
        <ParameterSlider
          label="Power"
          value={parameters.power}
          onChange={(value) => handleParameterChange('power', value)}
        />
        
        <ParameterSlider
          label="Power-Endurance"
          value={parameters.anaerobic}
          onChange={(value) => handleParameterChange('anaerobic', value)}
        />
        
        <ParameterSlider
          label="Endurance"
          value={parameters.endurance}
          onChange={(value) => handleParameterChange('endurance', value)}
        />
        
        <ParameterSlider
          label="Reps"
          value={parameters.totalReps}
          onChange={(value) => handleParameterChange('totalReps', Math.round(value))}
          min={1}
          max={20}
          step={1}
          leftLabel=""
          rightLabel=""
        />
        
        <button 
          className="advanced-toggle"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
          {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        
        {showAdvanced && (
          <div className="advanced-settings">
            <div className="info-text">
              <strong>Algorithm Details:</strong>
              <br />
              Target = firstHang × (0.2e^(-b×i) + 0.2e^(-d×i) + 0.6e^(-g×i))
              <br />
              Where b, d, g are derived from your parameters.
            </div>
          </div>
        )}
        
        <div className="action-buttons">
          <button className="action-button" onClick={clearChart}>
            Clear Chart
          </button>
          <button className="action-button" onClick={resetAll}>
            Reset All
          </button>
        </div>
      </div>
        </>
      )}
    </div>
  );
};