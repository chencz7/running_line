import { useTrackContext } from '../../contexts/TrackContext';
import { ACTIVITY_COLORS, ACTIVITY_EMOJIS, ACTIVITY_LABELS } from '../../types/track';
import { X, Mountain, Heart, Timer, Ruler, Gauge } from 'lucide-react';

function formatDistance(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${m} m`;
}

function formatDuration(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

export default function TrackDetail() {
  const { state, dispatch } = useTrackContext();
  const track = state.tracks.find(t => t.id === state.selectedTrackId);

  if (!track) return null;

  const color = ACTIVITY_COLORS[track.activityType];

  const stats = [
    { icon: Ruler, label: '总距离', value: formatDistance(track.totalDistance) },
    { icon: Timer, label: '总时长', value: formatDuration(track.totalDuration) },
    { icon: Gauge, label: '平均配速', value: track.avgPace ? `${track.avgPace}/km` : `${(track.avgSpeed || 0).toFixed(1)} m/s` },
    { icon: Mountain, label: '累计爬升', value: track.elevationGain ? `${track.elevationGain} m` : '--' },
    { icon: Heart, label: '平均心率', value: track.avgHeartRate ? `${track.avgHeartRate} bpm` : '--' },
  ];

  return (
    <div className="animate-fade-in p-4 rounded-2xl glass border border-white/10 shadow-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
            style={{ backgroundColor: `${color}20` }}
          >
            {ACTIVITY_EMOJIS[track.activityType]}
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">{track.name}</h3>
            <p className="text-xs text-text-muted">
              {ACTIVITY_LABELS[track.activityType]} · {new Date(track.startTime).toLocaleString('zh-CN')}
            </p>
          </div>
        </div>
        <button
          onClick={() => dispatch({ type: 'SELECT_TRACK', payload: null })}
          className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {stats.map((stat, i) => (
          <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-dark/50">
            <stat.icon size={14} className="text-text-muted flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-text-muted">{stat.label}</p>
              <p className="text-sm font-semibold text-white truncate">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-text-muted">
        <span>轨迹点数: {track.points.length}</span>
        <span>来源: {track.source || '文件导入'}</span>
      </div>
    </div>
  );
}
