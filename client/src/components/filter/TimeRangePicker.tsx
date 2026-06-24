import { useState } from 'react';
import { useTrackContext } from '../../contexts/TrackContext';
import { Calendar, Clock } from 'lucide-react';

type TimePreset = 'month' | 'halfYear' | 'year' | 'all' | 'custom';

const presets: { key: TimePreset; label: string }[] = [
  { key: 'month', label: '本月' },
  { key: 'halfYear', label: '近半年' },
  { key: 'year', label: '近一年' },
  { key: 'all', label: '全部' },
];

function getDateRange(preset: TimePreset): { start: string | null; end: string | null } {
  const now = new Date();
  const end = now.toISOString();

  switch (preset) {
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: start.toISOString(), end };
    }
    case 'halfYear': {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 6);
      return { start: start.toISOString(), end };
    }
    case 'year': {
      const start = new Date(now);
      start.setFullYear(start.getFullYear() - 1);
      return { start: start.toISOString(), end };
    }
    case 'all':
      return { start: null, end: null };
    case 'custom':
      return { start: null, end: null };
  }
}

export default function TimeRangePicker() {
  const { state, dispatch } = useTrackContext();
  const [showCustom, setShowCustom] = useState(false);
  const activePreset = state.filters.timePreset;

  const handlePreset = (preset: TimePreset) => {
    if (preset === 'custom') {
      setShowCustom(!showCustom);
      return;
    }
    setShowCustom(false);
    const { start, end } = getDateRange(preset);
    dispatch({
      type: 'SET_FILTERS',
      payload: { timePreset: preset, startDate: start, endDate: end },
    });
  };

  const handleCustomDate = (startDate: string, endDate: string) => {
    dispatch({
      type: 'SET_FILTERS',
      payload: { timePreset: 'custom', startDate, endDate },
    });
  };

  const presetLabel = (preset: TimePreset) => {
    const range = getDateRange(preset);
    const presetsWithRange = ['month', 'halfYear', 'year'];
    if (presetsWithRange.includes(preset) && range.start) {
      const d = new Date(range.start);
      return `${d.getMonth() + 1}/${d.getDate()}`;
    }
    return null;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-text-secondary">
        <Clock size={16} />
        <span className="text-sm font-medium">时间范围</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => {
          const isActive = activePreset === preset.key;
          return (
            <button
              key={preset.key}
              onClick={() => handlePreset(preset.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border ${
                isActive
                  ? 'border-primary-teal text-primary-teal bg-primary-teal/10 shadow-lg shadow-primary-teal/10'
                  : 'border-white/10 text-text-secondary hover:border-white/20 hover:text-white bg-white/5'
              }`}
            >
              {preset.label}
              {preset.key !== 'custom' && presetLabel(preset.key) && (
                <span className="ml-1.5 text-xs opacity-60">
                  {presetLabel(preset.key)}—
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={() => handlePreset('custom')}
          className={`p-2 rounded-xl transition-all duration-200 border ${
            showCustom
              ? 'border-primary-teal text-primary-teal bg-primary-teal/10'
              : 'border-white/10 text-text-secondary hover:border-white/20 hover:text-white bg-white/5'
          }`}
        >
          <Calendar size={16} />
        </button>
      </div>

      {showCustom && (
        <div className="flex items-center gap-3 animate-fade-in">
          <input
            type="date"
            value={state.filters.startDate?.split('T')[0] || ''}
            onChange={(e) => handleCustomDate(
              e.target.value ? new Date(e.target.value).toISOString() : '',
              state.filters.endDate || new Date().toISOString()
            )}
            className="flex-1 px-3 py-2 bg-surface-dark border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-primary-teal transition-colors"
          />
          <span className="text-text-muted text-sm">至</span>
          <input
            type="date"
            value={state.filters.endDate?.split('T')[0] || ''}
            onChange={(e) => handleCustomDate(
              state.filters.startDate || new Date(0).toISOString(),
              e.target.value ? new Date(e.target.value).toISOString() : ''
            )}
            className="flex-1 px-3 py-2 bg-surface-dark border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-primary-teal transition-colors"
          />
        </div>
      )}
    </div>
  );
}
