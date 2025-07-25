import React, { useState } from 'react';
import { useGripStore } from '../store/gripStore';
import { useWorkoutStore } from '../store/workoutStore';
import { Plus, Grip, X, Check } from 'lucide-react';

export const GripSelector: React.FC = () => {
  const { grips, selectedGrip, selectGrip, addGrip, deleteGrip, isLoadingGrips } = useGripStore();
  const { parameters: defaultParams } = useWorkoutStore();
  const [showAddForm, setShowAddForm] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newGrip, setNewGrip] = useState({
    name: '',
    description: '',
    estimatedOneRM: ''
  });
  
  const handleAddGrip = async () => {
    if (!newGrip.name.trim() || isAdding) return;
    
    setIsAdding(true);
    try {
      await addGrip({
        name: newGrip.name,
        description: newGrip.description,
        estimatedOneRM: newGrip.estimatedOneRM ? parseFloat(newGrip.estimatedOneRM) : undefined,
        currentParameters: {
          power: defaultParams.power,
          anaerobic: defaultParams.anaerobic,
          endurance: defaultParams.endurance,
          firstHangTarget: defaultParams.firstHangTarget,
          targetWeight: defaultParams.targetWeight,
          restTime: defaultParams.restTime,
          totalReps: defaultParams.totalReps
        }
      });
      
      setNewGrip({
        name: '',
        description: '',
        estimatedOneRM: ''
      });
      setShowAddForm(false);
    } finally {
      setIsAdding(false);
    }
  };
  
  if (isLoadingGrips) {
    return (
      <div className="grip-selector">
        <p>Loading grips...</p>
      </div>
    );
  }
  
  if (grips.length === 0 || showAddForm) {
    return (
      <div className="grip-selector">
        <h3>Add Your First Grip</h3>
        <p className="help-text">
          Add the grip types you train on. Each grip will track its own progress and parameters.
        </p>
        
        <div className="add-grip-form">
          <div className="form-group">
            <label>Grip Name</label>
            <input
              type="text"
              value={newGrip.name}
              onChange={(e) => setNewGrip({ ...newGrip, name: e.target.value })}
              placeholder="e.g., 20mm Edge, 2-Finger Pocket, Middle Crimp"
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label>Description (optional)</label>
            <input
              type="text"
              value={newGrip.description}
              onChange={(e) => setNewGrip({ ...newGrip, description: e.target.value })}
              placeholder="e.g., Main hangboard edge, gym board pocket"
            />
          </div>
          
          <div className="form-group">
            <label>Estimated 1RM (optional)</label>
            <input
              type="number"
              value={newGrip.estimatedOneRM}
              onChange={(e) => setNewGrip({ ...newGrip, estimatedOneRM: e.target.value })}
              placeholder="e.g., 150"
              min="0"
              step="5"
            />
            <small>Maximum weight you can hold for 1-2 seconds (lbs)</small>
          </div>
          
          <div className="form-actions">
            {grips.length > 0 && (
              <button 
                className="cancel-button"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
            )}
            <button 
              className="save-button"
              onClick={handleAddGrip}
              disabled={!newGrip.name.trim() || isAdding}
            >
              <Check size={16} />
              {isAdding ? 'Adding...' : 'Add Grip'}
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="grip-selector">
      <div className="grip-header">
        <h3>Select Grip Type</h3>
        <button 
          className="add-grip-button"
          onClick={() => setShowAddForm(true)}
        >
          <Plus size={16} />
          Add New
        </button>
      </div>
      
      <div className="grip-list">
        {grips.map(grip => (
          <div 
            key={grip.id}
            className={`grip-item ${selectedGrip?.id === grip.id ? 'selected' : ''}`}
            onClick={() => selectGrip(grip.id)}
          >
            <div className="grip-icon">
              <Grip size={24} />
            </div>
            
            <div className="grip-info">
              <div className="grip-name">{grip.name}</div>
              <div className="grip-details">
                {grip.personalBest > 0 && `Best: ${grip.personalBest.toFixed(1)}s`}
                {grip.totalSessions > 0 && ` • ${grip.totalSessions} sessions`}
              </div>
            </div>
            
            {selectedGrip?.id === grip.id && (
              <Check className="selected-icon" size={20} />
            )}
            
            <button
              className="delete-grip"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Delete "${grip.name}"?`)) {
                  deleteGrip(grip.id);
                }
              }}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
      
      {selectedGrip && (
        <div className="selected-grip-info">
          <p>Training: <strong>{selectedGrip.name}</strong></p>
          {selectedGrip.totalSessions > 0 && (
            <p className="grip-stats">
              {selectedGrip.totalSessions} sessions • 
              {Math.round(selectedGrip.totalVolume)}s total volume
            </p>
          )}
        </div>
      )}
    </div>
  );
};