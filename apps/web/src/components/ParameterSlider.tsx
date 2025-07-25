import React from 'react';

interface ParameterSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  leftLabel?: string;
  rightLabel?: string;
}

export const ParameterSlider: React.FC<ParameterSliderProps> = ({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  leftLabel = 'Easier',
  rightLabel = 'Harder'
}) => {
  return (
    <div className="parameter-slider">
      <div className="slider-header">
        {leftLabel && <span className="slider-label-left">&lt;-- {leftLabel}</span>}
        <span className="slider-label-center">{label}: {value.toFixed(2)}</span>
        {rightLabel && <span className="slider-label-right">{rightLabel} --&gt;</span>}
      </div>
      <input
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};