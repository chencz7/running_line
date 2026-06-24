import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { proxyRouter } from './routes/proxy.js';
import { userRouter } from './routes/users.js';
import { trackRouter } from './routes/tracks.js';

const app = express();

app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));

// 增大 body 限制以支持轨迹数据（含大量坐标点）
app.use(express.json({ limit: '50mb' }));

app.use('/api/auth', authRouter);
app.use('/api/proxy', proxyRouter);
app.use('/api/users', userRouter);
app.use('/api/tracks', trackRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
