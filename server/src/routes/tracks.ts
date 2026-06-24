import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import * as db from '../db.js';

export const trackRouter = Router();

// 所有轨迹路由都需要登录
trackRouter.use(authMiddleware);

// 获取当前用户所有轨迹
trackRouter.get('/', (req: Request, res: Response) => {
  const tracks = db.getTracksByUser(req.user!.userId);
  res.json(tracks);
});

// 获取单条轨迹
trackRouter.get('/:id', (req: Request, res: Response) => {
  const track = db.getTrack(req.params.id);
  if (!track) {
    res.status(404).json({ error: '轨迹不存在' });
    return;
  }
  if (track.userId !== req.user!.userId) {
    res.status(403).json({ error: '无权访问此轨迹' });
    return;
  }
  res.json(track);
});

// 上传单条轨迹
trackRouter.post('/', (req: Request, res: Response) => {
  const track = req.body;
  if (!track || !track.id || !track.name) {
    res.status(400).json({ error: '轨迹数据不完整' });
    return;
  }
  // 强制绑定当前用户
  track.userId = req.user!.userId;
  db.saveTrack(track);
  res.status(201).json(track);
});

// 批量上传轨迹
trackRouter.post('/batch', (req: Request, res: Response) => {
  const { tracks } = req.body;
  if (!Array.isArray(tracks) || tracks.length === 0) {
    res.status(400).json({ error: '请提供有效的轨迹数组' });
    return;
  }

  let saved = 0;
  const errors: { index: number; error: string }[] = [];

  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i];
    if (!track || !track.id || !track.name) {
      errors.push({ index: i, error: '数据不完整' });
      continue;
    }
    track.userId = req.user!.userId;
    try {
      db.saveTrack(track);
      saved++;
    } catch (err: any) {
      errors.push({ index: i, error: err.message || '保存失败' });
    }
  }

  res.status(201).json({ saved, total: tracks.length, errors });
});

// 更新轨迹
trackRouter.put('/:id', (req: Request, res: Response) => {
  const existing = db.getTrack(req.params.id);
  if (!existing) {
    res.status(404).json({ error: '轨迹不存在' });
    return;
  }
  if (existing.userId !== req.user!.userId) {
    res.status(403).json({ error: '无权修改此轨迹' });
    return;
  }
  const updated = db.updateTrack(req.params.id, req.body);
  res.json(updated);
});

// 删除单条轨迹
trackRouter.delete('/:id', (req: Request, res: Response) => {
  const existing = db.getTrack(req.params.id);
  if (!existing) {
    res.status(404).json({ error: '轨迹不存在' });
    return;
  }
  if (existing.userId !== req.user!.userId) {
    res.status(403).json({ error: '无权删除此轨迹' });
    return;
  }
  db.deleteTrack(req.params.id);
  res.json({ success: true });
});

// 删除当前用户所有轨迹
trackRouter.delete('/', (req: Request, res: Response) => {
  const count = db.deleteTracksByUser(req.user!.userId);
  res.json({ success: true, deleted: count });
});
