import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Square, SkipForward } from 'lucide-react';
import { useWorkoutStore } from '../store/workoutStore';
import { useSettingsStore } from '../store/settingsStore';
import { useSessionStore } from '../store/sessionStore';
import { WorkoutEditor } from './WorkoutEditor';

interface TimerProps {
  customCountdown?: number;
}

export const Timer: React.FC<TimerProps> = ({ customCountdown }) => {
  const {
    isRunning,
    isPaused,
    currentRep,
    currentTime,
    isResting,
    isCountingDown,
    countdownTime,
    workout,
    parameters,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    stopWorkout,
    recordHang,
    updateCurrentTime,
    setIsResting,
    setIsCountingDown,
    setCountdownTime,
    skipRest,
    initializeWorkout
  } = useWorkoutStore();
  
  const { defaultCountdown } = useSettingsStore();
  const { startRep, endRep, currentSession, endSession, saveSession } = useSessionStore();
  
  const intervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const [showEditor, setShowEditor] = useState(false);
  const [completedSession, setCompletedSession] = useState<typeof currentSession>(null);
  
  
  // Use custom countdown if provided, otherwise use default
  const countdownDuration = customCountdown !== undefined ? customCountdown : defaultCountdown;
  
  const getTargetTime = (): number => {
    if (!workout || currentRep >= parameters.totalReps) return 0;
    return workout.attempted[currentRep] || 0;
  };
  
  const handleHangComplete = () => {
    
    // Record in session FIRST before recording in workout (which might trigger completion)
    if (currentSession && workout) {
      const targetTime = workout.attempted[currentRep] || 0;
      const success = currentTime >= targetTime * 0.9; // Consider 90% or more as success
      endRep(currentTime, success);
    }
    
    // Then record the hang in workout store
    recordHang(currentTime);
  };
  
  // Start a rep when we're not resting and don't have a current rep in session
  useEffect(() => {
    if (isRunning && !isPaused && !isResting && !isCountingDown && currentSession && workout) {
      const sessionState = useSessionStore.getState();
      if (!sessionState.currentRep && currentRep < parameters.totalReps) {
        const targetTime = workout.attempted[currentRep] || 0;
        const targetWeight = currentSession.parameters.targetWeight;
        startRep(currentRep, targetTime, targetWeight);
      }
    }
  }, [isRunning, isPaused, isResting, isCountingDown, currentRep, currentSession, workout, parameters.totalReps, startRep]);
  
  useEffect(() => {
    if (isRunning && !isPaused) {
      if (isCountingDown) {
        // Handle countdown
        if (countdownTime === 0) {
          // Initialize countdown
          setCountdownTime(countdownDuration);
          startTimeRef.current = Date.now();
        }
        
        intervalRef.current = window.setInterval(() => {
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          const remaining = Math.max(0, countdownDuration - elapsed);
          setCountdownTime(remaining);
          
          if (remaining === 0) {
            // Countdown complete, start workout
            setIsCountingDown(false);
            setCountdownTime(0);
            updateCurrentTime(0);
            startTimeRef.current = Date.now();
            // Start the first rep
            if (currentSession && workout) {
              const targetTime = workout.attempted[0] || parameters.firstHangTarget;
              const targetWeight = currentSession.parameters.targetWeight;
              startRep(0, targetTime, targetWeight);
            }
          }
        }, 100);
      } else {
        // Normal workout timer
        startTimeRef.current = Date.now() - currentTime * 1000;
        
        intervalRef.current = window.setInterval(() => {
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          updateCurrentTime(elapsed);
          
          // Check if current phase is complete
          if (isResting && elapsed >= parameters.restTime) {
            // Rest period complete, move to next hang
            setIsResting(false);
            updateCurrentTime(0);
            startTimeRef.current = Date.now();
            // The rep will be started by the useEffect above
          } else if (!isResting && currentRep > 0 && elapsed >= getTargetTime()) {
            // Auto-complete non-first reps when target is reached
            handleHangComplete();
          }
        }, 100);
      }
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, isPaused, isResting, isCountingDown, currentTime, countdownTime, parameters.restTime, countdownDuration, setIsResting, setIsCountingDown, setCountdownTime, updateCurrentTime, currentSession, workout, currentRep, parameters.totalReps, parameters.firstHangTarget, startRep]);
  
  const handleStart = () => {
    startWorkout();
  };
  
  const handlePauseResume = () => {
    if (isPaused) {
      resumeWorkout();
    } else {
      pauseWorkout();
    }
  };
  
  const handleStop = () => {
    stopWorkout();
  };
  
  const formatTime = (seconds: number): string => {
    return seconds.toFixed(1);
  };
  
  const getWorkoutStats = () => {
    if (!workout) return null;
    const stats = workout.stats();
    // Calculate actual volume in seconds (not normalized)
    const actualVolume = workout.hangs.reduce((sum, hang) => sum + hang, 0);
    // Count completed reps (non-zero hangs)
    const completedReps = workout.hangs.filter(hang => hang > 0).length;
    const averageHang = completedReps > 0 ? actualVolume / completedReps : 0;
    
    return {
      max: stats.max,
      power: stats.power,
      anaerobic: stats.anaerobic,
      endurance: stats.endurance,
      volume: stats.volume,
      actualVolume: actualVolume,
      successP: stats.successP,
      successA: stats.successA,
      successEnd: stats.successEnd,
      fails: stats.fails,
      completedReps: completedReps,
      average: averageHang.toFixed(1),
      weight: parameters.targetWeight
    };
  };
  
  const stats = getWorkoutStats();
  const isWorkoutComplete = currentRep >= parameters.totalReps && !isRunning;
  
  // When workout completes, capture the session for editing
  useEffect(() => {
    if (isWorkoutComplete && currentSession && !completedSession && !showEditor) {
      setCompletedSession({ ...currentSession });
      setShowEditor(true);
    }
  }, [isWorkoutComplete, currentSession, completedSession, showEditor]);
  
  const handleSaveEditedWorkout = (editedSession: any) => {
    saveSession(editedSession);
    setShowEditor(false);
    setCompletedSession(null);
  };
  
  const handleCancelEdit = () => {
    // Save without edits
    if (currentSession) {
      endSession();
    }
    setShowEditor(false);
    setCompletedSession(null);
  };
  
  return (
    <div className="timer-container">
      {showEditor && completedSession ? (
        <WorkoutEditor
          session={completedSession}
          onSave={handleSaveEditedWorkout}
          onCancel={handleCancelEdit}
        />
      ) : !isRunning ? (
        <>
          {isWorkoutComplete && !showEditor ? (
            <div className="workout-complete">
              <h2>Workout Complete!</h2>
              <div className="completion-stats">
                <div className="stats-grid">
                  <div className="stat-item">
                    <span className="stat-label">Max</span>
                    <span className="stat-value">{stats?.max}s</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Power</span>
                    <span className="stat-value">{stats?.power}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Anaerobic</span>
                    <span className="stat-value">{stats?.anaerobic}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Endurance</span>
                    <span className="stat-value">{stats?.endurance}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Volume</span>
                    <span className="stat-value">{stats?.volume}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Success P</span>
                    <span className="stat-value">{stats?.successP}%</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Success A</span>
                    <span className="stat-value">{stats?.successA}%</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Success End</span>
                    <span className="stat-value">{stats?.successEnd}%</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Fails</span>
                    <span className="stat-value">{stats?.fails}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Weight</span>
                    <span className="stat-value">{stats?.weight} lbs</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Total Time</span>
                    <span className="stat-value">{stats?.actualVolume}s</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Average</span>
                    <span className="stat-value">{stats?.average}s</span>
                  </div>
                </div>
              </div>
              <button 
                className="start-button"
                onClick={() => {
                  // Reset for new workout
                  stopWorkout();
                  initializeWorkout();
                  setCompletedSession(null);
                }}
              >
                New Workout
              </button>
            </div>
          ) : (
            <>
              <button 
                className="start-button"
                onClick={handleStart}
              >
                Start
              </button>
              {stats && (
                <div className="workout-stats">
                  Volume: {stats.volume}
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <div className="active-timer">
          {isCountingDown ? (
            <>
              <div className="timer-display">
                <div className="current-time countdown">{Math.ceil(countdownTime)}</div>
                <div className="countdown-label">Get Ready</div>
              </div>
              
              <div className="timer-controls">
                <button 
                  className="control-button"
                  onClick={() => {
                    setIsCountingDown(false);
                    setCountdownTime(0);
                  }}
                >
                  Skip Countdown
                </button>
                <button 
                  className="control-button"
                  onClick={handleStop}
                >
                  <Square size={20} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="timer-display">
                {!isResting && currentRep === 0 ? (
                  // First rep - special display
                  <>
                    <div className="current-time">
                      {currentTime <= getTargetTime() ? (
                        // Counting down to target
                        <span>{formatTime(getTargetTime() - currentTime)}s</span>
                      ) : (
                        // Counting up past target
                        <span className="overtime">+{formatTime(currentTime - getTargetTime())}s</span>
                      )}
                    </div>
                    <div className="total-time">Total: {formatTime(currentTime)}s</div>
                    <div className="target-time go-to-failure">GO TO FAILURE!</div>
                  </>
                ) : (
                  // Other reps - normal display
                  <>
                    <div className="current-time">{formatTime(currentTime)}s</div>
                    {!isResting && (
                      <div className="target-time">Target: {getTargetTime()}s</div>
                    )}
                  </>
                )}
              </div>
              
              <div className="timer-info">
                {isResting ? (
                  <div className="rest-indicator">Rest: {formatTime(parameters.restTime - currentTime)}s</div>
                ) : (
                  <div className="rep-indicator">
                    Rep {currentRep + 1} of {parameters.totalReps}
                    {currentRep === 0 && " - Max Effort"}
                  </div>
                )}
              </div>
              
              <div className="timer-controls">
                {!isResting && !isCountingDown && (
                  <button 
                    className="control-button"
                    onClick={handleHangComplete}
                  >
                    {currentRep === 0 ? 'Complete Hang' : 'Early Failure'}
                  </button>
                )}
                {isResting && (
                  <button 
                    className="control-button"
                    onClick={skipRest}
                  >
                    <SkipForward size={20} />
                    Skip Rest
                  </button>
                )}
                <button 
                  className="control-button"
                  onClick={handlePauseResume}
                >
                  {isPaused ? <Play size={20} /> : <Pause size={20} />}
                </button>
                <button 
                  className="control-button"
                  onClick={handleStop}
                >
                  <Square size={20} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};