import axios from 'axios';
import { config } from '../config.js';

class GarminService {
  private token: string | null = null;
  private tokenSecret: string | null = null;

  hasToken(): boolean {
    return this.token !== null;
  }

  async exchangeToken(code: string): Promise<void> {
    const response = await axios.post(
      'https://connectapi.garmin.com/oauth-service/oauth/token',
      new URLSearchParams({
        client_id: config.garmin.clientId,
        client_secret: config.garmin.clientSecret,
        code,
        grant_type: 'authorization_code',
      }).toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    this.token = response.data.access_token;
    this.tokenSecret = response.data.token_secret;
  }

  async getActivities(startIndex: number = 0, limit: number = 20): Promise<any[]> {
    if (!this.token) {
      throw new Error('Not authenticated with Garmin');
    }

    const response = await axios.get(
      'https://connectapi.garmin.com/activitylist-service/activities',
      {
        headers: { Authorization: `Bearer ${this.token}` },
        params: { start: startIndex, limit },
      }
    );

    return response.data;
  }
}

export const garminService = new GarminService();
