import { Router, Request, Response } from 'express';
import { config } from '../config.js';
import { garminService } from '../services/garmin.js';
import { stravaService } from '../services/strava.js';

export const authRouter = Router();

authRouter.get('/garmin', (_req: Request, res: Response) => {
  // Garmin API 需要 OAuth 1.0a 认证，且需要单独申请开发者权限
  // 若未配置凭证，显示提示页引导用户使用文件上传方式
  if (!config.garmin.clientId || !config.garmin.clientSecret) {
    res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Garmin 连接设置</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0B0D14;color:#E0E0E0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
  .card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:40px;max-width:480px;text-align:center}
  .icon{font-size:48px;margin-bottom:16px}
  h2{color:#fff;font-size:20px;margin-bottom:8px}
  p{color:#888;font-size:14px;line-height:1.6;margin-bottom:24px}
  .steps{text-align:left;background:rgba(0,130,201,0.08);border:1px solid rgba(0,130,201,0.15);border-radius:12px;padding:20px;margin-bottom:24px}
  .steps ol{list-style-position:inside;font-size:13px;line-height:2;color:#AAA}
  .steps ol li{margin-bottom:4px}
  .steps strong{color:#4ECDC4}
  .btn{display:inline-block;background:rgba(78,205,196,0.15);color:#4ECDC4;border:1px solid rgba(78,205,196,0.25);padding:10px 24px;border-radius:10px;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;transition:all .2s}
  .btn:hover{background:rgba(78,205,196,0.25)}
  .env-example{background:#111;color:#4ECDC4;padding:12px 16px;border-radius:8px;font-family:monospace;font-size:12px;margin-bottom:20px;text-align:left;overflow-x:auto}
</style></head>
<body>
<div class="card">
  <div class="icon">⌚</div>
  <h2>Garmin 账号连接</h2>
  <p>Garmin API 需要开发者申请和单独配置凭证后才能使用。以下是设置步骤：</p>
  <div class="steps">
    <ol>
      <li>访问 <strong>developer.garmin.com</strong> 申请 API 权限</li>
      <li>获取 <strong>Consumer Key</strong> 和 <strong>Consumer Secret</strong></li>
      <li>在服务端 <code>.env</code> 文件中配置：</li>
    </ol>
  </div>
  <div class="env-example">GARMIN_CLIENT_ID=your_consumer_key<br>GARMIN_CLIENT_SECRET=your_consumer_secret</div>
  <p style="font-size:12px;color:#666;margin-bottom:16px">💡 <strong>推荐方式：</strong>从 Garmin Connect 网页版导出 GPX/FIT 文件，直接拖拽到 TrackStudio 上传即可，无需额外配置。</p>
  <button class="btn" onclick="window.close()">关闭窗口</button>
</div>
</body></html>`);
    return;
  }

  // Garmin Health API 使用 OAuth 1.0a 流程
  // 授权地址为 connect.garmin.com/oauthConfirm
  // 此处使用 OAuth 2.0 兼容模式重定向
  const redirectUri = `${config.frontendUrl}/api/auth/callback?provider=garmin`;
  const params = new URLSearchParams({
    client_id: config.garmin.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'activity:read_all',
  });
  res.redirect(`https://connect.garmin.com/oauthConfirm?${params.toString()}`);
});

authRouter.get('/strava', (_req: Request, res: Response) => {
  if (!config.strava.clientId || !config.strava.clientSecret) {
    res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Strava 连接设置</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0B0D14;color:#E0E0E0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
  .card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:40px;max-width:480px;text-align:center}
  .icon{font-size:48px;margin-bottom:16px}
  h2{color:#fff;font-size:20px;margin-bottom:8px}
  p{color:#888;font-size:14px;line-height:1.6;margin-bottom:24px}
  .steps{text-align:left;background:rgba(252,76,2,0.08);border:1px solid rgba(252,76,2,0.15);border-radius:12px;padding:20px;margin-bottom:24px}
  .steps ol{list-style-position:inside;font-size:13px;line-height:2;color:#AAA}
  .steps strong{color:#FC4C02}
  .env-example{background:#111;color:#FC4C02;padding:12px 16px;border-radius:8px;font-family:monospace;font-size:12px;margin-bottom:20px;text-align:left;overflow-x:auto}
  .btn{display:inline-block;background:rgba(252,76,2,0.15);color:#FC4C02;border:1px solid rgba(252,76,2,0.25);padding:10px 24px;border-radius:10px;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;transition:all .2s}
  .btn:hover{background:rgba(252,76,2,0.25)}
</style></head>
<body>
<div class="card">
  <div class="icon">🏃</div>
  <h2>Strava 账号连接</h2>
  <p>Strava 需要 API 凭证才能使用。免费获取步骤：</p>
  <div class="steps">
    <ol>
      <li>访问 <strong>strava.com/settings/api</strong></li>
      <li>创建 API 应用，获取 <strong>Client ID</strong> 和 <strong>Client Secret</strong></li>
      <li>在服务端 <code>.env</code> 文件中配置：</li>
    </ol>
  </div>
  <div class="env-example">STRAVA_CLIENT_ID=your_client_id<br>STRAVA_CLIENT_SECRET=your_client_secret</div>
  <p style="font-size:12px;color:#666;margin-bottom:16px">💡 <strong>提示：</strong>也可从 Strava 网页导出 GPX 文件，拖拽到 TrackStudio 上传。</p>
  <button class="btn" onclick="window.close()">关闭窗口</button>
</div>
</body></html>`);
    return;
  }

  const redirectUri = `${config.frontendUrl}/api/auth/callback?provider=strava`;
  const scope = 'read,activity:read_all';
  const params = new URLSearchParams({
    client_id: config.strava.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope,
    approval_prompt: 'auto',
  });
  res.redirect(`https://www.strava.com/oauth/authorize?${params.toString()}`);
});

authRouter.get('/callback', async (req: Request, res: Response) => {
  const { code, provider } = req.query;

  if (!code || !provider) {
    res.status(400).send('Missing code or provider');
    return;
  }

  try {
    if (provider === 'garmin') {
      await garminService.exchangeToken(code as string);
    } else if (provider === 'strava') {
      await stravaService.exchangeToken(code as string);
    }

    res.send(`
      <html>
        <head><style>body{background:#0F1117;color:#4ECDC4;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}</style></head>
        <body><div><h2>授权成功</h2><p>窗口即将关闭...</p></div><script>window.close();</script></body>
      </html>
    `);
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.send(`
      <html>
        <head><style>body{background:#0F1117;color:#EF4444;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}</style></head>
        <body><div><h2>授权失败</h2><p>请重试</p></div><script>setTimeout(()=>window.close(),2000);</script></body>
      </html>
    `);
  }
});

authRouter.get('/status', (_req: Request, res: Response) => {
  res.json({
    garmin: garminService.hasToken(),
    strava: stravaService.hasToken(),
  });
});
