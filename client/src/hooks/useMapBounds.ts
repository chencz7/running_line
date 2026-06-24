import { useMemo } from 'react';
import { TrackData } from '../types/track';

interface LatLngBounds {
  southWest: [number, number];
  northEast: [number, number];
}

export function useMapBounds(tracks: TrackData[]): LatLngBounds | null {
  return useMemo(() => {
    if (tracks.length === 0) return null;

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    for (const track of tracks) {
      for (const point of track.points) {
        if (point.lat < minLat) minLat = point.lat;
        if (point.lat > maxLat) maxLat = point.lat;
        if (point.lng < minLng) minLng = point.lng;
        if (point.lng > maxLng) maxLng = point.lng;
      }
    }

    if (!isFinite(minLat) || !isFinite(maxLat)) return null;

    return {
      southWest: [minLat, minLng],
      northEast: [maxLat, maxLng],
    };
  }, [tracks]);
}
