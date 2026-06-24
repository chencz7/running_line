import { useTrackContext } from '../../contexts/TrackContext';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_EMOJIS, ActivityType } from '../../types/track';
import { Filter } from 'lucide-react';

export default function ActivityFilter() {
  const { state, dispatch } = useTrackContext();

  const types: ActivityType[] = ['running', 'hiking', 'cycling', 'swimming'];

  const toggle = (type: ActivityType) => {
    const current = state.filters.activityTypes;
    const newTypes = current.includes(type)
      ? current.filter(t => t !== type)
      : [...current, type];
    dispatch({ type: 'SET_FILTERS', payload: { activityTypes: newTypes } });
  };

  const counts: Record<ActivityType, number> = {
    running: state.tracks.filter(t => t.activityType === 'running').length,
    hiking: state.tracks.filter(t => t.activityType === 'hiking').length,
    cycling: state.tracks.filter(t => t.activityType === 'cycling').length,
    swimming: state.tracks.filter(t => t.activityType === 'swimming').length,
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-text-secondary">
        <Filter size={16} />
        <span className="text-sm font-medium">运动类型</span>
      </div>

      <div className="flex flex-col gap-2">
        {types.map((type) => {
          const isActive = state.filters.activityTypes.includes(type);
          return (
            <button
              key={type}
              onClick={() => toggle(type)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all duration-200 ${
                isActive
                  ? 'bg-white/5 border-white/15'
                  : 'bg-transparent border-white/5 opacity-40 hover:opacity-60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: ACTIVITY_COLORS[type] }}
                />
                <span className="text-sm text-white">
                  {ACTIVITY_EMOJIS[type]} {ACTIVITY_LABELS[type]}
                </span>
              </div>
              <span className="text-xs text-text-muted bg-surface-dark px-2 py-0.5 rounded-full">
                {counts[type]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
