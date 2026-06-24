import { useState, useMemo } from 'react';
import Sidebar from '../components/layout/Sidebar';
import MapView from '../components/map/MapView';
import TimeRangePicker from '../components/filter/TimeRangePicker';
import ActivityFilter from '../components/filter/ActivityFilter';
import TrackList from '../components/track/TrackList';
import TrackDetail from '../components/track/TrackDetail';
import CollapsibleSection from '../components/layout/CollapsibleSection';
import { useTrackContext } from '../contexts/TrackContext';
import { useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, ChevronLeft, PanelRightClose, PanelRight, Clock, Filter, BarChart3, List } from 'lucide-react';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_EMOJIS, ActivityType } from '../types/track';

export default function Dashboard() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [closedSections, setClosedSections] = useState<Set<string>>(new Set());
  const { state, dispatch } = useTrackContext();
  const navigate = useNavigate();

  const isSectionOpen = (key: string) => !closedSections.has(key);

  const toggleSection = (key: string) => {
    setClosedSections(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const formatDistance = (d: number) =>
    d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${d.toFixed(0)} m`;

  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const statsByType = useMemo(() => {
    const types: ActivityType[] = ['running', 'hiking', 'cycling', 'swimming'];
    return types.map(type => {
      const tracks = state.filteredTracks.filter(t => t.activityType === type);
      const count = tracks.length;
      const totalDist = tracks.reduce((s, t) => s + t.totalDistance, 0);
      const totalDur = tracks.reduce((s, t) => s + t.totalDuration, 0);
      return { type, count, totalDist, totalDur };
    });
  }, [state.filteredTracks]);

  const totalTracks = state.filteredTracks.length;

  const selectedTrack = state.tracks.find(t => t.id === state.selectedTrackId);

  // Section configs for the collapsed strip icons
  const sections = [
    { key: 'timerange', icon: <Clock size={16} />, label: '时间范围' },
    { key: 'activity', icon: <Filter size={16} />, label: '运动类型' },
    { key: 'stats', icon: <BarChart3 size={16} />, label: '统计' },
    { key: 'tracklist', icon: <List size={16} />, label: '轨迹列表', badge: state.filteredTracks.length },
  ];

  const panelWidth = panelOpen ? 'w-[380px]' : 'w-[44px]';

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-darkest">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className="flex-1 flex relative min-w-0">
        {/* Map area - sits behind the panel */}
        <div className="flex-1">
          <MapView panelHidden={!panelOpen} />
        </div>

        {/* Panel - positioned at far right */}
        <div
          className={`right-0 ${panelWidth} absolute top-0 h-full glass border-l border-white/5 z-20 flex flex-col transition-all duration-300`}
        >
          {/* Panel header */}
          <div className="flex items-center px-3 py-2.5 border-b border-white/5 flex-shrink-0">
            {!panelOpen ? (
              <div />
            ) : (
              <span className="text-xs text-text-muted font-medium tracking-wide">
                {state.filteredTracks.length} 条轨迹
              </span>
            )}
            <button
              onClick={() => setPanelOpen(!panelOpen)}
              className={`p-1 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors ${panelOpen ? 'ml-auto' : 'mx-auto'}`}
              title={panelOpen ? '隐藏面板' : '展开面板'}
            >
              {panelOpen ? <PanelRightClose size={16} /> : <PanelRight size={16} />}
            </button>
          </div>

          {/* Collapsed strip */}
          {!panelOpen && (
            <div className="flex-1 flex flex-col items-center py-3 gap-3">
              {sections.map(s => (
                <button
                  key={s.key}
                  onClick={() => {
                    setPanelOpen(true);
                    setClosedSections(prev => {
                      const next = new Set(prev);
                      next.delete(s.key);
                      // Close all other sections when opening from strip
                      for (const other of sections) {
                        if (other.key !== s.key) next.add(other.key);
                      }
                      return next;
                    });
                  }}
                  className="p-2 rounded-xl text-text-muted hover:text-white hover:bg-white/10 transition-colors relative group"
                  title={s.label}
                >
                  {s.icon}
                  {s.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 text-[9px] text-white bg-primary-teal rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5">
                      {s.badge}
                    </span>
                  )}
                  <div className="absolute right-10 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-surface-dark border border-white/10 text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-50">
                    {s.label}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Expanded panel content */}
          {panelOpen && (
            <div className="flex-1 overflow-y-auto">
              <div className="p-4 space-y-2">
                {/* Time Range */}
                <CollapsibleSection
                  title="时间范围"
                  icon={<Clock size={15} className="text-primary-teal" />}
                  isOpen={isSectionOpen('timerange')}
                  onToggle={() => toggleSection('timerange')}
                >
                  <TimeRangePicker />
                </CollapsibleSection>

                {/* Activity Filter */}
                <CollapsibleSection
                  title="运动类型"
                  icon={<Filter size={15} className="text-primary-gold" />}
                  isOpen={isSectionOpen('activity')}
                  onToggle={() => toggleSection('activity')}
                >
                  <ActivityFilter />
                </CollapsibleSection>

                {/* Stats */}
                <CollapsibleSection
                  title="数据概览"
                  icon={<BarChart3 size={15} className="text-primary-red" />}
                  isOpen={isSectionOpen('stats')}
                  onToggle={() => toggleSection('stats')}
                >
                  {/* Per-type breakdown */}
                  <div className="space-y-2">
                    {statsByType.map(({ type, count, totalDist, totalDur }) => (
                      <div
                        key={type}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-dark border border-white/5"
                      >
                        {/* Color dot */}
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: ACTIVITY_COLORS[type] }}
                        />
                        {/* Emoji + Label + Count */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs">{ACTIVITY_EMOJIS[type]}</span>
                            <span className="text-xs text-white font-medium truncate">
                              {ACTIVITY_LABELS[type]}
                            </span>
                            <span className="text-[10px] text-text-muted bg-white/5 px-1.5 py-0.5 rounded-full">
                              {count}条
                            </span>
                          </div>
                        </div>
                        {/* Distance + Duration */}
                        <div className="flex items-center gap-3 text-right flex-shrink-0">
                          <span className="text-xs text-primary-teal font-semibold tabular-nums">
                            {formatDistance(totalDist)}
                          </span>
                          <span className="text-xs text-text-muted tabular-nums min-w-[48px]">
                            {formatDuration(totalDur)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary row */}
                  <div className="flex items-center justify-between mt-3 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
                    <span className="text-[11px] text-text-muted">合计</span>
                    <span className="text-[11px] text-text-muted">
                      {totalTracks} 条轨迹
                    </span>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => navigate('/upload')}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-teal to-primary-red rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-lg shadow-primary-teal/20"
                    >
                      <Plus size={16} />
                      导入轨迹
                    </button>
                    <button
                      onClick={() => navigate('/settings')}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-text-secondary hover:text-white hover:bg-white/10 transition-all"
                    >
                      <RefreshCw size={16} />
                      同步
                    </button>
                  </div>
                </CollapsibleSection>

                {/* Track List */}
                <CollapsibleSection
                  title="我的轨迹"
                  icon={<List size={15} className="text-primary-teal" />}
                  isOpen={isSectionOpen('tracklist')}
                  onToggle={() => toggleSection('tracklist')}
                  badge={state.filteredTracks.length}
                >
                  <TrackList
                    onHover={(trackId) => dispatch({ type: 'SELECT_TRACK', payload: trackId })}
                  />
                </CollapsibleSection>

                {/* Track Detail */}
                {selectedTrack && (
                  <div className="animate-fade-in">
                    <TrackDetail />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Floating toggle button (visible when panel is hidden) - sits at right edge */}
        {!panelOpen && (
          <button
            onClick={() => setPanelOpen(true)}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-30 p-2 bg-surface-dark border border-white/10 rounded-l-xl text-text-muted hover:text-white hover:bg-white/10 transition-all shadow-lg"
            title="展开面板"
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
