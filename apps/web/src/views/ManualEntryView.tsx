import React, { useState } from 'react';
import { useSessionStore } from '../store/sessionStore';
import { useGripStore } from '../store/gripStore';
import { useSettingsStore } from '../store/settingsStore';
import { Calendar } from '../components/Calendar';
import { Save, Upload, Activity } from 'lucide-react';
import { auth } from '../config/firebase';
import { generateSessionHistory, generateUniformTestData, DEFAULT_POWER_CURVE } from '../services/sessionGenerator';
import type { TestDataGenerationParams } from '../services/sessionGenerator';
import type { PowerCurveModel } from '../algorithms/powerCurve';
import { generateCurvePoints } from '../algorithms/powerCurve';
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { Session } from '../models/workout';

export const ManualEntryView: React.FC = () => {
  const { addQuickEntry, saveSession } = useSessionStore();
  const { grips, selectedGrip } = useGripStore();
  const { setLastGenerationModel } = useSettingsStore();
  
  const [entryType, setEntryType] = useState<'quick' | 'import' | 'test'>('quick');
  
  // Quick entry state
  const [quickData, setQuickData] = useState({
    gripType: selectedGrip?.name || grips[0]?.name || '',
    hand: 'left' as 'left' | 'right',
    date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
    maxHangTime: 10,
    weight: 0,
    notes: ''
  });
  
  // Import state
  const [importText, setImportText] = useState('');
  
  // Test data generation state
  const [testParams, setTestParams] = useState<TestDataGenerationParams>({
    numPoints: 100,
    minWeight: 20,
    maxWeight: 150,
    noiseLevel: 0.1,
    repsPerWeight: 1
  });
  
  // Custom force curve parameters
  const [customCurve, setCustomCurve] = useState<PowerCurveModel>({
    ...DEFAULT_POWER_CURVE,
    fittedAt: new Date()
  });
  
  const handleQuickSave = () => {
    if (!quickData.gripType) {
      alert('Please select a grip type first');
      return;
    }
    
    addQuickEntry({
      gripType: quickData.gripType,
      hand: quickData.hand,
      maxHangTime: quickData.maxHangTime,
      weight: quickData.weight,
      notes: quickData.notes,
      date: new Date(quickData.date)
    });
    
    // Reset form but keep grip and hand selection
    setQuickData({
      ...quickData,
      maxHangTime: 10,
      weight: 0,
      notes: '',
      date: new Date().toISOString().split('T')[0]
    });
    
    alert('Max hang recorded successfully!');
  };
  
  const generateFakeData = async () => {
    if (!selectedGrip) {
      alert('Please select a grip type first');
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      alert('Please log in first');
      return;
    }
    
    // Use the default force curve model for consistency
    const powerCurveModel = DEFAULT_POWER_CURVE;
    
    // Generate 50 sessions over 100 days with weights from 20-150 lbs
    const sessions = generateSessionHistory(
      user.uid,
      50,  // 50 sessions for good coverage
      new Date(Date.now() - 100 * 24 * 60 * 60 * 1000), // 100 days ago
      powerCurveModel
    );
    
    // Save all sessions
    let sessionsCreated = 0;
    for (const session of sessions) {
      // Override grip type with the selected grip
      session.gripType = selectedGrip.name;
      await saveSession(session);
      sessionsCreated++;
    }
    
    alert(`Generated ${sessionsCreated} training sessions for ${selectedGrip.name} using force curve model.\n\nWeight range: 20-150 lbs\nBreakpoint: 100 lbs`);
  };
  
  const generateTestData = async () => {
    if (!selectedGrip) {
      alert('Please select a grip type first');
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      alert('Please log in first');
      return;
    }
    
    // Generate test data with specified parameters
    const sessions = generateUniformTestData(
      user.uid,
      selectedGrip.name,
      {
        ...testParams,
        powerCurveModel: customCurve
      }
    );
    
    // Save all sessions
    let sessionsCreated = 0;
    for (const session of sessions) {
      await saveSession(session);
      sessionsCreated++;
    }
    
    // Save the generation model for display in analytics
    setLastGenerationModel(customCurve);
    
    alert(`Generated ${sessionsCreated} test sessions with ${testParams.numPoints} data points.\n\nWeight range: ${testParams.minWeight}-${testParams.maxWeight} lbs\nNoise level: ${(testParams.noiseLevel * 100).toFixed(0)}%\n\nForce curve parameters:\nA=${customCurve.A}s, B=${customCurve.B.toFixed(3)}, m=${customCurve.m.toFixed(3)}, τ=${customCurve.tau}lbs`);
  };
  
  const loadBluesRealData = async () => {
    if (!selectedGrip) {
      alert('Please select a grip type first');
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      alert('Please log in first');
      return;
    }
    
    // Blue's real data points
    const realDataPoints = [
      // 2025-07-05
      { date: '2025-07-05', hand: 'right', weight: 45, time: '1:15' },
      { date: '2025-07-05', hand: 'right', weight: 70, time: '0:48' },
      { date: '2025-07-05', hand: 'right', weight: 90, time: '0:17' },
      { date: '2025-07-05', hand: 'left', weight: 45, time: '1:40' },
      { date: '2025-07-05', hand: 'left', weight: 70, time: '1:05' },
      { date: '2025-07-05', hand: 'left', weight: 90, time: '0:25' },
      // 2025-07-09
      { date: '2025-07-09', hand: 'right', weight: 30, time: '2:00' },
      { date: '2025-07-09', hand: 'right', weight: 110, time: '0:10' },
      { date: '2025-07-09', hand: 'left', weight: 30, time: '2:10' },
      { date: '2025-07-09', hand: 'left', weight: 110, time: '0:14' },
      // 2025-07-17
      { date: '2025-07-17', hand: 'left', weight: 80, time: '0:51' },
      { date: '2025-07-17', hand: 'right', weight: 80, time: '0:50' },
      { date: '2025-07-17', hand: 'left', weight: 147, time: '0:01' },
      { date: '2025-07-17', hand: 'right', weight: 145, time: '0:01' }
    ];
    
    // Convert time strings to seconds
    const parseTime = (timeStr: string): number => {
      const [minutes, seconds] = timeStr.split(':').map(Number);
      return minutes * 60 + seconds;
    };
    
    // Create sessions from real data
    let sessionsCreated = 0;
    
    for (let i = 0; i < realDataPoints.length; i++) {
      const point = realDataPoints[i];
      const holdTime = parseTime(point.time);
      const sessionDate = new Date(point.date + 'T12:00:00'); // Use actual date at noon
      
      // Create a minimal session with just this data point
      const session: Session = {
        id: `real-data-${i}`,
        userId: user.uid,
        date: sessionDate,
        sessionType: 'timer',
        dataSource: {
          app: 'mobetas',
          version: '2.0.0'
        },
        environmental: {
          timeOfDay: i % 2 === 0 ? 'morning' : 'evening',
          daysSinceLastSession: 1,
          perceivedReadiness: 8
        },
        gripType: selectedGrip.name,
        hand: point.hand as 'left' | 'right',
        parameters: {
          power: 1.0,
          anaerobic: 0,
          endurance: 0,
          firstHangTarget: holdTime,
          restTime: 120,
          totalReps: 1,
          targetWeight: point.weight
        },
        coefficients: { a: 0.2, b: 0.08, c: 0.2, d: 0.15, f: 0.6, g: 0.3 },
        factors: [1],
        completedReps: 1,
        totalVolume: holdTime,
        totalWorkTime: holdTime,
        maxHangTime: holdTime,
        estimatedOneRM: holdTime,
        sessionIntensity: 100,
        successRate: 100,
        powerSuccess: 100,
        anaerobicSuccess: 100,
        enduranceSuccess: 100,
        stats: {
          max: holdTime,
          power: holdTime,
          anaerobic: 0,
          endurance: 0,
          volume: holdTime,
          fails: 0,
          weight: point.weight
        },
        startTime: sessionDate,
        endTime: new Date(sessionDate.getTime() + holdTime * 1000),
        totalDuration: holdTime,
        reps: [{
          id: `${i}-0`,
          repNumber: 0,
          targetDuration: holdTime,
          actualDuration: holdTime,
          targetWeight: point.weight,
          actualWeight: point.weight,
          startTime: sessionDate,
          endTime: new Date(sessionDate.getTime() + holdTime * 1000),
          success: true,
          restDuration: 0
        }],
        isComplete: true,
        hasAllExpectedData: true,
        dataQualityScore: 1.0
      };
      
      await saveSession(session);
      sessionsCreated++;
    }
    
    alert(`Loaded ${sessionsCreated} real data points for ${selectedGrip.name}.\n\nData includes both left and right hand measurements across weights from 30-147 lbs on dates from July 5-17, 2025.`);
  };
  
  return (
    <div className="manual-entry-view">
      <h2>Add Training Data</h2>
      
      <div className="entry-type-selector">
        <button 
          className={`type-btn ${entryType === 'quick' ? 'active' : ''}`}
          onClick={() => setEntryType('quick')}
        >
          <Save size={20} />
          Quick Entry
        </button>
        <button 
          className={`type-btn ${entryType === 'import' ? 'active' : ''}`}
          onClick={() => setEntryType('import')}
        >
          <Upload size={20} />
          Import Data
        </button>
        <button 
          className={`type-btn ${entryType === 'test' ? 'active' : ''}`}
          onClick={() => setEntryType('test')}
        >
          <Activity size={20} />
          Test Data
        </button>
      </div>
      
      {entryType === 'quick' && (
        <div className="quick-entry-form">
          <h3>Record a Max Hang</h3>
          <p className="help-text">
            Add historical max hangs to bootstrap your training curves.
          </p>
          
          <div className="form-group">
            <label>Grip Type</label>
            {grips.length === 0 ? (
              <p className="help-text">No grips added yet. Go to Timer tab to add grips.</p>
            ) : (
              <select 
                value={quickData.gripType}
                onChange={(e) => setQuickData({...quickData, gripType: e.target.value})}
              >
                {grips.map(grip => (
                  <option key={grip.id} value={grip.name}>{grip.name}</option>
                ))}
              </select>
            )}
          </div>
          
          <div className="form-group">
            <label>Hand</label>
            <div className="hand-buttons">
              <button 
                className={`hand-btn ${quickData.hand === 'left' ? 'active' : ''}`}
                onClick={() => setQuickData({...quickData, hand: 'left'})}
              >
                Left
              </button>
              <button 
                className={`hand-btn ${quickData.hand === 'right' ? 'active' : ''}`}
                onClick={() => setQuickData({...quickData, hand: 'right'})}
              >
                Right
              </button>
            </div>
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <Calendar
              value={quickData.date}
              onChange={(date) => setQuickData({...quickData, date})}
              maxDate={new Date().toISOString().split('T')[0]}
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>Max Hang Time (seconds)</label>
              <input
                type="number"
                value={quickData.maxHangTime}
                onChange={(e) => setQuickData({...quickData, maxHangTime: parseFloat(e.target.value) || 0})}
                min={1}
                max={120}
                step={0.1}
              />
            </div>
            
            <div className="form-group">
              <label>Weight (lbs)</label>
              <input
                type="number"
                value={quickData.weight}
                onChange={(e) => setQuickData({...quickData, weight: parseFloat(e.target.value) || 0})}
                min={0}
                max={300}
                step={0.5}
              />
            </div>
          </div>
          
          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea
              value={quickData.notes}
              onChange={(e) => setQuickData({...quickData, notes: e.target.value})}
              placeholder="e.g., Morning session, felt strong"
              rows={3}
            />
          </div>
          
          <button 
            className="save-button" 
            onClick={handleQuickSave}
            disabled={grips.length === 0}
          >
            <Save size={20} />
            Save Max Hang
          </button>
          
          {/* Development helper buttons */}
          <button
            className="generate-fake-data-btn"
            onClick={generateFakeData}
            disabled={!selectedGrip}
            style={{ marginTop: '2rem' }}
          >
            Generate 50 Sessions (Force Curve Model)
          </button>
          
          <button
            className="generate-fake-data-btn"
            onClick={loadBluesRealData}
            disabled={!selectedGrip}
            style={{ marginTop: '1rem' }}
          >
            Load Blue's Real Data
          </button>
        </div>
      )}
      
      {entryType === 'import' && (
        <div className="import-form">
          <h3>Import Training Data</h3>
          <p className="help-text">
            Paste CSV or JSON data from other apps or spreadsheets.
          </p>
          
          <div className="form-group">
            <label>Data Format</label>
            <select>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
              <option value="beastmaker">Beastmaker Export</option>
              <option value="crimpd">Crimpd Export</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Paste your data here</label>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="date,grip_type,hand,max_hang,weight,notes
2024-01-15,20mm Edge,left,15.5,0,Morning session
2024-01-16,2-Finger Pocket,right,12.3,5,Felt strong"
              rows={10}
            />
          </div>
          
          <div className="import-preview">
            <h4>Preview</h4>
            <p className="preview-text">
              {importText ? `${importText.split('\n').length} rows detected` : 'Paste data to see preview'}
            </p>
          </div>
          
          <button className="import-button" disabled={!importText}>
            <Upload size={20} />
            Import Data
          </button>
        </div>
      )}
      
      {entryType === 'test' && (
        <div className="test-data-form">
          <h3>Generate Test Data</h3>
          <p className="help-text">
            Generate uniformly sampled data points for testing the force curve fitting algorithm.
          </p>
          
          <div className="form-group">
            <label>Number of Data Points</label>
            <input
              type="number"
              value={testParams.numPoints}
              onChange={(e) => setTestParams({...testParams, numPoints: parseInt(e.target.value) || 1})}
              min={10}
              max={1000}
              step={10}
            />
            <small>Total number of weight/time data points to generate</small>
          </div>
          
          <div className="form-group">
            <label>Weight Range (lbs)</label>
            <div className="range-inputs">
              <input
                type="number"
                value={testParams.minWeight}
                onChange={(e) => setTestParams({...testParams, minWeight: Math.max(1, parseInt(e.target.value) || 1)})}
                min={1}
                max={300}
                step={5}
                placeholder="Min"
              />
              <span>to</span>
              <input
                type="number"
                value={testParams.maxWeight}
                onChange={(e) => setTestParams({...testParams, maxWeight: parseInt(e.target.value) || 0})}
                min={0}
                max={300}
                step={5}
                placeholder="Max"
              />
            </div>
            <small>Weights will be uniformly distributed across this range (min must be ≥ 1 for power law)</small>
          </div>
          
          <div className="form-group">
            <label>Noise Level ({(testParams.noiseLevel * 100).toFixed(0)}%)</label>
            <input
              type="range"
              value={testParams.noiseLevel}
              onChange={(e) => setTestParams({...testParams, noiseLevel: parseFloat(e.target.value)})}
              min={0}
              max={0.5}
              step={0.01}
              style={{ width: '100%' }}
            />
            <small>0% = perfect data, 50% = ±50% random variation</small>
          </div>
          
          <div className="form-group">
            <label>Reps per Weight</label>
            <input
              type="number"
              value={testParams.repsPerWeight}
              onChange={(e) => setTestParams({...testParams, repsPerWeight: parseInt(e.target.value) || 1})}
              min={1}
              max={10}
              step={1}
            />
            <small>Number of repetitions at each weight (for multiple samples)</small>
          </div>
          
          <div className="curve-parameters">
            <div className="curve-header">
              <h4>Force Curve Parameters</h4>
              <button
                type="button"
                className="reset-params-btn"
                onClick={() => {
                  const resetCurve = {...DEFAULT_POWER_CURVE, fittedAt: new Date()};
                  resetCurve.c = resetCurve.A * Math.pow(resetCurve.tau, -resetCurve.B) - resetCurve.m * resetCurve.tau;
                  setCustomCurve(resetCurve);
                }}
              >
                Reset to Default
              </button>
            </div>
            
            <div className="param-inputs">
              <div className="param-group">
                <label>A (amplitude)</label>
                <input
                  type="number"
                  value={customCurve.A}
                  onChange={(e) => {
                    const A = parseFloat(e.target.value) || 0;
                    const c = A * Math.pow(customCurve.tau, -customCurve.B) - customCurve.m * customCurve.tau;
                    setCustomCurve({...customCurve, A, c});
                  }}
                  min={0}
                  max={500}
                  step={10}
                />
                <small>Amplitude coefficient for power law</small>
              </div>
              
              <div className="param-group">
                <label>B (power exponent)</label>
                <input
                  type="number"
                  value={customCurve.B}
                  onChange={(e) => {
                    const B = parseFloat(e.target.value) || 0;
                    const c = customCurve.A * Math.pow(customCurve.tau, -B) - customCurve.m * customCurve.tau;
                    setCustomCurve({...customCurve, B, c});
                  }}
                  min={0}
                  max={3}
                  step={0.1}
                />
                <small>Power law exponent (higher = steeper decay)</small>
              </div>
              
              <div className="param-group">
                <label>m (linear slope)</label>
                <input
                  type="number"
                  value={customCurve.m}
                  onChange={(e) => {
                    const m = parseFloat(e.target.value) || 0;
                    const c = customCurve.A * Math.pow(customCurve.tau, -customCurve.B) - m * customCurve.tau;
                    setCustomCurve({...customCurve, m, c});
                  }}
                  min={-1}
                  max={0}
                  step={0.01}
                />
                <small>Seconds drop per pound (negative)</small>
              </div>
              
              <div className="param-group">
                <label>τ (breakpoint)</label>
                <input
                  type="number"
                  value={customCurve.tau}
                  onChange={(e) => {
                    const tau = parseFloat(e.target.value) || 0;
                    const c = customCurve.A * Math.pow(tau, -customCurve.B) - customCurve.m * tau;
                    setCustomCurve({...customCurve, tau, c});
                  }}
                  min={0}
                  max={200}
                  step={5}
                />
                <small>Transition weight (lbs)</small>
              </div>
            </div>
            
            <div className="curve-preview">
              <h5>Preview</h5>
              <ResponsiveContainer width="100%" height={200}>
                <ComposedChart 
                  data={generateCurvePoints(customCurve, testParams.minWeight, testParams.maxWeight, 100)}
                  margin={{ top: 10, right: 10, bottom: 30, left: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis 
                    dataKey="weight" 
                    stroke="#666"
                    label={{ value: 'Weight (lbs)', position: 'insideBottom', offset: -5, style: { fill: '#666' } }}
                  />
                  <YAxis 
                    stroke="#666"
                    label={{ value: 'Hold Time (s)', position: 'insideLeft', angle: -90, style: { fill: '#666' } }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                    formatter={(value: any) => `${value.toFixed(1)}s`}
                    labelFormatter={(label) => `${label} lbs`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="time" 
                    stroke="#67e8f9" 
                    strokeWidth={2}
                    dot={false}
                    name="Hold Time"
                  />
                </ComposedChart>
              </ResponsiveContainer>
              <div className="derived-values">
                <span>c = {customCurve.c.toFixed(2)}</span>
                <span>1RM ≈ {customCurve.m < 0 ? (-customCurve.c / customCurve.m).toFixed(0) : 'N/A'} lbs</span>
              </div>
            </div>
          </div>
          
          <button 
            className="generate-test-data-btn"
            onClick={generateTestData}
            disabled={!selectedGrip}
          >
            <Activity size={20} />
            Generate Test Data
          </button>
        </div>
      )}
    </div>
  );
};