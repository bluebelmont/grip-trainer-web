import React, { useMemo, useEffect, useState } from 'react';
import { BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useSessionStore } from '../store/sessionStore';
import { Activity } from 'lucide-react';
import type { PowerCurveModel } from '../algorithms/powerCurve';
import { PowerCurveChart } from '../components/analytics/PowerCurveChart';
import { calculate1RMFromPowerCurve } from '../algorithms/powerCurve';
import { computePowerCurve, loadPowerCurveModel } from '../services/powerCurve';
import { auth } from '../config/firebase';
import { useSettingsStore } from '../store/settingsStore';
import { useGripStore } from '../store/gripStore';

export const AnalyticsView: React.FC = () => {
  const { sessionHistory } = useSessionStore();
  const { powerCurve: powerCurveSettings, lastGenerationModel } = useSettingsStore();
  const { grips, selectedGrip } = useGripStore();
  const [powerCurveModel, setPowerCurveModel] = useState<PowerCurveModel | null>(null);
  const [isLoadingPowerCurve, setIsLoadingPowerCurve] = useState(false);
  const [selectedHand, setSelectedHand] = useState<'left' | 'right'>('left');
  
  // Load power curve when sessions change
  useEffect(() => {
    const loadPowerCurve = async () => {
      const user = auth.currentUser;
      if (!user || sessionHistory.length === 0) return;
      
      setIsLoadingPowerCurve(true);
      try {
        // First try to load cached model
        const cached = await loadPowerCurveModel(user.uid);
        if (cached) {
          setPowerCurveModel(cached);
        }
        
        // Then compute fresh model
        const model = await computePowerCurve(
          user.uid, 
          sessionHistory, 
          powerCurveSettings, 
          selectedGrip || undefined,
          selectedHand
        );
        if (model) {
          setPowerCurveModel(model);
        }
      } catch (error) {
        console.error('Failed to load power curve:', error);
      } finally {
        setIsLoadingPowerCurve(false);
      }
    };
    
    loadPowerCurve();
  }, [sessionHistory, powerCurveSettings, selectedGrip, selectedHand]);
  
  // Calculate weight vs hold time data
  const weightVsTimeData = useMemo(() => {
    const dataPoints: { weight: number; time: number; grip: string; hand: string }[] = [];
    
    sessionHistory.forEach(session => {
      // Filter by selected grip and hand
      if (selectedGrip && session.gripType !== selectedGrip.name) return;
      if (session.hand !== selectedHand) return;
      
      session.reps.forEach(rep => {
        if (rep.success) {
          dataPoints.push({
            weight: rep.actualWeight || 0,
            time: rep.actualDuration,
            grip: session.gripType,
            hand: session.hand
          });
        }
      });
    });
    
    // Log max values for debugging
    if (dataPoints.length > 0) {
      const maxTime = Math.max(...dataPoints.map(p => p.time));
      const minTime = Math.min(...dataPoints.map(p => p.time));
      console.log('Weight vs Time data range:', { 
        points: dataPoints.length, 
        timeRange: [minTime.toFixed(1), maxTime.toFixed(1)]
      });
    }
    
    return dataPoints;
  }, [sessionHistory, selectedGrip, selectedHand]);
  
  // Calculate success rates by parameter
  const successByParam = useMemo(() => {
    const data: { power: any[], anaerobic: any[], endurance: any[] } = {
      power: [],
      anaerobic: [],
      endurance: []
    };
    
    sessionHistory.forEach(session => {
      // Filter by selected grip and hand
      if (selectedGrip && session.gripType !== selectedGrip.name) return;
      if (session.hand !== selectedHand) return;
      
      data.power.push({ x: session.parameters.power, y: session.powerSuccess });
      data.anaerobic.push({ x: session.parameters.anaerobic, y: session.anaerobicSuccess });
      data.endurance.push({ x: session.parameters.endurance, y: session.enduranceSuccess });
    });
    
    return data;
  }, [sessionHistory, selectedGrip, selectedHand]);
  
  // Volume distribution
  const volumeByGrip = useMemo(() => {
    const gripVolumes: { [key: string]: number } = {};
    
    sessionHistory.forEach(session => {
      // Filter by selected hand only (we want to show all grips)
      if (session.hand !== selectedHand) return;
      
      if (!gripVolumes[session.gripType]) gripVolumes[session.gripType] = 0;
      gripVolumes[session.gripType] += session.totalVolume;
    });
    
    return Object.entries(gripVolumes)
      .map(([grip, volume]) => ({
        grip,
        volume: Math.round(volume)
      }))
      .sort((a, b) => b.volume - a.volume);
  }, [sessionHistory, selectedHand]);
  
  // Recent performance summary
  const recentStats = useMemo(() => {
    const recent = sessionHistory.slice(-5);
    if (recent.length === 0) return null;
    
    const avgVolume = recent.reduce((sum, s) => sum + s.totalVolume, 0) / recent.length;
    const avgIntensity = recent.reduce((sum, s) => sum + s.sessionIntensity, 0) / recent.length;
    const avgReadiness = recent.reduce((sum, s) => sum + (s.environmental.perceivedReadiness || 5), 0) / recent.length;
    
    return {
      sessions: recent.length,
      avgVolume,
      avgIntensity,
      avgReadiness
    };
  }, [sessionHistory]);
  
  
  if (sessionHistory.length === 0) {
    return (
      <div className="analytics-view">
        <h2>Analytics</h2>
        <div className="empty-state">
          <p>No data to analyze yet.</p>
          <p>Complete some workouts to see your analytics.</p>
        </div>
      </div>
    );
  }
  
  // Calculate 1RM from power curve if available
  const oneRM = powerCurveModel ? calculate1RMFromPowerCurve(powerCurveModel) : null;
  
  return (
    <div className="analytics-view">
      <h2>Performance Analytics</h2>
      
      {/* Grip and Hand Selector */}
      <div className="analytics-filters">
        <div className="filter-group">
          <label>Grip Type</label>
          <select 
            value={selectedGrip?.id || ''} 
            onChange={(e) => {
              const grip = grips.find(g => g.id === e.target.value);
              if (grip) {
                const { selectGrip } = useGripStore.getState();
                selectGrip(grip.id);
              }
            }}
          >
            <option value="">All Grips</option>
            {grips.map(grip => (
              <option key={grip.id} value={grip.id}>{grip.name}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Hand</label>
          <div className="hand-toggle">
            <button 
              className={`hand-btn ${selectedHand === 'left' ? 'active' : ''}`}
              onClick={() => setSelectedHand('left')}
            >
              Left
            </button>
            <button 
              className={`hand-btn ${selectedHand === 'right' ? 'active' : ''}`}
              onClick={() => setSelectedHand('right')}
            >
              Right
            </button>
          </div>
        </div>
      </div>
      
      {recentStats && (
        <div className="summary-cards">
          <div className="summary-card">
            <h3>Recent Activity</h3>
            <div className="stat-row">
              <span>Sessions (last 5)</span>
              <strong>{recentStats.sessions}</strong>
            </div>
            <div className="stat-row">
              <span>Avg Volume</span>
              <strong>{recentStats.avgVolume.toFixed(0)}s</strong>
            </div>
            <div className="stat-row">
              <span>Avg Intensity</span>
              <strong>{recentStats.avgIntensity.toFixed(0)}%</strong>
            </div>
            <div className="stat-row">
              <span>Avg Readiness</span>
              <strong>{recentStats.avgReadiness.toFixed(1)}/10</strong>
            </div>
          </div>
          
          <div className="summary-card">
            <h3>Estimated 1RM</h3>
            {oneRM ? (
              <>
                <div className="one-rm-value">
                  {oneRM.toFixed(0)} lbs
                </div>
                <div className="one-rm-note">
                  Based on force curve linear projection
                </div>
                {selectedGrip?.estimatedOneRM && (
                  <div className="one-rm-comparison">
                    <span className="comparison-label">Your estimate:</span>
                    <span className="comparison-value">{selectedGrip.estimatedOneRM} lbs</span>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state-small">
                <p>Need force curve data</p>
                {selectedGrip?.estimatedOneRM && (
                  <div className="one-rm-comparison">
                    <span className="comparison-label">Your estimate:</span>
                    <span className="comparison-value">{selectedGrip.estimatedOneRM} lbs</span>
                  </div>
                )}
              </div>
            )}
          </div>
          
          {powerCurveSettings.enabled && (
            <div className="summary-card">
              <h3>Force Curve</h3>
              {isLoadingPowerCurve ? (
              <div className="loading-state">
                <Activity className="spin" size={24} />
                <span>Analyzing data...</span>
              </div>
            ) : powerCurveModel ? (
              <>
                <div className="stat-row">
                  <span>Model Fit (R²)</span>
                  <strong>{(powerCurveModel.r2 * 100).toFixed(0)}%</strong>
                </div>
                <div className="stat-row">
                  <span>Breakpoint</span>
                  <strong>{powerCurveModel.tau.toFixed(0)} lbs</strong>
                </div>
                <div className="stat-row">
                  <span>Data Points</span>
                  <strong>{powerCurveModel.points.length}</strong>
                </div>
              </>
            ) : (
              <div className="empty-state-small">
                <p>Need more weighted sessions</p>
              </div>
            )}
            </div>
          )}
        </div>
      )}
      
      {/* Force Curve Chart */}
      {powerCurveSettings.enabled && powerCurveModel && (
        <>
          <PowerCurveChart 
            model={powerCurveModel} 
            showStats={false} 
            trueModel={null}
            showTrueModel={false}
            showPureFits={true}
            purePowerLaw={powerCurveModel.purePowerLaw}
            pureLinear={powerCurveModel.pureLinear}
          />
        </>
      )}
      
      <div className="charts-grid">
        <div className="chart-container">
          <h3>Weight vs Hold Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                type="number" 
                dataKey="weight" 
                name="Weight (lbs)" 
                stroke="#666"
                domain={[0, 'dataMax + 10']}
              />
              <YAxis 
                type="number" 
                dataKey="time" 
                name="Hold Time (s)" 
                stroke="#666"
                domain={[0, 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                labelStyle={{ color: '#999' }}
                formatter={(value: number, name: string) => {
                  if (name === 'weight') return `${value} lbs`;
                  if (name === 'time') return `${value.toFixed(1)}s`;
                  return value;
                }}
              />
              <Scatter 
                name="Hold Times" 
                data={weightVsTimeData} 
                fill="#67e8f9"
              >
                {weightVsTimeData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill="#67e8f9" />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        
        <div className="chart-container">
          <h3>Volume by Grip Type</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={volumeByGrip}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="grip" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                labelStyle={{ color: '#999' }}
              />
              <Bar dataKey="volume" fill="#67e8f9" name="Volume (s)">
                {volumeByGrip.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={`hsl(${index * 60 + 180}, 70%, 50%)`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="chart-container">
          <h3>Force Success vs Parameter</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name="Force Parameter" 
                stroke="#666"
                domain={[0, 1]}
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name="Success %" 
                stroke="#666"
                domain={[0, 100]}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                labelStyle={{ color: '#999' }}
                formatter={(value: number) => `${value.toFixed(0)}%`}
              />
              <Scatter 
                name="Force Success" 
                data={successByParam.power} 
                fill="#ef4444"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        
        <div className="chart-container">
          <h3>Endurance Success vs Parameter</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name="Endurance Parameter" 
                stroke="#666"
                domain={[0, 1]}
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name="Success %" 
                stroke="#666"
                domain={[0, 100]}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                labelStyle={{ color: '#999' }}
                formatter={(value: number) => `${value.toFixed(0)}%`}
              />
              <Scatter 
                name="Endurance Success" 
                data={successByParam.endurance} 
                fill="#22c55e"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      <div className="insights">
        <h3>Insights</h3>
        <ul>
          <li>Your best grip type for volume is <strong>{volumeByGrip[0]?.grip || 'N/A'}</strong></li>
          <li>Average success rate across all workouts: <strong>
            {(sessionHistory.reduce((sum, s) => sum + s.successRate, 0) / sessionHistory.length).toFixed(0)}%
          </strong></li>
          <li>Most productive time of day: <strong>
            {sessionHistory.reduce((acc, s) => {
              acc[s.environmental.timeOfDay] = (acc[s.environmental.timeOfDay] || 0) + 1;
              return acc;
            }, {} as Record<string, number>).morning > 0 ? 'Morning' : 'Evening'}
          </strong></li>
        </ul>
      </div>
      
      <style>{`
        .one-rm-comparison {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #333;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 14px;
        }
        
        .comparison-label {
          color: #999;
        }
        
        .comparison-value {
          color: #67e8f9;
          font-weight: 600;
        }
        
        .analytics-filters {
          display: flex;
          gap: 20px;
          margin-bottom: 20px;
          padding: 20px;
          background: #0a0a0a;
          border-radius: 8px;
          border: 1px solid #333;
        }
        
        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .filter-group label {
          font-size: 14px;
          color: #999;
        }
        
        .filter-group select {
          padding: 8px 12px;
          background: #1a1a1a;
          border: 1px solid #333;
          border-radius: 4px;
          color: #fff;
          font-size: 14px;
        }
        
        .hand-toggle {
          display: flex;
          gap: 4px;
        }
        
        .hand-btn {
          padding: 8px 16px;
          background: #1a1a1a;
          border: 1px solid #333;
          border-radius: 4px;
          color: #999;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 14px;
        }
        
        .hand-btn.active {
          background: #67e8f9;
          color: #000;
          border-color: #67e8f9;
        }
        
        .hand-btn:hover:not(.active) {
          border-color: #666;
          color: #fff;
        }
      `}</style>
    </div>
  );
};