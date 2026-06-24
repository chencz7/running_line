import { v4 as uuidv4 } from 'uuid';
import { TrackData, TrackPoint, ActivityType, ACTIVITY_COLORS } from '../types/track';

/**
 * 从文件名关键词推断活动类型（优先级最低的兜底方案）
 */
function detectFromFilename(filename: string): ActivityType | null {
  const lower = filename.toLowerCase();
  if (lower.includes('swim') || lower.includes('游泳')) return 'swimming';
  if (lower.includes('walk') || lower.includes('hike') || lower.includes('徒步') || lower.includes('步行') || lower.includes('trek')) return 'hiking';
  if (lower.includes('run') || lower.includes('跑步') || lower.includes('jog') || lower.includes('trail')) return 'running';
  if (lower.includes('ride') || lower.includes('bike') || lower.includes('cycle') || lower.includes('骑行') || lower.includes('cycling') || lower.includes('biking')) return 'cycling';
  return null;
}

/**
 * 从文件内容中的运动标记推断活动类型
 * - GPX: <type>running</type>
 * - TCX: <Activity Sport="Running">
 * - FIT: sport field (0=running, 1=cycling, etc.)
 */
function detectFromSportTag(tag: string | null): ActivityType | null {
  if (!tag) return null;
  const t = tag.toLowerCase().trim();
  if (t === 'swimming' || t === 'swim' || t === 'open_water_swimming' || t === 'pool_swimming') return 'swimming';
  if (t === 'hiking' || t === 'walking' || t === 'walk' || t === 'trekking' || t === 'hike') return 'hiking';
  if (t === 'running' || t === 'run' || t === 'trail_running' || t === 'trail running') return 'running';
  if (t === 'biking' || t === 'cycling' || t === 'road_biking' || t === 'mountain_biking' || t === 'bike' || t === 'cycle') return 'cycling';
  return null;
}

/**
 * 根据平均速度启发式推断活动类型
 * 步行: 通常 3-7 km/h (0.8-1.9 m/s)
 * 跑步: 通常 7-15 km/h (1.9-4.2 m/s)
 * 骑行: 通常 15-45 km/h (4.2-12.5 m/s)
 * 游泳: GPS 不适用，需靠文件名/标记判定
 */
function detectFromSpeed(avgSpeedMps: number, totalDistance: number): ActivityType | null {
  if (avgSpeedMps <= 0 || totalDistance < 100) return null;
  const speedKmh = avgSpeedMps * 3.6;
  if (speedKmh < 3) return null;      // 太慢，可能是GPS漂移，无法判断
  if (speedKmh < 7) return 'hiking';   // 3-7 km/h → 步行/徒步
  if (speedKmh < 15) return 'running'; // 7-15 km/h → 跑步
  if (speedKmh > 18) return 'cycling';  // > 18 km/h → 骑行
  // 15-18 km/h 区间模糊，优先信任其他来源
  return null;
}

/**
 * 综合检测活动类型，优先级：
 * 1. 文件内容中的运动标记（最高优先级，最可靠）
 * 2. 文件名关键词
 * 3. 速度启发式推断（兜底）
 */
function detectActivityType(
  filename: string,
  sportTag?: string | null,
  avgSpeedMps?: number,
  totalDistance?: number
): ActivityType {
  const fromTag = detectFromSportTag(sportTag ?? null);
  if (fromTag) return fromTag;

  const fromName = detectFromFilename(filename);
  if (fromName) return fromName;

  if (avgSpeedMps !== undefined && totalDistance !== undefined) {
    const fromSpeed = detectFromSpeed(avgSpeedMps, totalDistance);
    if (fromSpeed) return fromSpeed;
  }

  return 'running'; // 最终兜底：默认归类为跑步
}

function formatPace(speedMps: number): string {
  if (speedMps <= 0) return '--';
  const minPerKm = 1000 / speedMps / 60;
  const minutes = Math.floor(minPerKm);
  const seconds = Math.round((minPerKm - minutes) * 60);
  return `${minutes}'${seconds.toString().padStart(2, '0')}"`;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

async function parseGPXFile(file: File): Promise<TrackData> {
  const text = await file.text();
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(text, 'text/xml');

  const trkpts = xmlDoc.querySelectorAll('trkpt');
  const points: TrackPoint[] = [];
  let startTime = '';
  let maxElevation = 0;

  trkpts.forEach((pt) => {
    const lat = parseFloat(pt.getAttribute('lat') || '0');
    const lng = parseFloat(pt.getAttribute('lon') || '0');
    const ele = pt.querySelector('ele')?.textContent;
    const time = pt.querySelector('time')?.textContent;
    const hr = pt.querySelector('hr')?.textContent;
    const cadence = pt.querySelector('cad')?.textContent;

    if (!startTime && time) startTime = time;

    const elevation = ele ? parseFloat(ele) : undefined;
    if (elevation && elevation > maxElevation) maxElevation = elevation;

    points.push({
      lat, lng,
      elevation,
      heartRate: hr ? parseFloat(hr) : undefined,
      cadence: cadence ? parseFloat(cadence) : undefined,
      timestamp: time || undefined,
    });
  });

  const name = xmlDoc.querySelector('name')?.textContent || file.name.replace(/\.\w+$/, '');
  // GPX 1.1 标准: <trk><type> 可标记活动类型，如 "running", "cycling", "hiking"
  const gpxType = xmlDoc.querySelector('trk > type')?.textContent
    || xmlDoc.querySelector('type')?.textContent;
  const trackName = name;

  let totalDistance = 0;
  const elevationGain: number[] = [];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const R = 6371000;
    const dLat = (curr.lat - prev.lat) * Math.PI / 180;
    const dLng = (curr.lng - prev.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(prev.lat * Math.PI / 180) * Math.cos(curr.lat * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    totalDistance += R * c;

    if (prev.elevation && curr.elevation && curr.elevation > prev.elevation) {
      elevationGain.push(curr.elevation - prev.elevation);
    }
  }

  const totalDuration = points.length >= 2 && points[0].timestamp && points[points.length - 1].timestamp
    ? (new Date(points[points.length - 1].timestamp!).getTime() - new Date(points[0].timestamp!).getTime()) / 1000
    : 0;

  const avgSpeed = totalDuration > 0 ? totalDistance / totalDuration : 0;
  const totalElevationGain = elevationGain.reduce((sum, v) => sum + v, 0);

  const heartRates = points.filter(p => p.heartRate).map(p => p.heartRate!);
  const avgHeartRate = heartRates.length > 0
    ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
    : undefined;

  const activityType = detectActivityType(file.name, gpxType, avgSpeed, totalDistance);

  return {
    id: uuidv4(),
    name: trackName,
    activityType,
    startTime: startTime || new Date().toISOString(),
    endTime: points[points.length - 1]?.timestamp,
    totalDistance: Math.round(totalDistance),
    totalDuration: Math.round(totalDuration),
    avgSpeed: Math.round(avgSpeed * 100) / 100,
    avgPace: (activityType === 'running' || activityType === 'hiking') ? formatPace(avgSpeed) : undefined,
    maxElevation: maxElevation > 0 ? Math.round(maxElevation) : undefined,
    elevationGain: totalElevationGain > 0 ? Math.round(totalElevationGain) : undefined,
    avgHeartRate,
    maxHeartRate: heartRates.length > 0 ? Math.max(...heartRates) : undefined,
    points,
    source: 'file',
    color: ACTIVITY_COLORS[activityType],
  };
}

async function parseTCXFile(file: File): Promise<TrackData> {
  const text = await file.text();
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(text, 'text/xml');

  const trackpoints = xmlDoc.querySelectorAll('Trackpoint');
  const points: TrackPoint[] = [];
  let startTime = '';
  let maxElevation = 0;

  trackpoints.forEach((pt) => {
    const position = pt.querySelector('Position');
    const latEl = position?.querySelector('LatitudeDegrees') || pt.querySelector('LatitudeDegrees');
    const lngEl = position?.querySelector('LongitudeDegrees') || pt.querySelector('LongitudeDegrees');
    const altEl = pt.querySelector('AltitudeMeters');
    const timeEl = pt.querySelector('Time');
    const hrEl = pt.querySelector('HeartRateBpm Value') || pt.querySelector('HeartRateBpm');
    const cadEl = pt.querySelector('Cadence') || pt.querySelector('RunCadence');

    const lat = parseFloat(latEl?.textContent || '0');
    const lng = parseFloat(lngEl?.textContent || '0');
    if (lat === 0 && lng === 0) return;

    const time = timeEl?.textContent || '';
    if (!startTime && time) startTime = time;

    const elevation = altEl ? parseFloat(altEl.textContent || '0') : undefined;
    if (elevation && elevation > maxElevation) maxElevation = elevation;

    points.push({
      lat, lng, elevation,
      heartRate: hrEl ? parseFloat(hrEl.textContent || '0') : undefined,
      cadence: cadEl ? parseFloat(cadEl.textContent || '0') : undefined,
      timestamp: time || undefined,
    });
  });

  if (points.length === 0) {
    return parseGPXFile(file);
  }

  const nameEl = xmlDoc.querySelector('Name') || xmlDoc.querySelector('Activity');
  const name = nameEl?.textContent?.trim() || file.name.replace(/\.\w+$/, '');
  // TCX 标准: <Activity Sport="Running"> 明确标记运动类型
  const tcxSport = xmlDoc.querySelector('Activity')?.getAttribute('Sport');
  // 先用文件名+运动标记推断，后续用速度兜底

  let totalDistance = 0;
  const elevationGain: number[] = [];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const R = 6371000;
    const dLat = (curr.lat - prev.lat) * Math.PI / 180;
    const dLng = (curr.lng - prev.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(prev.lat * Math.PI / 180) * Math.cos(curr.lat * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    totalDistance += R * c;

    if (prev.elevation && curr.elevation && curr.elevation > prev.elevation) {
      elevationGain.push(curr.elevation - prev.elevation);
    }
  }

  const totalDuration = points.length >= 2 && points[0].timestamp && points[points.length - 1].timestamp
    ? (new Date(points[points.length - 1].timestamp!).getTime() - new Date(points[0].timestamp!).getTime()) / 1000
    : 0;

  const avgSpeed = totalDuration > 0 ? totalDistance / totalDuration : 0;
  const totalElevationGain = elevationGain.reduce((sum, v) => sum + v, 0);

  const heartRates = points.filter(p => p.heartRate).map(p => p.heartRate!);
  const avgHeartRate = heartRates.length > 0
    ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
    : undefined;

  const activityType = detectActivityType(file.name, tcxSport, avgSpeed, totalDistance);

  return {
    id: uuidv4(),
    name,
    activityType,
    startTime: startTime || new Date().toISOString(),
    endTime: points[points.length - 1]?.timestamp,
    totalDistance: Math.round(totalDistance),
    totalDuration: Math.round(totalDuration),
    avgSpeed: Math.round(avgSpeed * 100) / 100,
    avgPace: (activityType === 'running' || activityType === 'hiking') ? formatPace(avgSpeed) : undefined,
    maxElevation: maxElevation > 0 ? Math.round(maxElevation) : undefined,
    elevationGain: totalElevationGain > 0 ? Math.round(totalElevationGain) : undefined,
    avgHeartRate,
    maxHeartRate: heartRates.length > 0 ? Math.max(...heartRates) : undefined,
    points,
    source: 'file',
    color: ACTIVITY_COLORS[activityType],
  };
}

async function parseFITFile(file: File): Promise<TrackData> {
  const buffer = await file.arrayBuffer();
  const dataView = new DataView(buffer);
  const points: TrackPoint[] = [];
  let startTime = '';
  let name = file.name.replace(/\.\w+$/, '');
  let fitSport = '';  // FIT session sport field (0=Running, 1=Cycling, etc.)
  const heartRates: number[] = [];
  let maxElevation = 0;
  let offset = 0;

  while (offset < dataView.byteLength) {
    if (offset + 14 > dataView.byteLength) break;

    const headerSize = dataView.getUint8(offset);
    if (headerSize === 0 || headerSize > 100) { offset++; continue; }

    const localMsgType = dataView.getUint16(offset + 2, true);
    const fields = dataView.getUint16(offset + 4, true);

    if (localMsgType === 20) {
      const recordStart = offset + headerSize;
      let pos = recordStart;
      let lat = 0, lng = 0, alt = 0, hr = 0, cad = 0, speed = 0;
      let hasLat = false, hasLng = false, hasAlt = false, hasHr = false, hasCad = false, hasSpeed = false;
      let time = '';

      for (let f = 0; f < fields; f++) {
        if (pos >= dataView.byteLength) break;
        const fieldDef = dataView.getUint8(pos);
        const fieldSize = dataView.getUint8(pos + 1);
        const fieldType = dataView.getUint8(pos + 2);
        pos += 3;

        if (pos + fieldSize > dataView.byteLength) break;

        if (fieldDef === 0 && fieldSize >= 4) {
          lat = dataView.getInt32(pos, true) * (180 / 2 ** 31);
          hasLat = true;
        } else if (fieldDef === 1 && fieldSize >= 4) {
          lng = dataView.getInt32(pos, true) * (180 / 2 ** 31);
          hasLng = true;
        } else if (fieldDef === 2 && fieldSize >= 2) {
          alt = dataView.getUint16(pos, true) / 5 - 500;
          hasAlt = true;
          if (alt > maxElevation) maxElevation = alt;
        } else if (fieldDef === 3 && fieldSize >= 1) {
          hr = dataView.getUint8(pos);
          hasHr = true;
          heartRates.push(hr);
        } else if (fieldDef === 4 && fieldSize >= 1) {
          cad = dataView.getUint8(pos);
          hasCad = true;
        } else if (fieldDef === 6 && fieldSize >= 2) {
          speed = dataView.getUint16(pos, true) / 1000;
          hasSpeed = true;
        } else if (fieldDef === 253 && fieldSize >= 4) {
          const fitTime = dataView.getUint32(pos, true);
          const jsTime = new Date((fitTime - 631065600) * 1000);
          time = jsTime.toISOString();
        }

        pos += fieldSize;
      }

      if (hasLat && hasLng) {
        if (!startTime && time) startTime = time;
        points.push({
          lat, lng,
          elevation: hasAlt ? alt : undefined,
          heartRate: hasHr ? hr : undefined,
          cadence: hasCad ? cad : undefined,
          speed: hasSpeed ? speed : undefined,
          timestamp: time || undefined,
        });
      }
    }

    if (localMsgType === 18) {
      const recordStart = offset + headerSize;
      let pos = recordStart;
      for (let f = 0; f < fields; f++) {
        if (pos >= dataView.byteLength) break;
        const fieldDef = dataView.getUint8(pos);
        const fieldSize = dataView.getUint8(pos + 1);
        pos += 3;
        // FIT field 5 = sport enum: 1=Running, 2=Cycling, 4=Hiking, 5=Swimming
        if (fieldDef === 5 && fieldSize >= 1 && pos < dataView.byteLength) {
          const sportEnum = dataView.getUint8(pos);
          if (sportEnum === 1) fitSport = 'running';
          else if (sportEnum === 2) fitSport = 'cycling';
          else if (sportEnum === 4) fitSport = 'hiking';
          else if (sportEnum === 5) fitSport = 'swimming';
          else if (sportEnum === 9) fitSport = 'walking';
        }
        pos += fieldSize;
        if (fieldDef === 3 && fieldSize > 0 && pos - fieldSize < dataView.byteLength) {
          const sessionNameBytes = new Uint8Array(dataView.buffer.slice(pos - fieldSize, pos));
          const sessionName = new TextDecoder().decode(sessionNameBytes).replace(/\0/g, '');
          if (sessionName.trim()) name = sessionName.trim();
        }
      }
    }

    offset++;
  }

  if (points.length === 0) {
    const activityType = detectActivityType(file.name);
    return {
      id: uuidv4(),
      name,
      activityType,
      startTime: new Date().toISOString(),
      totalDistance: 0,
      totalDuration: 0,
      points: [],
      source: 'file',
      color: ACTIVITY_COLORS[activityType],
    };
  }

  let totalDistance = 0;
  const elevationGain: number[] = [];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const R = 6371000;
    const dLat = (curr.lat - prev.lat) * Math.PI / 180;
    const dLng = (curr.lng - prev.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(prev.lat * Math.PI / 180) * Math.cos(curr.lat * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    totalDistance += R * c;

    if (prev.elevation && curr.elevation && curr.elevation > prev.elevation) {
      elevationGain.push(curr.elevation - prev.elevation);
    }
  }

  const totalDuration = points.length >= 2 && points[0].timestamp && points[points.length - 1].timestamp
    ? (new Date(points[points.length - 1].timestamp!).getTime() - new Date(points[0].timestamp!).getTime()) / 1000
    : 0;

  const avgSpeed = totalDuration > 0 ? totalDistance / totalDuration : 0;
  const totalElevationGain = elevationGain.reduce((sum, v) => sum + v, 0);
  const avgHr = heartRates.length > 0 ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length) : undefined;

  const activityType = detectActivityType(
    name + file.name,
    fitSport || null,
    avgSpeed,
    totalDistance
  );

  return {
    id: uuidv4(),
    name,
    activityType,
    startTime: startTime || new Date().toISOString(),
    endTime: points[points.length - 1]?.timestamp,
    totalDistance: Math.round(totalDistance),
    totalDuration: Math.round(totalDuration),
    avgSpeed: Math.round(avgSpeed * 100) / 100,
    avgPace: (activityType === 'running' || activityType === 'hiking') ? formatPace(avgSpeed) : undefined,
    maxElevation: maxElevation > 0 ? Math.round(maxElevation) : undefined,
    elevationGain: totalElevationGain > 0 ? Math.round(totalElevationGain) : undefined,
    avgHeartRate: avgHr,
    maxHeartRate: heartRates.length > 0 ? Math.max(...heartRates) : undefined,
    points,
    source: 'file',
    color: ACTIVITY_COLORS[activityType],
  };
}

export async function parseFile(file: File): Promise<TrackData> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  switch (ext) {
    case 'gpx':
      return parseGPXFile(file);
    case 'tcx':
      return parseTCXFile(file);
    case 'fit':
      return parseFITFile(file);
    default:
      throw new Error(`Unsupported file format: .${ext}`);
  }
}

export async function parseFiles(files: File[], onProgress?: (current: number, total: number, fileName: string) => void): Promise<{ tracks: TrackData[]; errors: { fileName: string; error: string }[] }> {
  const tracks: TrackData[] = [];
  const errors: { fileName: string; error: string }[] = [];
  const total = files.length;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(i + 1, total, file.name);
    try {
      const track = await parseFile(file);
      if (track.points.length > 0) {
        tracks.push(track);
      }
    } catch (err) {
      errors.push({
        fileName: file.name,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return { tracks, errors };
}
