import axios from 'axios';
import { config } from '../config.js';

class StravaService {
  private token: string | null = null;
  private refreshToken: string | null = null;
  private expiresAt: number = 0;

  hasToken(): boolean {
    return this.token !== null && Date.now() < this.expiresAt;
  }

  async exchangeToken(code: string): Promise<void> {
    const response = await axios.post('https://www.strava.com/oauth/token', {
      client_id: config.strava.clientId,
      client_secret: config.strava.clientSecret,
      code,
      grant_type: 'authorization_code',
    });

    this.token = response.data.access_token;
    this.refreshToken = response.data.refresh_token;
    this.expiresAt = response.data.expires_at * 1000;
  }

  async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) throw new Error('No refresh token available');

    const response = await axios.post('https://www.strava.com/oauth/token', {
      client_id: config.strava.clientId,
      client_secret: config.strava.clientSecret,
      refresh_token: this.refreshToken,
      grant_type: 'refresh_token',
    });

    this.token = response.data.access_token;
    this.refreshToken = response.data.refresh_token;
    this.expiresAt = response.data.expires_at * 1000;
  }

  async getActivities(page: number = 1, perPage: number = 30): Promise<any[]> {
    if (!this.hasToken()) {
      await this.refreshAccessToken().catch(() => {
        throw new Error('Not authenticated with Strava');
      });
    }

    const response = await axios.get('https://www.strava.com/api/v3/athlete/activities', {
      headers: { Authorization: `Bearer ${this.token}` },
      params: { page, per_page: perPage },
    });

    return response.data;
  }
}

export const stravaService = new StravaService();
