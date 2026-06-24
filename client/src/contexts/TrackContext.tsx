import React, { createContext, useContext, useReducer, useEffect, useCallback, ReactNode } from 'react';
import { TrackData, TrackFilters, ActivityType } from '../types/track';
import { useAuth } from './AuthContext';
import * as api from '../services/apiClient';

interface TrackState {
  tracks: TrackData[];
  filters: TrackFilters;
  filteredTracks: TrackData[];
  selectedTrackId: string | null;
  isLoading: boolean;
}

type TrackAction =
  | { type: 'SET_TRACKS'; payload: TrackData[] }
  | { type: 'ADD_TRACKS'; payload: TrackData[] }
  | { type: 'REMOVE_TRACK'; payload: string }
  | { type: 'CLEAR_ALL' }
  | { type: 'SET_FILTERS'; payload: Partial<TrackFilters> }
  | { type: 'SELECT_TRACK'; payload: string | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'APPLY_FILTERS' }
  | { type: 'UPDATE_TRACK'; payload: { id: string; updates: Partial<TrackData> } };

function applyFilters(tracks: TrackData[], filters: TrackFilters): TrackData[] {
  let result = tracks;

  if (filters.startDate || filters.endDate) {
    result = result.filter((t) => {
      const trackDate = new Date(t.startTime).getTime();
      if (filters.startDate && trackDate < new Date(filters.startDate).getTime()) return false;
      if (filters.endDate && trackDate > new Date(filters.endDate).getTime()) return false;
      return true;
    });
  }

  if (filters.activityTypes.length > 0) {
    result = result.filter((t) => filters.activityTypes.includes(t.activityType));
  }

  return result;
}

function trackReducer(state: TrackState, action: TrackAction): TrackState {
  switch (action.type) {
    case 'SET_TRACKS': {
      const filtered = applyFilters(action.payload, state.filters);
      return { ...state, tracks: action.payload, filteredTracks: filtered, isLoading: false };
    }
    case 'ADD_TRACKS': {
      const existingIds = new Set(state.tracks.map(t => t.id));
      const newTracks = action.payload.filter(t => !existingIds.has(t.id));
      const allTracks = [...state.tracks, ...newTracks];
      const filtered = applyFilters(allTracks, state.filters);
      return { ...state, tracks: allTracks, filteredTracks: filtered };
    }
    case 'REMOVE_TRACK': {
      const tracks = state.tracks.filter(t => t.id !== action.payload);
      const filtered = applyFilters(tracks, state.filters);
      return {
        ...state,
        tracks,
        filteredTracks: filtered,
        selectedTrackId: state.selectedTrackId === action.payload ? null : state.selectedTrackId,
      };
    }
    case 'CLEAR_ALL':
      return { ...state, tracks: [], filteredTracks: [], selectedTrackId: null };
    case 'SET_FILTERS': {
      const newFilters = { ...state.filters, ...action.payload };
      const filtered = applyFilters(state.tracks, newFilters);
      return { ...state, filters: newFilters, filteredTracks: filtered };
    }
    case 'SELECT_TRACK':
      return { ...state, selectedTrackId: action.payload };
    case 'APPLY_FILTERS': {
      const filtered = applyFilters(state.tracks, state.filters);
      return { ...state, filteredTracks: filtered };
    }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'UPDATE_TRACK': {
      const tracks = state.tracks.map(t =>
        t.id === action.payload.id ? { ...t, ...action.payload.updates } : t
      );
      const filtered = applyFilters(tracks, state.filters);
      return { ...state, tracks, filteredTracks: filtered };
    }
    default:
      return state;
  }
}

const defaultFilters: TrackFilters = {
  activityTypes: ['running', 'hiking', 'cycling', 'swimming'],
  startDate: null,
  endDate: null,
  timePreset: 'all',
};

interface TrackContextType {
  state: TrackState;
  dispatch: React.Dispatch<TrackAction>;
  loadTracks: () => Promise<void>;
  addTracks: (tracks: TrackData[]) => Promise<void>;
  updateTrack: (id: string, updates: Partial<TrackData>) => Promise<void>;
  removeTrack: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

const TrackContext = createContext<TrackContextType | null>(null);

export function TrackProvider({ children }: { children: ReactNode }) {
  const { state: authState } = useAuth();
  const userId = authState.user?.id;

  const [state, dispatch] = useReducer(trackReducer, {
    tracks: [],
    filters: defaultFilters,
    filteredTracks: [],
    selectedTrackId: null,
    isLoading: true,
  });

  const loadTracks = useCallback(async () => {
    if (!userId) return;
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const tracks = await api.fetchTracks();
      dispatch({ type: 'SET_TRACKS', payload: tracks });
    } catch (err) {
      console.error('加载轨迹失败:', err);
      dispatch({ type: 'SET_TRACKS', payload: [] });
    }
  }, [userId]);

  const addTracks = useCallback(async (tracks: TrackData[]) => {
    if (!userId || tracks.length === 0) return;
    // 为每条轨迹标记当前用户
    const stampedTracks = tracks.map(t => (t.userId ? t : { ...t, userId }));
    try {
      await api.uploadTracks(stampedTracks);
    } catch (err) {
      console.error('上传轨迹失败:', err);
      // 逐条重试
      for (const track of stampedTracks) {
        try {
          await api.uploadTrack(track);
        } catch (e) {
          console.error(`上传轨迹 ${track.name} 失败:`, e);
        }
      }
    }
    dispatch({ type: 'ADD_TRACKS', payload: stampedTracks });
  }, [userId]);

  const removeTrack = useCallback(async (id: string) => {
    try {
      await api.deleteTrackApi(id);
    } catch (err) {
      console.error('删除轨迹失败:', err);
    }
    dispatch({ type: 'REMOVE_TRACK', payload: id });
  }, []);

  const updateTrack = useCallback(async (id: string, updates: Partial<TrackData>) => {
    try {
      await api.updateTrackApi(id, updates);
    } catch (err) {
      console.error('更新轨迹失败:', err);
    }
    dispatch({ type: 'UPDATE_TRACK', payload: { id, updates } });
  }, []);

  const clearAll = useCallback(async () => {
    if (!userId) return;
    try {
      await api.deleteAllTracksApi();
    } catch (err) {
      console.error('清除轨迹失败:', err);
    }
    dispatch({ type: 'CLEAR_ALL' });
  }, [userId]);

  // 登录后自动加载轨迹
  useEffect(() => {
    if (userId) {
      loadTracks();
    } else {
      dispatch({ type: 'CLEAR_ALL' });
    }
  }, [userId, loadTracks]);

  return (
    <TrackContext.Provider value={{ state, dispatch, loadTracks, addTracks, updateTrack, removeTrack, clearAll }}>
      {children}
    </TrackContext.Provider>
  );
}

export function useTrackContext(): TrackContextType {
  const ctx = useContext(TrackContext);
  if (!ctx) throw new Error('useTrackContext must be used within TrackProvider');
  return ctx;
}

export function useTracks(): TrackData[] {
  return useTrackContext().state.filteredTracks;
}
