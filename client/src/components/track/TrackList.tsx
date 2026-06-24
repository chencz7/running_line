import { useState, useRef, useEffect, memo, useCallback } from 'react';
import { useTrackContext } from '../../contexts/TrackContext';
import { ACTIVITY_COLORS, ACTIVITY_EMOJIS, ACTIVITY_LABELS, ActivityType, TrackData } from '../../types/track';
import { Trash2, ChevronDown } from 'lucide-react';

interface TrackListProps {
  onHover?: (trackId: string | null) => void;
}

function formatDistance(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
  return `${m} m`;
}

function formatDuration(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function ActivityTypeSwitcher({ trackId, current }: {
  trackId: string;
  current: ActivityType;
}) {
  const { updateTrack } = useTrackContext();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const types: ActivityType[] = ['running', 'hiking', 'cycling', 'swimming'];

  const handleChange = async (type: ActivityType) => {
    setOpen(false);
    await updateTrack(trackId, {
      activityType: type,
      color: ACTIVITY_COLORS[type],
    });
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto hover:bg-white/10 transition-opacity duration-150"
        style={{ color: ACTIVITY_COLORS[current] }}
        title="切换活动类型"
      >
        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: ACTIVITY_COLORS[current] }} />
        <span className="text-text-muted">{ACTIVITY_LABELS[current]}</span>
        <ChevronDown size={10} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 rounded-xl border border-white/10 bg-surface-dark shadow-2xl overflow-hidden min-w-[100px]">
          {types.map(t => (
            <button
              key={t}
              onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); handleChange(t); }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-white/10 transition-colors ${
                t === current ? 'text-white' : 'text-text-muted'
              }`}
            >
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: ACTIVITY_COLORS[t] }} />
              {ACTIVITY_EMOJIS[t]} {ACTIVITY_LABELS[t]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface TrackItemProps {
  track: TrackData;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onHover: ((trackId: string | null) => void) | undefined;
  onDelete: (id: string) => void;
}

const TrackItem = memo(function TrackItem({ track, isSelected, onSelect, onHover, onDelete }: TrackItemProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(track.id);
  };

  return (
    <div
      onClick={() => onSelect(track.id)}
      onMouseEnter={() => onHover?.(track.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors duration-200 ${
        isSelected
          ? 'border-primary-teal/40 bg-primary-teal/10'
          : 'border-white/5 bg-surface-dark hover:bg-surface-dark/70 hover:border-white/10'
      }`}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
        style={{ backgroundColor: `${ACTIVITY_COLORS[track.activityType]}20` }}
      >
        {ACTIVITY_EMOJIS[track.activityType]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{track.name}</p>
        <div className="flex items-center gap-2 mt-0.5 text-xs text-text-muted">
          <span>{formatDistance(track.totalDistance)}</span>
          <span>·</span>
          <span>{formatDuration(track.totalDuration)}</span>
          {track.avgPace && (
            <>
              <span>·</span>
              <span>{track.avgPace}/km</span>
            </>
          )}
        </div>
        <p className="text-xs text-text-muted mt-0.5">
          {new Date(track.startTime).toLocaleDateString('zh-CN')}
        </p>
      </div>
      <ActivityTypeSwitcher trackId={track.id} current={track.activityType} />
      <button
        onClick={handleDelete}
        className="p-2 rounded-lg text-text-muted opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto hover:text-functional-error hover:bg-functional-error/10 transition-opacity duration-150"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
});

export default function TrackList({ onHover }: TrackListProps) {
  const { state, dispatch, removeTrack } = useTrackContext();
  const tracks = state.tracks.slice(0, 50);

  const handleDelete = useCallback(async (id: string) => {
    await removeTrack(id);
  }, [removeTrack]);

  const handleSelect = useCallback((id: string) => {
    dispatch({ type: 'SELECT_TRACK', payload: state.selectedTrackId === id ? null : id });
  }, [dispatch, state.selectedTrackId]);

  if (tracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-text-muted">
        <p className="text-4xl mb-3">🗺️</p>
        <p className="text-sm">暂无轨迹数据</p>
        <p className="text-xs mt-1">拖拽文件或连接账号导入</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
      {tracks.map((track) => (
        <TrackItem
          key={track.id}
          track={track}
          isSelected={state.selectedTrackId === track.id}
          onSelect={handleSelect}
          onHover={onHover}
          onDelete={handleDelete}
        />
      ))}
      {state.tracks.length > 50 && (
        <p className="text-xs text-text-muted text-center py-2">
          显示最近 50 条，共 {state.tracks.length} 条轨迹
        </p>
      )}
    </div>
  );
}
