const API_BASE_URL = 'http://192.168.5.9:3000/api/v1';
const ACCESS_TOKEN_KEY = 'parse_service_access_token';
const REFRESH_TOKEN_KEY = 'parse_service_refresh_token';
const API_TOKEN_KEY = 'parse_service_api_token';
const USER_ID_STORAGE_KEY = 'parse_service_user_id';
const LOGIN_STORAGE_KEY = 'parse_service_login';
const ROLE_STORAGE_KEY = 'parse_service_role';
const PARSER_ACCESS_IDS_STORAGE_KEY = 'parse_service_parser_access_ids';
const REFRESH_PATH = '/auth/refresh';

const DEV_SEED_REFRESH_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEzLCJpYXQiOjE3NzUwNTM2MDUsImV4cCI6MTc3NTY1ODQwNX0.-wafKJhXsIQJBdfsWOnjc7VzLacQu6He_mjHIBZpPp4';

if (typeof window !== 'undefined' && !localStorage.getItem(REFRESH_TOKEN_KEY)) {
  localStorage.setItem(REFRESH_TOKEN_KEY, DEV_SEED_REFRESH_TOKEN);
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  _retry?: boolean;
}

interface RefreshResponse {
  user?: Record<string, unknown>;
  accessToken?: string;
  refreshToken?: string;
  access_token?: string;
  refresh_token?: string;
  data?: Record<string, unknown>;
}

let refreshPromise: Promise<string> | null = null;

function isRefreshPath(path: string): boolean {
  return path === REFRESH_PATH;
}

function buildRequestUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_BASE_URL}${path}`;
}

function normalizeTokenString(token: string): string | null {
  const trimmed = token.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;

  const normalized = trimmed.replace(/^Bearer\s+/i, '').trim();
  return normalized || null;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function getStorages(): Storage[] {
  if (typeof window === 'undefined') return [];
  return [window.localStorage, window.sessionStorage];
}

function getStorageValue(key: string): string | null {
  for (const storage of getStorages()) {
    try {
      const value = storage.getItem(key);
      if (value) return value;
    } catch {
      // ignore storage read errors
    }
  }
  return null;
}

function setStorageValue(key: string, value: string): void {
  for (const storage of getStorages()) {
    try {
      storage.setItem(key, value);
      return;
    } catch {
      // try next storage
    }
  }
}

function removeStorageValue(key: string): void {
  for (const storage of getStorages()) {
    try {
      storage.removeItem(key);
    } catch {
      // ignore storage cleanup errors
    }
  }
}

function saveUserContextFromRefresh(payload: Record<string, unknown> | null): void {
  if (!payload) return;

  const userId = payload.id;
  if (typeof userId === 'string' || typeof userId === 'number') {
    setStorageValue(USER_ID_STORAGE_KEY, String(userId));
  }

  const username =
    typeof payload.username === 'string' && payload.username.trim()
      ? payload.username.trim()
      : null;
  const email =
    typeof payload.email === 'string' && payload.email.trim()
      ? payload.email.trim()
      : null;
  const role =
    typeof payload.role === 'string' && payload.role.trim()
      ? payload.role.trim()
      : null;

  if (username || email) {
    setStorageValue(LOGIN_STORAGE_KEY, username ?? email ?? '');
  }
  if (role) {
    setStorageValue(ROLE_STORAGE_KEY, role);
  }

  const parserAccessRaw = payload.parserAccessIds ?? payload.parserAccessId;
  if (Array.isArray(parserAccessRaw)) {
    const parserAccessIds = parserAccessRaw
      .map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''))
      .filter(Boolean)
      .join(',');
    if (parserAccessIds) {
      setStorageValue(PARSER_ACCESS_IDS_STORAGE_KEY, parserAccessIds);
    }
  } else if (typeof parserAccessRaw === 'string' && parserAccessRaw.trim()) {
    setStorageValue(PARSER_ACCESS_IDS_STORAGE_KEY, parserAccessRaw.trim());
  }
}

function getStoredAccessToken(): string | null {
  const rawValue = getStorageValue(ACCESS_TOKEN_KEY);
  return rawValue ? normalizeTokenString(rawValue) : null;
}

function getStoredRefreshToken(): string | null {
  const rawValue = getStorageValue(REFRESH_TOKEN_KEY);
  return rawValue ? normalizeTokenString(rawValue) : null;
}

export function getApiToken(): string | null {
  const rawValue = getStorageValue(API_TOKEN_KEY);
  return rawValue ? normalizeTokenString(rawValue) : null;
}

export function getAuthToken(): string | null {
  return getStoredAccessToken() ?? getApiToken();
}

export function setAuthTokens(accessToken: string, refreshToken?: string): void {
  const normalizedAccessToken = normalizeTokenString(accessToken);
  if (normalizedAccessToken) {
    setStorageValue(ACCESS_TOKEN_KEY, normalizedAccessToken);
  }

  if (refreshToken !== undefined) {
    const normalizedRefreshToken = normalizeTokenString(refreshToken);
    if (normalizedRefreshToken) {
      setStorageValue(REFRESH_TOKEN_KEY, normalizedRefreshToken);
    }
  }
}

export function setApiToken(token: string): void {
  const normalizedApiToken = normalizeTokenString(token);
  if (!normalizedApiToken) return;
  setStorageValue(API_TOKEN_KEY, normalizedApiToken);
}

export function clearAuthTokens(): void {
  removeStorageValue(ACCESS_TOKEN_KEY);
  removeStorageValue(REFRESH_TOKEN_KEY);
}

async function getResponseErrorMessage(response: Response): Promise<string> {
  try {
    const payload = await response.clone().json();
    if (typeof payload?.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (Array.isArray(payload?.message) && payload.message.length) {
      return String(payload.message[0]);
    }
  } catch {
    // fallback to plain text
  }

  const text = await response.text().catch(() => '');
  return text || `Request failed with status ${response.status}`;
}

async function requestWithPreparedOptions(
  path: string,
  options: RequestOptions = {},
): Promise<Response> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  const shouldAttachAuth =
    !options.skipAuth && !isRefreshPath(path) && !headers.has('Authorization');
  if (shouldAttachAuth) {
    const tokenForRequest = getAuthToken();
    if (tokenForRequest) {
      headers.set('Authorization', `Bearer ${tokenForRequest}`);
    }
  }

  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  const { body: _body, skipAuth: _skipAuth, _retry: _retry, ...fetchOptions } = options;

  return fetch(buildRequestUrl(path), {
    ...fetchOptions,
    cache: method === 'GET' ? 'no-store' : fetchOptions.cache,
    headers,
    body,
  });
}

function extractRefreshTokens(payload: unknown): {
  accessToken: string | null;
  refreshToken: string | null;
  user: Record<string, unknown> | null;
} {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { accessToken: null, refreshToken: null, user: null };
  }

  const record = payload as Record<string, unknown>;
  const dataRecord = toRecord(record.data);
  const source = dataRecord ?? record;

  const accessTokenRaw =
    typeof source.accessToken === 'string'
      ? source.accessToken
      : typeof source.access_token === 'string'
        ? source.access_token
        : null;

  const refreshTokenRaw =
    typeof source.refreshToken === 'string'
      ? source.refreshToken
      : typeof source.refresh_token === 'string'
        ? source.refresh_token
        : null;

  const userRaw = toRecord(source.user) ?? toRecord(record.user);

  return {
    accessToken: accessTokenRaw ? normalizeTokenString(accessTokenRaw) : null,
    refreshToken: refreshTokenRaw ? normalizeTokenString(refreshTokenRaw) : null,
    user: userRaw,
  };
}

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      throw new Error('Refresh token is missing');
    }

    const response = await requestWithPreparedOptions(REFRESH_PATH, {
      method: 'POST',
      skipAuth: true,
      body: { refreshToken },
    });

    if (!response.ok) {
      clearAuthTokens();
      throw new Error(`Refresh failed: ${await getResponseErrorMessage(response)}`);
    }

    let payload: RefreshResponse | null = null;
    try {
      payload = (await response.json()) as RefreshResponse;
    } catch {
      clearAuthTokens();
      throw new Error('Refresh failed: invalid JSON response');
    }

    const extracted = extractRefreshTokens(payload);
    if (!extracted.accessToken) {
      clearAuthTokens();
      throw new Error('Refresh failed: accessToken is missing in response');
    }

    setAuthTokens(extracted.accessToken, extracted.refreshToken ?? refreshToken);
    saveUserContextFromRefresh(extracted.user);
    return extracted.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const isRefresh = isRefreshPath(path);
  let response = await requestWithPreparedOptions(path, {
    ...options,
    skipAuth: options.skipAuth || isRefresh,
  });

  const shouldTryRefresh =
    response.status === 401 &&
    !isRefresh &&
    !options.skipAuth &&
    !options._retry;

  if (shouldTryRefresh) {
    await refreshAccessToken();
    response = await requestWithPreparedOptions(path, {
      ...options,
      _retry: true,
    });
  }

  if (!response.ok) {
    throw new Error(await getResponseErrorMessage(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength === '0') {
    return undefined as T;
  }

  const rawBody = await response.text().catch(() => '');
  if (!rawBody.trim()) {
    return undefined as T;
  }

  return JSON.parse(rawBody) as T;
}

export function buildApiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}
