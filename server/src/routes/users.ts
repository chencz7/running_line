import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware, generateToken, AuthPayload } from '../middleware/auth.js';
import * as db from '../db.js';

export const userRouter = Router();

// 注册新用户
userRouter.post('/register', async (req: Request, res: Response) => {
  const { username } = req.body;

  if (!username || typeof username !== 'string' || username.trim().length === 0) {
    res.status(400).json({ error: '用户名不能为空' });
    return;
  }

  if (username.trim().length < 3 || username.trim().length > 30) {
    res.status(400).json({ error: '用户名长度需要 3-30 个字符' });
    return;
  }

  // 检查用户名是否已存在
  const existing = db.findUserByUsername(username.trim());
  if (existing) {
    res.status(409).json({ error: '用户名已存在' });
    return;
  }

  const defaultPassword = 'abcd1234';
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const user = db.createUser({
    id: uuidv4(),
    username: username.trim(),
    passwordHash,
    mustChangePassword: true,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({
    id: user.id,
    username: user.username,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    message: `用户创建成功，默认密码为：${defaultPassword}`,
  });
});

// 登录
userRouter.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ error: '请输入用户名和密码' });
    return;
  }

  const user = db.findUserByUsername(username);
  if (!user) {
    res.status(401).json({ error: '用户名或密码错误' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: '用户名或密码错误' });
    return;
  }

  const token = generateToken({ userId: user.id, username: user.username });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
    },
  });
});

// 获取当前用户信息
userRouter.get('/me', authMiddleware, (req: Request, res: Response) => {
  const user = db.findUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  res.json({
    id: user.id,
    username: user.username,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  });
});

// 修改密码
userRouter.post('/change-password', authMiddleware, async (req: Request, res: Response) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    res.status(400).json({ error: '请输入旧密码和新密码' });
    return;
  }

  const user = db.findUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  // 验证旧密码
  const valid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: '旧密码错误' });
    return;
  }

  // 密码强度校验：8位以上，大小写字母、数字、特殊符号至少三种
  if (newPassword.length < 8) {
    res.status(400).json({ error: '新密码长度至少 8 位' });
    return;
  }

  let categories = 0;
  if (/[a-z]/.test(newPassword)) categories++;
  if (/[A-Z]/.test(newPassword)) categories++;
  if (/[0-9]/.test(newPassword)) categories++;
  if (/[^a-zA-Z0-9]/.test(newPassword)) categories++;

  if (categories < 3) {
    res.status(400).json({
      error: '密码强度不足，需包含大写字母、小写字母、数字、特殊符号中至少三种',
    });
    return;
  }

  // 新密码不能与旧密码相同
  const sameAsOld = await bcrypt.compare(newPassword, user.passwordHash);
  if (sameAsOld) {
    res.status(400).json({ error: '新密码不能与旧密码相同' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  db.updateUser(user.id, { passwordHash, mustChangePassword: false });

  res.json({ message: '密码修改成功' });
});

// 管理员获取所有用户列表
userRouter.get('/all', authMiddleware, (_req: Request, res: Response) => {
  const users = db.getAllUsers().map(u => ({
    id: u.id,
    username: u.username,
    mustChangePassword: u.mustChangePassword,
    createdAt: u.createdAt,
  }));
  res.json(users);
});
