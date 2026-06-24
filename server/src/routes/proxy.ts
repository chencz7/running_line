import { Router, Request, Response } from 'express';
import { garminService } from '../services/garmin.js';
import { stravaService } from '../services/strava.js';

export const proxyRouter = Router();

proxyRouter.get('/strava/activities', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 30;
    const activities = await stravaService.getActivities(page, perPage);
    res.json(activities);
  } catch (err) {
    console.error('Strava proxy error:', err);
    res.status(502).json({ error: 'Failed to fetch Strava activities' });
  }
});

proxyRouter.get('/garmin/activities', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 0;
    const limit = parseInt(req.query.limit as string) || 20;
    const activities = await garminService.getActivities(page, limit);
    res.json(activities);
  } catch (err) {
    console.error('Garmin proxy error:', err);
    res.status(502).json({ error: 'Failed to fetch Garmin activities' });
  }
});
