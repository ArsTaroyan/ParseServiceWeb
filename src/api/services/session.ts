import { getAccessTokenContext } from '../../auth/accessToken';

const USER_ID_STORAGE_KEY = 'parse_service_user_id';
const LOGIN_STORAGE_KEY = 'parse_service_login';
const ROLE_STORAGE_KEY = 'parse_service_role';

let cachedUserId: string | null = null;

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

export async function resolveCurrentUserId(options?: {
  forceRefresh?: boolean;
}): Promise<string> {
  const forceRefresh = options?.forceRefresh ?? false;

  if (!forceRefresh && cachedUserId) {
    return cachedUserId;
  }

  const envUserId = (import.meta.env.VITE_USER_ID as string | undefined)?.trim();
  if (envUserId) {
    cachedUserId = envUserId;
    setStorageValue(USER_ID_STORAGE_KEY, envUserId);
    return envUserId;
  }

  const storedUserId = getStorageValue(USER_ID_STORAGE_KEY)?.trim();
  if (storedUserId) {
    cachedUserId = storedUserId;
    return storedUserId;
  }

  throw new Error('Не удалось определить userId. Укажите VITE_USER_ID или выполните вход заново.');
}

export async function resolveCurrentUserLogin(): Promise<string> {
  const tokenName = getAccessTokenContext().displayName;
  if (tokenName) {
    setStorageValue(LOGIN_STORAGE_KEY, tokenName);
    setStorageValue(ROLE_STORAGE_KEY, 'user');
    return tokenName;
  }

  const storedLogin = getStorageValue(LOGIN_STORAGE_KEY)?.trim();
  if (storedLogin) {
    return storedLogin;
  }

  const envLogin = (import.meta.env.VITE_USER_LOGIN as string | undefined)?.trim();
  if (envLogin) {
    setStorageValue(LOGIN_STORAGE_KEY, envLogin);
    setStorageValue(ROLE_STORAGE_KEY, 'user');
    return envLogin;
  }

  return 'user';
}
