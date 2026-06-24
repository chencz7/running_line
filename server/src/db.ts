import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const TRACKS_DIR = path.join(DATA_DIR, 'tracks');

// ==================== 用户存储 ====================

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  mustChangePassword: boolean;
  createdAt: string;
}

interface UserStore {
  users: UserRecord[];
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): UserStore {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) {
    writeStore({ users: [] });
    return { users: [] };
  }
  const raw = fs.readFileSync(USERS_FILE, 'utf-8');
  return JSON.parse(raw) as UserStore;
}

function writeStore(store: UserStore) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export function findUserByUsername(username: string): UserRecord | undefined {
  const store = readStore();
  return store.users.find(u => u.username === username);
}

export function findUserById(id: string): UserRecord | undefined {
  const store = readStore();
  return store.users.find(u => u.id === id);
}

export function createUser(user: UserRecord): UserRecord {
  const store = readStore();
  store.users.push(user);
  writeStore(store);
  return user;
}

export function updateUser(id: string, updates: Partial<UserRecord>): UserRecord | null {
  const store = readStore();
  const idx = store.users.findIndex(u => u.id === id);
  if (idx === -1) return null;
  store.users[idx] = { ...store.users[idx], ...updates };
  writeStore(store);
  return store.users[idx];
}

export function getAllUsers(): UserRecord[] {
  return readStore().users;
}

// ==================== 轨迹存储 ====================

export interface TrackRecord {
  id: string;
  userId: string;
  name: string;
  activityType: string;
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
  points: Array<{
    lat: number;
    lng: number;
    elevation?: number;
    heartRate?: number;
    cadence?: number;
    speed?: number;
    timestamp?: string;
  }>;
  source?: string;
  color?: string;
}

function ensureTracksDir() {
  if (!fs.existsSync(TRACKS_DIR)) {
    fs.mkdirSync(TRACKS_DIR, { recursive: true });
  }
}

function trackFilePath(trackId: string): string {
  return path.join(TRACKS_DIR, `${trackId}.json`);
}

/** 保存单条轨迹 */
export function saveTrack(track: TrackRecord): void {
  ensureTracksDir();
  fs.writeFileSync(trackFilePath(track.id), JSON.stringify(track, null, 2), 'utf-8');
}

/** 获取单条轨迹 */
export function getTrack(trackId: string): TrackRecord | null {
  const fpath = trackFilePath(trackId);
  if (!fs.existsSync(fpath)) return null;
  try {
    return JSON.parse(fs.readFileSync(fpath, 'utf-8')) as TrackRecord;
  } catch {
    return null;
  }
}

/** 获取某用户的所有轨迹 */
export function getTracksByUser(userId: string): TrackRecord[] {
  ensureTracksDir();
  const files = fs.readdirSync(TRACKS_DIR).filter(f => f.endsWith('.json'));
  const tracks: TrackRecord[] = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(TRACKS_DIR, file), 'utf-8');
      const track = JSON.parse(raw) as TrackRecord;
      if (track.userId === userId) {
        tracks.push(track);
      }
    } catch {
      // 跳过损坏的文件
    }
  }
  return tracks.sort((a, b) =>
    new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );
}

/** 更新轨迹（部分字段） */
export function updateTrack(trackId: string, updates: Partial<TrackRecord>): TrackRecord | null {
  const track = getTrack(trackId);
  if (!track) return null;
  const updated = { ...track, ...updates };
  saveTrack(updated);
  return updated;
}

/** 删除单条轨迹 */
export function deleteTrack(trackId: string): boolean {
  const fpath = trackFilePath(trackId);
  if (!fs.existsSync(fpath)) return false;
  fs.unlinkSync(fpath);
  return true;
}

/** 删除某用户的所有轨迹 */
export function deleteTracksByUser(userId: string): number {
  ensureTracksDir();
  const tracks = getTracksByUser(userId);
  let count = 0;
  for (const track of tracks) {
    const fpath = trackFilePath(track.id);
    if (fs.existsSync(fpath)) {
      fs.unlinkSync(fpath);
      count++;
    }
  }
  return count;
}
