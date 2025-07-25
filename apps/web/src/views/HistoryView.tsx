import React, { useState } from 'react';
import { useSessionStore } from '../store/sessionStore';
import { ChevronRight, ChevronDown, Clock, Target, AlertCircle, Trash2 } from 'lucide-react';
import type { Session } from '../models/workout';

export const HistoryView: React.FC = () => {
  const { sessionHistory, isLoadingHistory, loadUserSessions, deleteSession, deleteAllSessions } = useSessionStore();
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [deletingSession, setDeletingSession] = useState<string | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  
  // Load sessions when component mounts
  React.useEffect(() => {
    loadUserSessions();
  }, [loadUserSessions]);
  
  
  const formatDate = (date: Date | string) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(dateObj);
  };
  
  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs.toFixed(0)}s`;
  };
  
  const handleDelete = async (sessionId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent expanding/collapsing the session
    
    if (window.confirm('Are you sure you want to delete this session? This cannot be undone.')) {
      setDeletingSession(sessionId);
      try {
        await deleteSession(sessionId);
      } catch (error) {
        console.error('Failed to delete session:', error);
        alert('Failed to delete session. Please try again.');
      }
      setDeletingSession(null);
    }
  };
  
  const handleDeleteAll = async () => {
    const confirmMessage = `Are you sure you want to delete ALL ${sessionHistory.length} sessions? This cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      if (window.confirm('This will permanently delete all your workout history. Are you absolutely sure?')) {
        setIsDeletingAll(true);
        try {
          await deleteAllSessions();
          alert('All sessions have been deleted.');
        } catch (error) {
          console.error('Failed to delete all sessions:', error);
          alert('Failed to delete all sessions. Please try again.');
        }
        setIsDeletingAll(false);
      }
    }
  };
  
  const getSessionTypeIcon = (session: Session) => {
    if (session.sessionType === 'timer') return <Clock size={16} />;
    if (session.sessionType === 'manual') return <AlertCircle size={16} />;
    return <Target size={16} />;
  };
  
  if (isLoadingHistory) {
    return (
      <div className="history-view">
        <h2>Workout History</h2>
        <div className="empty-state">
          <p>Loading your workouts...</p>
        </div>
      </div>
    );
  }
  
  if (sessionHistory.length === 0) {
    return (
      <div className="history-view">
        <h2>Workout History</h2>
        <div className="empty-state">
          <p>No workouts recorded yet.</p>
          <p>Complete a workout or add manual data to see your history.</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="history-view">
      <div className="history-header">
        <h2>Workout History</h2>
        {sessionHistory.length > 0 && (
          <button 
            className="delete-all-button"
            onClick={handleDeleteAll}
            disabled={isDeletingAll}
          >
            <Trash2 size={16} />
            {isDeletingAll ? 'Deleting...' : 'Delete All'}
          </button>
        )}
      </div>
      
      <div className="session-list">
        {sessionHistory.map(session => {
          // Handle old sessions that might have sets array
          const isOldFormat = !session.gripType && (session as any).sets?.length > 0;
          const gripType = isOldFormat ? (session as any).sets[0]?.gripType : session.gripType;
          const hand = isOldFormat ? (session as any).sets[0]?.hand : session.hand;
          const reps = session.reps || [];
          
          return (
          <div key={session.id} className="session-item">
            <div 
              className="session-header"
              onClick={() => setExpandedSession(expandedSession === session.id ? null : session.id)}
            >
              <div className="session-header-left">
                {expandedSession === session.id ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                {getSessionTypeIcon(session)}
                <span className="session-date">{formatDate(session.date)}</span>
              </div>
              
              <div className="session-summary">
                <span className="metric">
                  <strong>{gripType || 'Unknown'}</strong> {hand || ''}
                </span>
                <span className="metric">
                  <strong>{session.completedReps || 0}</strong>/{session.parameters?.totalReps || session.completedReps || 0} reps
                </span>
                <span className="metric">
                  <strong>{formatDuration(session.totalVolume || 0)}</strong> volume
                </span>
                <span className="metric">
                  <strong>{(session.maxHangTime || 0).toFixed(1)}s</strong> max
                </span>
                <span className="metric">
                  <strong>{session.parameters?.targetWeight || 0}lbs</strong>
                </span>
                <span className={`quality-score ${(session.successRate || 0) > 80 ? 'high' : (session.successRate || 0) > 60 ? 'medium' : 'low'}`}>
                  {(session.successRate || 0).toFixed(0)}% success
                </span>
                <button 
                  className={`delete-button ${deletingSession === session.id ? 'deleting' : ''}`}
                  onClick={(e) => handleDelete(session.id, e)}
                  disabled={deletingSession === session.id}
                  title="Delete session"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            
            {expandedSession === session.id && (
              <div className="session-details">
                <div className="session-metadata">
                  <div className="metadata-item">
                    <span className="label">Environment:</span>
                    <span>{session.environmental.timeOfDay}{session.environmental.perceivedReadiness ? `, readiness ${session.environmental.perceivedReadiness}/10` : ''}</span>
                  </div>
                  {session.parameters && (
                    <div className="metadata-item">
                      <span className="label">Parameters:</span>
                      <span>Power: {session.parameters.power.toFixed(2)}, Anaerobic: {session.parameters.anaerobic.toFixed(2)}, Endurance: {session.parameters.endurance.toFixed(2)}</span>
                    </div>
                  )}
                  {session.stats && (
                    <div className="metadata-item">
                      <span className="label">Stats:</span>
                      <span>Max: {session.stats.max}s, Power: {session.stats.power}, Anaerobic: {session.stats.anaerobic}, Endurance: {session.stats.endurance}, Fails: {session.stats.fails}</span>
                    </div>
                  )}
                  {session.notes && (
                    <div className="metadata-item">
                      <span className="label">Notes:</span>
                      <span>{session.notes}</span>
                    </div>
                  )}
                  {session.tags && session.tags.length > 0 && (
                    <div className="metadata-item">
                      <span className="label">Tags:</span>
                      <div className="tags">
                        {session.tags.map(tag => (
                          <span key={tag} className="tag">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="component-success">
                  <div className="success-item">
                    <span>Power (reps 1-2):</span>
                    <strong>{(session.powerSuccess || 0).toFixed(0)}%</strong>
                  </div>
                  <div className="success-item">
                    <span>Anaerobic (reps 3-6):</span>
                    <strong>{(session.anaerobicSuccess || 0).toFixed(0)}%</strong>
                  </div>
                  <div className="success-item">
                    <span>Endurance (reps 7+):</span>
                    <strong>{(session.enduranceSuccess || 0).toFixed(0)}%</strong>
                  </div>
                </div>
                
                <div className="reps-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Rep</th>
                        <th>Target</th>
                        <th>Actual</th>
                        <th>Weight</th>
                        <th>Success</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reps.map(rep => (
                        <tr key={rep.id} className={rep.success ? 'success' : 'failure'}>
                          <td>{rep.repNumber + 1}</td>
                          <td>{rep.targetDuration.toFixed(1)}s</td>
                          <td>{rep.actualDuration.toFixed(1)}s</td>
                          <td>{rep.actualWeight || 0}lbs</td>
                          <td>{rep.success ? '✓' : '✗'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
};