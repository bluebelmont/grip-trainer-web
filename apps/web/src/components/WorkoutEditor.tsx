import React, { useState } from 'react';
import type { Session, Rep } from '../models/workout';
import { Save, X } from 'lucide-react';

interface WorkoutEditorProps {
  session: Session;
  onSave: (editedSession: Session) => void;
  onCancel: () => void;
}

export const WorkoutEditor: React.FC<WorkoutEditorProps> = ({ session, onSave, onCancel }) => {
  const [editedReps, setEditedReps] = useState<Rep[]>([...session.reps]);
  const [notes, setNotes] = useState(session.notes || '');
  const [tags, setTags] = useState<string[]>(session.tags || []);
  const [tagInput, setTagInput] = useState('');

  const handleRepTimeChange = (repIndex: number, newTime: number) => {
    const updatedReps = [...editedReps];
    updatedReps[repIndex] = {
      ...updatedReps[repIndex],
      actualDuration: newTime,
      success: newTime >= updatedReps[repIndex].targetDuration * 0.9
    };
    setEditedReps(updatedReps);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSave = () => {
    // Recalculate session metrics based on edited reps
    const totalVolume = editedReps.reduce((sum, rep) => sum + rep.actualDuration, 0);
    const maxHangTime = Math.max(...editedReps.map(rep => rep.actualDuration));
    const successfulReps = editedReps.filter(rep => rep.success).length;
    const successRate = (successfulReps / editedReps.length) * 100;

    // Calculate component success rates
    const powerReps = editedReps.filter(r => r.repNumber <= 1);
    const anaerobicReps = editedReps.filter(r => r.repNumber >= 2 && r.repNumber <= 5);
    const enduranceReps = editedReps.filter(r => r.repNumber >= 6);

    const calculateSuccessRate = (reps: Rep[]) => {
      if (reps.length === 0) return 100;
      return (reps.filter(r => r.success).length / reps.length) * 100;
    };

    // Update stats
    const stats = {
      max: maxHangTime,
      power: powerReps.length > 0 ? Math.max(...powerReps.map(r => r.actualDuration)) : 0,
      anaerobic: anaerobicReps.length > 0 ? Math.max(...anaerobicReps.map(r => r.actualDuration)) : 0,
      endurance: enduranceReps.length > 0 ? Math.max(...enduranceReps.map(r => r.actualDuration)) : 0,
      volume: totalVolume,
      fails: editedReps.filter(r => !r.success).length,
      weight: session.parameters.targetWeight
    };

    const editedSession: Session = {
      ...session,
      reps: editedReps,
      notes,
      tags: tags.length > 0 ? tags : undefined,
      totalVolume,
      maxHangTime,
      completedReps: editedReps.length,
      estimatedOneRM: maxHangTime,
      successRate,
      powerSuccess: calculateSuccessRate(powerReps),
      anaerobicSuccess: calculateSuccessRate(anaerobicReps),
      enduranceSuccess: calculateSuccessRate(enduranceReps),
      stats,
      totalWorkTime: totalVolume,
      sessionIntensity: maxHangTime > 0 ? totalVolume / maxHangTime : 0
    };

    onSave(editedSession);
  };

  return (
    <div className="workout-editor">
      <div className="editor-header">
        <h2>Review Your Workout</h2>
        <div className="editor-actions">
          <button className="cancel-btn" onClick={onCancel}>
            <X size={20} />
            Cancel
          </button>
          <button className="save-btn" onClick={handleSave}>
            <Save size={20} />
            Save Workout
          </button>
        </div>
      </div>

      <div className="editor-content">
        <div className="session-summary">
          <div className="summary-item">
            <span className="label">Grip:</span>
            <span className="value">{session.gripType} ({session.hand})</span>
          </div>
          <div className="summary-item">
            <span className="label">Weight:</span>
            <span className="value">{session.parameters.targetWeight} lbs</span>
          </div>
          <div className="summary-item">
            <span className="label">Current Volume:</span>
            <span className="value">{editedReps.reduce((sum, rep) => sum + rep.actualDuration, 0).toFixed(1)}s</span>
          </div>
          <div className="summary-item">
            <span className="label">Max Hang:</span>
            <span className="value">{Math.max(...editedReps.map(rep => rep.actualDuration)).toFixed(1)}s</span>
          </div>
        </div>

        <div className="reps-editor">
          <h3>Edit Rep Times</h3>
          <div className="reps-list">
            {editedReps.map((rep, index) => (
              <div key={rep.id} className={`rep-item ${rep.success ? 'success' : 'failure'}`}>
                <span className="rep-number">Rep {rep.repNumber + 1}</span>
                <div className="rep-times">
                  <div className="time-input">
                    <label>Target:</label>
                    <span>{rep.targetDuration.toFixed(1)}s</span>
                  </div>
                  <div className="time-input">
                    <label>Actual:</label>
                    <input
                      type="number"
                      value={rep.actualDuration}
                      onChange={(e) => handleRepTimeChange(index, parseFloat(e.target.value) || 0)}
                      step="0.1"
                      min="0"
                      className="time-edit"
                    />
                    <span>s</span>
                  </div>
                  <span className={`rep-status ${rep.success ? 'success' : 'failure'}`}>
                    {rep.success ? '✓' : '✗'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="notes-editor">
          <h3>Workout Notes</h3>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes about your workout, how you felt, conditions, etc..."
            rows={4}
            className="notes-textarea"
          />
        </div>

        <div className="tags-editor">
          <h3>Tags</h3>
          <div className="tag-input-container">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
              placeholder="Add a tag..."
              className="tag-input"
            />
            <button onClick={handleAddTag} className="add-tag-btn">Add</button>
          </div>
          <div className="tags-list">
            {tags.map(tag => (
              <span key={tag} className="tag">
                {tag}
                <button onClick={() => handleRemoveTag(tag)} className="remove-tag">×</button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};