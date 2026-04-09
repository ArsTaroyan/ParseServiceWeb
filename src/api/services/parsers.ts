import type { ExportFormat, Parser } from '../../types';
import { apiRequest, buildApiUrl, getAuthToken } from '../client';

type BackendFormat = 'json' | 'csv' | 'xlsx' | 'xml';

interface RawParser {
  id?: string | number | null;
  parserId?: string | number | null;
  name?: string | null;
  parserName?: string | null;
  title?: string | null;
  description?: string | null;
  slug?: string | null;
  parserPrefix?: string | null;
  prefix?: string | null;
  category?: string | null;
  group?: string | null;
  type?: string | null;
  isActive?: boolean | null;
  active?: boolean | null;
  icon?: string | null;
  supportedFormats?: unknown;
  formats?: unknown;
  exportFormats?: unknown;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toExportFormat(value: BackendFormat): ExportFormat {
  switch (value) {
    case 'csv':
      return 'CSV';
    case 'xlsx':
      return 'XLSX';
    case 'xml':
      return 'XML';
    default:
      return 'JSON';
  }
}

function toBackendFormat(value: ExportFormat): BackendFormat {
  switch (value) {
    case 'CSV':
      return 'csv';
    case 'XLSX':
      return 'xlsx';
    case 'XML':
      return 'xml';
    default:
      return 'json';
  }
}

function normalizeParserFormats(value: unknown): ExportFormat[] {
  const rawFormats = Array.isArray(value)
    ? value.map((item) => String(item))
    : typeof value === 'string'
      ? value.split(/[,\s]+/)
      : [];

  const unique = new Set<ExportFormat>();
  for (const rawFormat of rawFormats) {
    const format = rawFormat.trim().toLowerCase();
    if (format === 'json' || format === 'csv' || format === 'xlsx' || format === 'xml') {
      unique.add(toExportFormat(format as BackendFormat));
    }
  }

  return unique.size > 0 ? Array.from(unique) : [];
}

function normalizeParserId(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  return null;
}

function isRawParser(value: unknown): value is RawParser {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    ('id' in (value as Record<string, unknown>) ||
      'parserId' in (value as Record<string, unknown>) ||
      'name' in (value as Record<string, unknown>) ||
      'parserName' in (value as Record<string, unknown>) ||
      'parserPrefix' in (value as Record<string, unknown>) ||
      'slug' in (value as Record<string, unknown>))
  );
}

function extractParsers(payload: unknown): RawParser[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRawParser);
  }

  const record = toRecord(payload);
  if (!record) return [];

  const keys = ['items', 'parsers', 'data', 'results', 'rows'] as const;

  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      return value.filter(isRawParser);
    }
  }

  for (const key of ['data', 'result'] as const) {
    const nested = toRecord(record[key]);
    if (!nested) continue;

    for (const candidateKey of keys) {
      const value = nested[candidateKey];
      if (Array.isArray(value)) {
        return value.filter(isRawParser);
      }
    }
  }

  if (isRawParser(record)) {
    return [record];
  }

  return [];
}

function extractParserAccessIds(payload: unknown): string[] {
  const uniqueIds = new Set<string>();

  const collectFromArray = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    for (const rawId of value) {
      const parserId = normalizeParserId(rawId);
      if (parserId) uniqueIds.add(parserId);
    }
  };

  const payloadRecord = toRecord(payload);
  const candidates: Array<Record<string, unknown>> = [];

  if (payloadRecord) {
    candidates.push(payloadRecord);

    const nestedData = toRecord(payloadRecord.data);
    if (nestedData) candidates.push(nestedData);

    const nestedResult = toRecord(payloadRecord.result);
    if (nestedResult) candidates.push(nestedResult);
  }

  for (const candidate of candidates) {
    collectFromArray(candidate.parserAccessIds);
    collectFromArray(candidate.parserIds);
    collectFromArray(candidate.accessIds);
  }

  const accessParsers = extractParsers(payload).map(normalizeParser);
  for (const parser of accessParsers) {
    uniqueIds.add(String(parser.id));
  }

  return Array.from(uniqueIds);
}

function normalizeParser(raw: RawParser): Parser {
  const resolvedId = String(raw.id ?? raw.parserId ?? raw.slug ?? raw.parserPrefix ?? '');
  const resolvedName =
    raw.name?.trim() ||
    raw.parserName?.trim() ||
    raw.title?.trim() ||
    raw.parserPrefix?.trim() ||
    raw.slug?.trim() ||
    `parser-${resolvedId || 'unknown'}`;

  const resolvedCategory = raw.category?.trim() || raw.group?.trim() || raw.type?.trim() || 'Общее';
  const resolvedParserPrefix =
    raw.parserPrefix?.trim() || raw.prefix?.trim() || raw.slug?.trim() || resolvedId;
  const resolvedIsActive =
    typeof raw.isActive === 'boolean'
      ? raw.isActive
      : typeof raw.active === 'boolean'
        ? raw.active
        : true;

  return {
    id: resolvedId || resolvedName.toLowerCase().replace(/\s+/g, '_'),
    name: resolvedName,
    description: raw.description?.trim() || '',
    type: resolvedCategory,
    category: resolvedCategory,
    parserPrefix: resolvedParserPrefix,
    isActive: resolvedIsActive,
    icon: raw.icon ?? undefined,
    supportedFormats: normalizeParserFormats(
      raw.supportedFormats ?? raw.formats ?? raw.exportFormats,
    ),
  };
}

function extractFilename(dispositionHeader: string | null, fallback: string): string {
  if (!dispositionHeader) {
    return fallback;
  }

  const utf8Match = dispositionHeader.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }

  const plainMatch = dispositionHeader.match(/filename="?([^"]+)"?/i);
  return plainMatch?.[1] || fallback;
}

export async function getParsersForCurrentUser(): Promise<Parser[]> {
  return apiRequest<unknown>('/parsers').then((payload) => {
    return extractParsers(payload).map(normalizeParser);
  });
}

export async function getParserAccessIdsForCurrentUser(): Promise<string[]> {
  return apiRequest<unknown>('/parsers/my-access').then((payload) => {
    return extractParserAccessIds(payload);
  });
}

export async function runParserForCurrentUser(
  parserId: string,
  format: ExportFormat,
): Promise<void> {
  const authToken = getAuthToken();
  if (!authToken) {
    throw new Error('Authorization token is missing');
  }

  const backendFormat = toBackendFormat(format);
  const normalizedParserId = /^\d+$/.test(parserId) ? Number(parserId) : parserId;

  const response = await fetch(buildApiUrl('/parsers/download'), {
    method: 'POST',
    headers: {
      Accept: 'application/octet-stream',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      parserId: normalizedParserId,
      format: backendFormat,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(errorText || `Failed to download parser result (${response.status})`);
  }

  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  const blobResponse = await response.blob();
  const blob = new Blob([blobResponse], { type: contentType });
  const fallbackName = `parser-${parserId}.${backendFormat}`;
  const filename = extractFilename(response.headers.get('Content-Disposition'), fallbackName);

  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(blobUrl);
}
