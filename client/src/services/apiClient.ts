import { TrackData } from '../types/track';

const API_BASE = '/api';

// 从 sessionStorage 获取 token（关闭浏览器后自动清除）
function getAuthToken(): string | null {
  return sessionStorage.getItem('track-studio-token');
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function authFetch(path: string, options: RequestOptions = {}): Promise<any> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || '请求失败');
  }
  return data;
}

// ========== 轨迹 API ==========

export async function fetchTracks(): Promise<TrackData[]> {
  return authFetch('/tracks');
}

export async function fetchTrack(id: string): Promise<TrackData> {
  return authFetch(`/tracks/${id}`);
}

export async function uploadTrack(track: TrackData): Promise<TrackData> {
  return authFetch('/tracks', { method: 'POST', body: track });
}

export async function uploadTracks(tracks: TrackData[]): Promise<{ saved: number; errors: any[] }> {
  return authFetch('/tracks/batch', { method: 'POST', body: { tracks } });
}

export async function updateTrackApi(id: string, updates: Partial<TrackData>): Promise<TrackData> {
  return authFetch(`/tracks/${id}`, { method: 'PUT', body: updates });
}

export async function deleteTrackApi(id: string): Promise<void> {
  await authFetch(`/tracks/${id}`, { method: 'DELETE' });
}

export async function deleteAllTracksApi(): Promise<{ deleted: number }> {
  return authFetch('/tracks', { method: 'DELETE' });
}

// ========== 第三方 API ==========

interface StravaActivity {
  id: number;
  name: string;
  type: string;
  start_date: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  average_speed: number;
  max_speed: number;
  average_heartrate?: number;
  max_heartrate?: number;
  start_latlng: [number, number];
  map?: { summary_polyline: string };
}

export async function fetchStravaActivities(page: number = 1): Promise<StravaActivity[]> {
  const response = await fetch(`${API_BASE}/proxy/strava/activities?page=${page}`);
  if (!response.ok) {
    console.error('Failed to fetch Strava activities:', response.statusText);
    return [];
  }
  return response.json();
}

export async function fetchGarminActivities(page: number = 1): Promise<unknown[]> {
  const response = await fetch(`${API_BASE}/proxy/garmin/activities?page=${page}`);
  if (!response.ok) {
    console.error('Failed to fetch Garmin activities:', response.statusText);
    return [];
  }
  return response.json();
}

export function getGarminAuthUrl(): string {
  return `${API_BASE}/auth/garmin`;
}

export function getStravaAuthUrl(): string {
  return `${API_BASE}/auth/strava`;
}

export async function checkAuthStatus(): Promise<{ garmin: boolean; strava: boolean }> {
  const response = await fetch(`${API_BASE}/auth/status`);
  if (!response.ok) {
    return { garmin: false, strava: false };
  }
  return response.json();
}
