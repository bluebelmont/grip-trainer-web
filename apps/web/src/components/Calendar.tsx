import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  value: string; // YYYY-MM-DD format
  onChange: (date: string) => void;
  maxDate?: string;
}

export const Calendar: React.FC<CalendarProps> = ({ value, onChange, maxDate }) => {
  const [showCalendar, setShowCalendar] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    const date = value ? new Date(value) : new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  
  const calendarRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node) &&
          inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setShowCalendar(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };
  
  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };
  
  const formatDate = (year: number, month: number, day: number) => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };
  
  const isDateDisabled = (dateStr: string) => {
    if (!maxDate) return false;
    return dateStr > maxDate;
  };
  
  const handlePrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };
  
  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };
  
  const handleDateClick = (day: number) => {
    const dateStr = formatDate(viewDate.getFullYear(), viewDate.getMonth(), day);
    if (!isDateDisabled(dateStr)) {
      onChange(dateStr);
      setShowCalendar(false);
    }
  };
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(viewDate);
    const firstDay = getFirstDayOfMonth(viewDate);
    const days = [];
    
    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDate(viewDate.getFullYear(), viewDate.getMonth(), day);
      const isSelected = dateStr === value;
      const isDisabled = isDateDisabled(dateStr);
      const isToday = dateStr === new Date().toISOString().split('T')[0];
      
      days.push(
        <div
          key={day}
          className={`calendar-day ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''} ${isToday ? 'today' : ''}`}
          onClick={() => handleDateClick(day)}
        >
          {day}
        </div>
      );
    }
    
    return days;
  };
  
  return (
    <div className="calendar-wrapper">
      <input
        ref={inputRef}
        type="text"
        value={value}
        readOnly
        onClick={() => setShowCalendar(!showCalendar)}
        className="calendar-input"
        placeholder="Select date"
      />
      
      {showCalendar && (
        <div ref={calendarRef} className="calendar-popup">
          <div className="calendar-header">
            <button className="calendar-nav" onClick={handlePrevMonth}>
              <ChevronLeft size={16} />
            </button>
            <div className="calendar-month">
              {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
            </div>
            <button className="calendar-nav" onClick={handleNextMonth}>
              <ChevronRight size={16} />
            </button>
          </div>
          
          <div className="calendar-weekdays">
            <div>S</div>
            <div>M</div>
            <div>T</div>
            <div>W</div>
            <div>T</div>
            <div>F</div>
            <div>S</div>
          </div>
          
          <div className="calendar-days">
            {renderCalendarDays()}
          </div>
          
          <div className="calendar-footer">
            <button 
              className="calendar-today-btn"
              onClick={() => {
                const today = new Date().toISOString().split('T')[0];
                onChange(today);
                setShowCalendar(false);
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};