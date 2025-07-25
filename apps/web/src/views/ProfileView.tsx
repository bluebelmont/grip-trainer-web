import React from 'react';
import { useSessionStore } from '../store/sessionStore';
import { useSettingsStore } from '../store/settingsStore';
import { Download, Database, Shield, Settings } from 'lucide-react';

export const ProfileView: React.FC = () => {
  const { sessionHistory } = useSessionStore();
  const { defaultCountdown, updateDefaultCountdown, powerCurve, updatePowerCurveSettings } = useSettingsStore();
  
  const exportData = () => {
    const data = {
      version: '2.0.0',
      exportDate: new Date().toISOString(),
      sessions: sessionHistory
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `big-gains-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  const exportCSV = () => {
    const headers = ['Date', 'Grip Type', 'Hand', 'Max Hang', 'Total Volume', 'Success Rate', 'Weight'];
    const rows = sessionHistory.map(session => [
      new Date(session.date).toLocaleDateString(),
      session.gripType,
      session.hand,
      session.maxHangTime.toFixed(1),
      session.totalVolume.toFixed(1),
      session.successRate.toFixed(0),
      session.parameters.targetWeight
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `big-gains-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  const totalStats = {
    sessions: sessionHistory.length,
    totalVolume: sessionHistory.reduce((sum, s) => sum + s.totalVolume, 0),
    totalReps: sessionHistory.reduce((sum, s) => sum + s.completedReps, 0),
    bestHang: Math.max(...sessionHistory.map(s => s.estimatedOneRM), 0)
  };
  
  return (
    <div className="profile-view">
      <h2>Profile & Data</h2>
      
      <div className="profile-section">
        <h3>Your Statistics</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{totalStats.sessions}</div>
            <div className="stat-label">Total Sessions</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{Math.round(totalStats.totalVolume)}s</div>
            <div className="stat-label">Total Volume</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalStats.totalReps}</div>
            <div className="stat-label">Total Reps</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalStats.bestHang.toFixed(1)}s</div>
            <div className="stat-label">Best Hang</div>
          </div>
        </div>
      </div>
      
      <div className="data-section">
        <h3>Data Management</h3>
        
        <div className="data-info">
          <Database size={24} />
          <div>
            <h4>Your Data</h4>
            <p>All your workout data is stored locally on this device. Sign in to enable cloud sync.</p>
          </div>
        </div>
        
        <div className="export-buttons">
          <button className="export-button" onClick={exportData}>
            <Download size={20} />
            Export JSON
          </button>
          <button className="export-button" onClick={exportCSV}>
            <Download size={20} />
            Export CSV
          </button>
        </div>
      </div>
      
      <div className="privacy-section">
        <h3>Privacy & Security</h3>
        
        <div className="privacy-info">
          <Shield size={24} />
          <div>
            <h4>Your Privacy Matters</h4>
            <ul>
              <li>All data is stored locally by default</li>
              <li>No data is shared without your consent</li>
              <li>Export your data anytime</li>
              <li>Delete your account to remove all data</li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <h3>Settings</h3>
        
        <div className="settings-info">
          <Settings size={24} />
          <div>
            <h4>Timer Settings</h4>
            <div className="setting-item">
              <label>Default Countdown Time (seconds)</label>
              <input
                type="number"
                value={defaultCountdown}
                onChange={(e) => updateDefaultCountdown(parseInt(e.target.value) || 0)}
                min={0}
                max={30}
                step={1}
                className="setting-input"
              />
            </div>
            
            <h4 style={{ marginTop: '1.5rem' }}>Analytics Settings</h4>
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={powerCurve.enabled}
                  onChange={(e) => updatePowerCurveSettings({ enabled: e.target.checked })}
                  style={{ marginRight: '0.5rem' }}
                />
                Enable Force Curve Analysis
              </label>
            </div>
            
            {powerCurve.enabled && (
              <div className="setting-item">
                <label>Sessions Used for Force Curve</label>
                <input
                  type="number"
                  value={powerCurve.sessionsUsed}
                  onChange={(e) => updatePowerCurveSettings({ 
                    sessionsUsed: Math.max(5, Math.min(200, parseInt(e.target.value) || 30))
                  })}
                  min={5}
                  max={200}
                  step={5}
                  className="setting-input"
                />
                <small style={{ display: 'block', marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                  Number of recent sessions to analyze (5-200)
                </small>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="about-section">
        <h3>About</h3>
        <p>
          <strong>B.I.G. Gains</strong><br />
          Algorithmic fingerboard training based on three-component exponential decay model.
        </p>
        <p className="formula">
          Target = firstHang × (0.2e^(-b×i) + 0.2e^(-d×i) + 0.6e^(-g×i))
        </p>
      </div>
    </div>
  );
};