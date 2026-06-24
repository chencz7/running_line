export interface TrackPoint {
  lat: number;
  lng: number;
  elevation?: number;
  heartRate?: number;
  cadence?: number;
  speed?: number;
  timestamp?: string;
}

export type ActivityType = 'running' | 'hiking' | 'cycling' | 'swimming';

export interface TrackData {
  id: string;
  userId: string;
  name: string;
  activityType: ActivityType;
  startTime: string;
  endTime?: string;
  totalDistance: number;
  totalDuration: number;
  avgSpeed?: number;
  avgPace?: string;
  maxElevation?: number;
  elevationGain?: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  points: TrackPoint[];
  source?: string;
  color?: string;
}

export interface TrackFilters {
  activityTypes: ActivityType[];
  startDate: string | null;
  endDate: string | null;
  timePreset: 'month' | 'halfYear' | 'year' | 'all' | 'custom';
}

export const ACTIVITY_COLORS: Record<ActivityType, string> = {
  running: '#FF6B6B',
  hiking: '#96C93D',
  cycling: '#4ECDC4',
  swimming: '#5B8DEF',
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  running: '跑步',
  hiking: '步行',
  cycling: '骑行',
  swimming: '游泳',
};

export const ACTIVITY_EMOJIS: Record<ActivityType, string> = {
  running: '🏃',
  hiking: '🚶',
  cycling: '🚴',
  swimming: '🏊',
};
