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
  allowedParserIds: Set<string> | null;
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

function normalizeParserId(value: string): string {
  return value.trim().toLowerCase();
}

function parseStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item : typeof item === 'number' ? String(item) : ''))
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(/[\s,;|]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function addParserValues(target: Set<string>, value: unknown): void {
  for (const item of parseStringList(value)) {
    const normalized = normalizeParserId(item);
    if (!normalized) continue;
    if (normalized === '*' || normalized === 'all' || normalized === 'parsers:*') {
      target.clear();
      return;
    }
    target.add(normalized);
  }
}

function extractParserIdsFromPermissions(value: unknown): Set<string> {
  const result = new Set<string>();

  if (!Array.isArray(value)) return result;

  for (const item of value) {
    if (typeof item !== 'string') continue;

    const normalized = item.trim().toLowerCase();
    if (!normalized) continue;

    if (normalized === '*' || normalized === 'all' || normalized.endsWith(':*')) {
      result.clear();
      return result;
    }

    const match = normalized.match(/(?:parser|parsers|download)[:._-]([a-z0-9_-]+)/i);
    if (match?.[1]) {
      result.add(match[1]);
    }
  }

  return result;
}

function extractAllowedParserIds(claims: TokenClaims | null): Set<string> | null {
  if (!claims) return null;

  const userClaims = toRecord(claims.user);
  const explicitAccessIdsRaw =
    claims.parserAccessIds ??
    claims.parserAccessId ??
    userClaims?.parserAccessIds ??
    userClaims?.parserAccessId;
  if (explicitAccessIdsRaw !== undefined) {
    const explicitAccessIds = new Set<string>();
    addParserValues(explicitAccessIds, explicitAccessIdsRaw);
    return explicitAccessIds;
  }

  const parserClaimKeys = [
    'parserAccessIds',
    'parserAccessId',
    'parsers',
    'parserIds',
    'allowedParsers',
    'allowedParserIds',
    'accessibleParsers',
    'downloadParsers',
    'availableParsers',
  ] as const;

  const direct = new Set<string>();
  for (const key of parserClaimKeys) {
    addParserValues(direct, claims[key]);
    if (!direct.size && (claims[key] === '*' || claims[key] === 'all')) {
      return null;
    }
  }

  if (direct.size > 0) {
    return direct;
  }

  const accessRecord = toRecord(claims.access);
  if (accessRecord) {
    const fromAccess = new Set<string>();
    for (const key of parserClaimKeys) {
      addParserValues(fromAccess, accessRecord[key]);
    }
    if (fromAccess.size > 0) {
      return fromAccess;
    }
  }

  const permissionIds = extractParserIdsFromPermissions(claims.permissions);
  if (permissionIds.size > 0) {
    return permissionIds;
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
      allowedParserIds: null,
    };
  }

  const claims = decodeJwtClaims(token);

  return {
    token,
    claims,
    displayName: extractDisplayName(claims),
    allowedParserIds: extractAllowedParserIds(claims),
  };
}

export function canUseParserFromToken(
  parserId: string,
  allowedParserIds: Set<string> | null,
): boolean {
  if (!allowedParserIds) {
    return true;
  }
  const normalizedParserId = normalizeParserId(parserId);
  if (!normalizedParserId) return false;
  return allowedParserIds.has(normalizedParserId);
}
