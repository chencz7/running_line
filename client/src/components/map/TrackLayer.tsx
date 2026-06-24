import { useMemo, memo } from 'react';
import { Polyline, Tooltip } from 'react-leaflet';
import { TrackData, ACTIVITY_COLORS, ACTIVITY_LABELS } from '../../types/track';

interface TrackLayerProps {
  tracks: TrackData[];
  selectedTrackId: string | null;
}

function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// 简化容差：0.0003° ≈ 33m，地图可视级别几乎没有视觉差异
const SIMPLIFY_TOLERANCE = 0.0003;
const SIMPLIFY_THRESHOLD = 300;

const TrackLayer = memo(function TrackLayer({ tracks, selectedTrackId }: TrackLayerProps) {
  const simplifiedTracks = useMemo(() =>
    tracks.map(track => {
      const points = track.points.length > SIMPLIFY_THRESHOLD
        ? simplifyPoints(track.points, SIMPLIFY_TOLERANCE)
        : track.points;
      return { ...track, points };
    }),
    [tracks]
  );

  return (
    <>
      {simplifiedTracks.map((track) => {
        const positions = track.points.map(p => [p.lat, p.lng] as [number, number]);
        const color = ACTIVITY_COLORS[track.activityType] || track.color || '#FFD93D';
        const isHighlighted = selectedTrackId === track.id;

        return (
          <Polyline
            key={track.id}
            positions={positions}
            pathOptions={{
              color,
              weight: isHighlighted ? 5 : 5,
              opacity: isHighlighted ? 1 : 0.95,
              lineCap: 'round',
              lineJoin: 'round',
            }}
            eventHandlers={{
              mouseover: (e) => {
                const line = e.target;
                line.setStyle({ weight: 7, opacity: 1 });
                line.bringToFront();
              },
              mouseout: (e) => {
                const line = e.target;
                line.setStyle({
                  weight: isHighlighted ? 5 : 5,
                  opacity: isHighlighted ? 1 : 0.95,
                });
              },
            }}
          >
            <Tooltip sticky className="glass-light !border-0 !text-white !rounded-xl !px-4 !py-3 !shadow-2xl">
              <div className="flex flex-col gap-1 min-w-[180px]">
                <p className="font-semibold text-sm text-white">{track.name}</p>
                <div className="flex items-center gap-3 text-xs text-text-secondary">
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
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-xs text-text-muted">
                    {ACTIVITY_LABELS[track.activityType]}
                  </span>
                  <span className="text-xs text-text-muted">
                    {new Date(track.startTime).toLocaleDateString('zh-CN')}
                  </span>
                </div>
              </div>
            </Tooltip>
          </Polyline>
        );
      })}
    </>
  );
});

export default TrackLayer;

function simplifyPoints(
  points: { lat: number; lng: number }[],
  tolerance: number
): { lat: number; lng: number }[] {
  if (points.length <= 2) return points;

  const sqTolerance = tolerance * tolerance;
  const result: { lat: number; lng: number }[] = [points[0]];
  simplifyDPStep(points, 0, points.length - 1, sqTolerance, result);
  result.push(points[points.length - 1]);
  return result;
}

function simplifyDPStep(
  points: { lat: number; lng: number }[],
  first: number,
  last: number,
  sqTolerance: number,
  simplified: { lat: number; lng: number }[]
) {
  let maxSqDist = sqTolerance;
  let index = 0;

  for (let i = first + 1; i < last; i++) {
    const sqDist = getSqSegDist(points[i], points[first], points[last]);
    if (sqDist > maxSqDist) {
      index = i;
      maxSqDist = sqDist;
    }
  }

  if (maxSqDist > sqTolerance) {
    if (index - first > 1) simplifyDPStep(points, first, index, sqTolerance, simplified);
    simplified.push(points[index]);
    if (last - index > 1) simplifyDPStep(points, index, last, sqTolerance, simplified);
  }
}

function getSqSegDist(
  p: { lat: number; lng: number },
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  let x = a.lat;
  let y = a.lng;
  let dx = b.lat - x;
  let dy = b.lng - y;

  if (dx !== 0 || dy !== 0) {
    const t = ((p.lat - x) * dx + (p.lng - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b.lat; y = b.lng; }
    else if (t > 0) { x += dx * t; y += dy * t; }
  }

  dx = p.lat - x;
  dy = p.lng - y;
  return dx * dx + dy * dy;
}
