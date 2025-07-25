import React from 'react';
import { Line, XAxis, YAxis, ResponsiveContainer, Scatter, ComposedChart } from 'recharts';
import { useWorkoutStore } from '../store/workoutStore';


export const WorkoutCurve: React.FC = () => {
  const { chartData, parameters } = useWorkoutStore();
  
  // Transform data for both original and adjusted target lines
  const displayData = chartData.map(point => ({
    ...point,
    // Original target based on initial firstHangTarget
    originalValue: parameters.firstHangTarget * point.factor,
    // Adjusted target after first hang (or original if not yet adjusted)
    displayValue: point.target !== undefined 
      ? point.target 
      : parameters.firstHangTarget * point.factor,
    actualValue: point.actual
  }));
  
  // Calculate Y-axis domain based on all values
  const allValues = displayData.flatMap(d => [
    d.originalValue || 0, 
    d.displayValue || 0, 
    d.actualValue || 0
  ]);
  const maxValue = Math.max(...allValues, parameters.firstHangTarget * 1.2);
  
  return (
    <div className="workout-curve">
      <h2 className="curve-title">Plan Workout</h2>
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart 
          data={displayData} 
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          <XAxis 
            dataKey="rep" 
            stroke="#666"
            axisLine={{ stroke: '#333' }}
            tick={{ fill: '#666', fontSize: 14 }}
            label={{ value: 'Rep', position: 'insideBottom', offset: -10, fill: '#666' }}
          />
          <YAxis 
            stroke="#666"
            axisLine={{ stroke: '#333' }}
            tick={{ fill: '#666', fontSize: 14 }}
            domain={[0, maxValue]}
            label={{ value: 'Time (s)', angle: -90, position: 'insideLeft', fill: '#666' }}
          />
          {/* Original target line (dashed) */}
          <Line 
            type="monotone" 
            dataKey="originalValue" 
            stroke="#67e8f9"
            strokeWidth={2}
            strokeDasharray="5 5"
            opacity={0.5}
            dot={false}
            name="Original Target"
            animationDuration={0}
            isAnimationActive={false}
          />
          {/* Adjusted target line (solid) */}
          <Line 
            type="monotone" 
            dataKey="displayValue" 
            stroke="#67e8f9"
            strokeWidth={3}
            dot={false}
            name="Adjusted Target"
            animationDuration={500}
            isAnimationActive={true}
          />
          {/* Actual hang times */}
          <Scatter
            dataKey="actualValue"
            fill="#ef4444"
            name="Actual"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};