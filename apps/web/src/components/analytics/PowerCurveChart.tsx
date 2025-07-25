import React from 'react';
import { ComposedChart, Scatter, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { PowerCurveModel } from '../../algorithms/powerCurve';

interface PowerCurveChartProps {
  model: PowerCurveModel;
  showStats?: boolean;
  showTrueModel?: boolean;
  trueModel?: PowerCurveModel | null;
  showPureFits?: boolean;
  purePowerLaw?: { A: number; B: number } | null;
  pureLinear?: { m: number; c: number } | null;
}

export const PowerCurveChart: React.FC<PowerCurveChartProps> = ({ model, showStats = true, showTrueModel = true, trueModel, showPureFits = false, purePowerLaw, pureLinear }) => {
  // Generate smooth curve for visualization
  const minWeight = Math.min(...model.points.map(p => p.weight));
  const maxWeight = Math.max(...model.points.map(p => p.weight));

  // Create separate datasets for better visualization
  const scatterData = model.points
    .filter(p => p.time > 0) // Only show positive time values
    .map(p => ({
      weight: p.weight,
      actual: p.time
    }));

  // Generate pure power law curve if provided - always show if available
  const purePowerData = purePowerLaw ? 
    Array.from({length: 100}, (_, i) => {
      const w = minWeight * 0.9 + (maxWeight * 1.1 - minWeight * 0.9) * i / 99;
      const t = purePowerLaw.A * Math.pow(w, -purePowerLaw.B);
      return { weight: w, powerLaw: t > 0 ? t : 0 };
    }).filter(p => p.powerLaw > 0 && p.powerLaw < 200) : [];

  // Generate pure linear curve if provided - always show if available
  const pureLinearData = pureLinear ? 
    Array.from({length: 100}, (_, i) => {
      const w = minWeight * 0.9 + (maxWeight * 1.1 - minWeight * 0.9) * i / 99;
      const t = pureLinear.m * w + pureLinear.c;
      return { weight: w, linear: t > 0 ? t : 0 };
    }).filter(p => p.linear > 0 && p.linear < 200) : [];

  // Combine all line data into a single dataset for Recharts
  const combinedLineData: any[] = [];
  const weightPoints = new Set<number>();
  
  // Collect all unique weight points from pure fits only
  purePowerData.forEach(p => weightPoints.add(p.weight));
  pureLinearData.forEach(p => weightPoints.add(p.weight));
  
  // Sort weight points
  const sortedWeights = Array.from(weightPoints).sort((a, b) => a - b);
  
  // Build combined dataset
  sortedWeights.forEach(weight => {
    const point: any = { weight };
    
    // Find power law value
    const power = purePowerData.find(p => Math.abs(p.weight - weight) < 0.1);
    if (power) point.powerLaw = power.powerLaw;
    
    // Find linear value
    const linear = pureLinearData.find(p => Math.abs(p.weight - weight) < 0.1);
    if (linear) point.linear = linear.linear;
    
    combinedLineData.push(point);
  });

  return (
    <div className="power-curve-container">
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={combinedLineData} margin={{ top: 20, right: 20, bottom: 60, left: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis 
            type="number"
            dataKey="weight" 
            stroke="#666"
            domain={[Math.floor(minWeight - 5), Math.ceil(maxWeight + 5)]}
            ticks={Array.from({length: Math.ceil((maxWeight - minWeight) / 10) + 2}, (_, i) => 
              Math.round((Math.floor(minWeight / 10) * 10) + i * 10)
            )}
            label={{ value: 'Weight (lbs)', position: 'insideBottom', offset: -10, style: { fill: '#666' } }}
          />
          <YAxis 
            type="number"
            stroke="#666"
            domain={[0, 'dataMax + 5']}
            tickFormatter={(value) => value >= 0 ? value : ''}
            label={{ value: 'Hold Time (s)', position: 'insideLeft', angle: -90, style: { fill: '#666' } }}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
            labelStyle={{ color: '#999' }}
            formatter={(value: any, name: string) => {
              if (value === null || value === undefined) return null;
              const numValue = typeof value === 'number' ? value : parseFloat(value);
              if (isNaN(numValue)) return null;
              
              if (name === 'actual') return [`${numValue.toFixed(1)}s`, 'Actual Data'];
              if (name === 'powerLaw') return [`${numValue.toFixed(1)}s`, 'Power Law'];
              if (name === 'linear') return [`${numValue.toFixed(1)}s`, 'Linear'];
              return numValue.toFixed(1);
            }}
            labelFormatter={(label) => `Weight: ${label} lbs`}
          />
          
          {/* Pure power law curve */}
          {purePowerLaw && (
            <Line 
              type="monotone" 
              dataKey="powerLaw" 
              stroke="#ef4444" 
              strokeWidth={3}
              strokeDasharray="8 4"
              dot={false}
              name="Power Law"
            />
          )}
          
          {/* Pure linear curve */}
          {pureLinear && (
            <Line 
              type="monotone" 
              dataKey="linear" 
              stroke="#22c55e" 
              strokeWidth={3}
              strokeDasharray="8 4"
              dot={false}
              name="Linear"
            />
          )}
          
          {/* Actual data points */}
          <Scatter 
            data={scatterData}
            dataKey="actual" 
            fill="#f59e0b" 
            name="Actual Data"
            shape="circle"
          />
        </ComposedChart>
      </ResponsiveContainer>


      <style>{`
        .power-curve-container {
          background: #0a0a0a;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
      `}</style>
    </div>
  );
};