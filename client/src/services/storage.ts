import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { TrackData, ActivityType } from '../types/track';

interface TrackStudioDB extends DBSchema {
  tracks: {
    key: string;
    value: TrackData;
    indexes: {
      'by-timestamp': string;
      'by-activity-type': string;
      'by-user-id': string;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<TrackStudioDB>> | null = null;

function getDB(): Promise<IDBPDatabase<TrackStudioDB>> {
  if (!dbPromise) {
    dbPromise = openDB<TrackStudioDB>('track-studio-db', 2, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          const store = db.createObjectStore('tracks', { keyPath: 'id' });
          store.createIndex('by-timestamp', 'startTime');
          store.createIndex('by-activity-type', 'activityType');
          store.createIndex('by-user-id', 'userId');
        }
        if (oldVersion === 1) {
          // v1 → v2 migration: add by-user-id index
          try {
            const store = transaction.objectStore('tracks');
            if (!store.indexNames.contains('by-user-id')) {
              store.createIndex('by-user-id', 'userId');
            }
          } catch {
            // Index may already exist or migration failed — JS filter is the fallback
          }
        }
      },
    });
  }
  return dbPromise;
}

export async function addTrack(track: TrackData): Promise<void> {
  const db = await getDB();
  await db.put('tracks', track);
}

export async function addTracks(tracks: TrackData[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('tracks', 'readwrite');
  for (const track of tracks) {
    await tx.store.put(track);
  }
  await tx.done;
}

export async function getAllTracks(userId?: string): Promise<TrackData[]> {
  const db = await getDB();
  let tracks = await db.getAll('tracks');
  // 按 userId 过滤：只返回当前用户的轨迹
  if (userId) {
    tracks = tracks.filter(t => t.userId === userId);
  }
  return tracks.sort((a, b) =>
    new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );
}

export async function getTracksByFilters(filters: {
  startDate?: string;
  endDate?: string;
  activityTypes?: ActivityType[];
}, userId?: string): Promise<TrackData[]> {
  const allTracks = await getAllTracks(userId);
  let filtered = allTracks;

  if (filters.startDate || filters.endDate) {
    filtered = filtered.filter((t) => {
      const trackDate = new Date(t.startTime).getTime();
      if (filters.startDate && trackDate < new Date(filters.startDate).getTime()) {
        return false;
      }
      if (filters.endDate && trackDate > new Date(filters.endDate).getTime()) {
        return false;
      }
      return true;
    });
  }

  if (filters.activityTypes && filters.activityTypes.length > 0) {
    filtered = filtered.filter((t) => filters.activityTypes!.includes(t.activityType));
  }

  return filtered;
}

export async function getTrackById(id: string): Promise<TrackData | undefined> {
  const db = await getDB();
  return db.get('tracks', id);
}

export async function updateTrack(id: string, updates: Partial<TrackData>): Promise<void> {
  const db = await getDB();
  const existing = await db.get('tracks', id);
  if (existing) {
    await db.put('tracks', { ...existing, ...updates });
  }
}

export async function deleteTrack(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('tracks', id);
}

export async function deleteAllTracks(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('tracks', 'readwrite');
  const keys = await tx.store.getAllKeys();
  for (const key of keys) {
    await tx.store.delete(key);
  }
  await tx.done;
}

export async function getTrackCount(userId?: string): Promise<number> {
  if (!userId) {
    const db = await getDB();
    return db.count('tracks');
  }
  const tracks = await getAllTracks(userId);
  return tracks.length;
}

/** 删除指定用户的所有轨迹（退出登录时调用） */
export async function deleteAllTracksByUser(userId: string): Promise<void> {
  const tracks = await getAllTracks(userId);
  const db = await getDB();
  const tx = db.transaction('tracks', 'readwrite');
  for (const track of tracks) {
    await tx.store.delete(track.id);
  }
  await tx.done;
}
