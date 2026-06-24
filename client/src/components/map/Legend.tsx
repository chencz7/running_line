import { useState } from 'react';
import { useTrackContext } from '../../contexts/TrackContext';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_EMOJIS, ActivityType } from '../../types/track';
import { Layers, X } from 'lucide-react';

export default function Legend() {
  const { state, dispatch } = useTrackContext();
  const [visible, setVisible] = useState(true);

  const types: ActivityType[] = ['running', 'hiking', 'cycling', 'swimming'];

  const toggleType = (type: ActivityType) => {
    const current = state.filters.activityTypes;
    const newTypes = current.includes(type)
      ? current.filter(t => t !== type)
      : [...current, type];
    dispatch({ type: 'SET_FILTERS', payload: { activityTypes: newTypes } });
  };

  if (!visible) {
    return (
      <div className="absolute bottom-6 right-6 z-[1000]">
        <button
          onClick={() => setVisible(true)}
          className="glass rounded-xl p-2.5 text-text-muted hover:text-white hover:bg-white/10 transition-colors shadow-xl"
          title="显示图例"
        >
          <Layers size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="absolute bottom-6 right-6 z-[1000]">
      <div className="glass rounded-2xl px-3 py-3 flex flex-row gap-2 shadow-2xl items-center">
        {types.map((type) => {
          const isActive = state.filters.activityTypes.includes(type);
          return (
            <button
              key={type}
              onClick={() => toggleType(type)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200 hover:bg-white/5"
              style={{ opacity: isActive ? 1 : 0.35 }}
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: ACTIVITY_COLORS[type] }}
              />
              <span className="text-xs text-text-secondary whitespace-nowrap">
                {ACTIVITY_EMOJIS[type]} {ACTIVITY_LABELS[type]}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => setVisible(false)}
          className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
          title="隐藏图例"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
