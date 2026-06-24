import { useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { useTracks, useTrackContext } from '../../contexts/TrackContext';
import TrackLayer from './TrackLayer';
import Legend from './Legend';

function MapBoundsUpdater() {
  const tracks = useTracks();
  const map = useMap();
  const prevCount = useRef(0);

  // 用 useMemo 预计算 bounds，避免每次重渲染都遍历全量点
  const bounds = useMemo(() => {
    if (tracks.length === 0) return null;
    let minLat = Infinity, maxLat = -Infinity;
    let minLng = Infinity, maxLng = -Infinity;
    for (const track of tracks) {
      for (const point of track.points) {
        if (point.lat < minLat) minLat = point.lat;
        if (point.lat > maxLat) maxLat = point.lat;
        if (point.lng < minLng) minLng = point.lng;
        if (point.lng > maxLng) maxLng = point.lng;
      }
    }
    if (!isFinite(minLat) || !isFinite(maxLat)) return null;
    return { minLat, maxLat, minLng, maxLng };
  }, [tracks]);

  useEffect(() => {
    if (!bounds || tracks.length === prevCount.current) return;
    prevCount.current = tracks.length;
    map.fitBounds(
      [[bounds.minLat, bounds.minLng], [bounds.maxLat, bounds.maxLng]],
      { padding: [60, 60], maxZoom: 14 }
    );
  }, [bounds, tracks.length, map]);

  return null;
}

interface MapViewProps {
  panelHidden?: boolean;
}

export default function MapView({ panelHidden = false }: MapViewProps) {
  const tracks = useTracks();
  const { state } = useTrackContext();

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={[39.9042, 116.4074]}
        zoom={5}
        className="w-full h-full z-0"
        zoomControl={true}
        attributionControl={true}
        style={{ height: '100%', width: '100%' }}
        zoomAnimation={false}
        fadeAnimation={true}
        markerZoomAnimation={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.amap.com/">高德地图</a>'
          url="https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}"
          subdomains={['1', '2', '3', '4']}
          maxZoom={18}
          keepBuffer={6}
        />
        <TrackLayer tracks={tracks} selectedTrackId={state.selectedTrackId} />
        <MapBoundsUpdater />
      </MapContainer>

      {/* Legend - bottom-right */}
      <div className="absolute bottom-6 right-6 z-[1000]">
        <Legend />
      </div>

      {/* Track count badge - top-left, adjusts based on panel state */}
      {!panelHidden && (
        <div className="absolute top-4 left-4 z-[1000] bg-surface-darkest/80 backdrop-blur-md rounded-xl px-4 py-2 border border-white/5">
          <span className="text-text-secondary text-sm">
            {tracks.length} 条轨迹
          </span>
        </div>
      )}
    </div>
  );
}
