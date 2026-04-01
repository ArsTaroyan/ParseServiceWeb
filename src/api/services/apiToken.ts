import type { ApiInfo } from '../../types';
import { apiRequest, getApiToken, setApiToken } from '../client';

export async function getApiInfoForCurrentUser(): Promise<ApiInfo> {
  const token = getApiToken();
  return {
    token,
    totalRequests: 0,
    todayRequests: 0,
  };
}

export async function generateApiTokenForCurrentUser(): Promise<string> {
  const result = await apiRequest<{ token?: string }>('/auth/api-token', {
    method: 'POST',
  });

  const token = result?.token;
  if (!token) {
    throw new Error('API token is missing in response');
  }

  setApiToken(token);
  return token;
}
