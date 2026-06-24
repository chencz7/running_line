import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'track-studio-default-secret-change-in-production',
  garmin: {
    clientId: process.env.GARMIN_CLIENT_ID || '',
    clientSecret: process.env.GARMIN_CLIENT_SECRET || '',
  },
  strava: {
    clientId: process.env.STRAVA_CLIENT_ID || '',
    clientSecret: process.env.STRAVA_CLIENT_SECRET || '',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};
