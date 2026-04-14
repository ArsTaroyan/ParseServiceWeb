export interface CookieOptions {
  path?: string;
  maxAgeSeconds?: number;
  expires?: Date;
  sameSite?: 'Strict' | 'Lax' | 'None';
  secure?: boolean;
}

function splitCookies(cookieHeader: string): string[] {
  if (!cookieHeader.trim()) return [];
  return cookieHeader.split(';').map((part) => part.trim()).filter(Boolean);
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;

  const encodedName = encodeURIComponent(name);
  const targetPrefix = `${encodedName}=`;

  for (const cookiePart of splitCookies(document.cookie)) {
    if (!cookiePart.startsWith(targetPrefix)) continue;

    const rawValue = cookiePart.slice(targetPrefix.length);
    if (!rawValue) return '';

    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return null;
}

export function setCookie(name: string, value: string, options: CookieOptions = {}): void {
  if (typeof document === 'undefined') return;

  const encodedName = encodeURIComponent(name);
  const encodedValue = encodeURIComponent(value);

  const parts = [`${encodedName}=${encodedValue}`];
  parts.push(`Path=${options.path ?? '/'}`);

  if (options.maxAgeSeconds !== undefined) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }
  if (options.secure) {
    parts.push('Secure');
  }

  document.cookie = parts.join('; ');
}

export function removeCookie(name: string, path = '/'): void {
  setCookie(name, '', {
    path,
    maxAgeSeconds: 0,
    expires: new Date(0),
  });
}
