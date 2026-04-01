const ACCESS_TOKEN_KEYS = [
  'parse_service_access_token',
  'access_token',
  'accessToken',
  'token',
] as const;

type TokenClaims = Record<string, unknown>;

interface AccessTokenContext {
  token: string | null;
  claims: TokenClaims | null;
  displayName: string | null;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function normalizeTokenString(token: string): string | null {
  const trimmed = token.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;

  const normalized = trimmed.replace(/^Bearer\s+/i, '').trim();
  return normalized || null;
}

function getStorageValue(key: string): string | null {
  if (typeof window === 'undefined') return null;

  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const value = storage.getItem(key);
      if (value) return value;
    } catch {
      // ignore storage read errors
    }
  }

  return null;
}

function getStoredAccessToken(): string | null {
  for (const key of ACCESS_TOKEN_KEYS) {
    const value = getStorageValue(key);
    if (!value) continue;

    const normalized = normalizeTokenString(value);
    if (normalized) return normalized;
  }

  return null;
}

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function decodeJwtClaims(token: string): TokenClaims | null {
  const parts = token.split('.');
  if (parts.length < 2) return null;

  const payloadRaw = decodeBase64Url(parts[1]);
  if (!payloadRaw) return null;

  try {
    const parsed = JSON.parse(payloadRaw) as unknown;
    return toRecord(parsed);
  } catch {
    return null;
  }
}

function extractString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function extractDisplayName(claims: TokenClaims | null): string | null {
  if (!claims) return null;

  const candidateKeys = [
    'name',
    'username',
    'login',
    'preferred_username',
    'email',
  ] as const;

  for (const key of candidateKeys) {
    const value = extractString(claims[key]);
    if (value) return value;
  }

  const user = toRecord(claims.user);
  if (!user) return null;

  for (const key of candidateKeys) {
    const value = extractString(user[key]);
    if (value) return value;
  }

  return null;
}

export function getAccessTokenContext(): AccessTokenContext {
  const token = getStoredAccessToken();
  if (!token) {
    return {
      token: null,
      claims: null,
      displayName: null,
    };
  }

  const claims = decodeJwtClaims(token);

  return {
    token,
    claims,
    displayName: extractDisplayName(claims),
  };
}
