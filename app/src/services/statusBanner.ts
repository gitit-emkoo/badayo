import { api } from './api';

export interface StatusBanner {
  level: 'healthy' | 'warning' | 'critical';
  message: string;
  updatedAt: string;
  details?: Record<string, any>;
}

export async function fetchStatusBanner(): Promise<StatusBanner> {
  const response = await api.get('/v1/status/banner');
  return response.data;
}


