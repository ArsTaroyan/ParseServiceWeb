import type {
  ActiveJob,
  ApiInfo,
  DashboardStats,
  DownloadFile,
  ExportFormat,
  HistoryEntry,
  Parser,
  ParserStatus,
  PopularParser,
} from '../types';
import { apiRequest, buildApiUrl, getAuthToken, setApiToken } from './client';

interface AdminUser {
  id: string;
  name?: string;
  email?: string;
  status: 'active' | 'blocked';
}

type BackendFormat = 'json' | 'csv' | 'xlsx' | 'xml';
type BackendHistoryStatus =
  | 'success'
  | 'failed'
  | 'in_progress'
  | 'processing'
  | 'pending'
  | 'cancelled';

interface UserDownloadsHistoryItem {
  id: number | string;
  userId?: number | string;
  parserId: number | string;
  parserName: string;
  parserPrefix?: string;
  format: BackendFormat;
  status: BackendHistoryStatus;
  errorMessage?: string | null;
  fileName?: string | null;
  contentType?: string | null;
  fileSizeBytes?: string | number | null;
  fileSize?: string | null;
  downloadedAt?: string | null;
  createdAt: string;
}

interface UserDownloadsHistoryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  status?: string | null;
  format?: string | null;
  parserId?: string | number | null;
}

interface UserDownloadsHistoryResponse {
  items: UserDownloadsHistoryItem[];
  meta: UserDownloadsHistoryMeta;
}

export interface UserHistoryPage {
  items: HistoryEntry[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface UserDownloadsSummaryResponse {
  summary: {
    totalRequests: number;
    successRequests: number;
    failedRequests: number;
    pendingRequests: number;
    processingRequests: number;
  };
  parsers: Array<{
    parserId: number | string;
    parserName: string;
    parserPrefix?: string;
    callsCount: number;
    successCount: number;
    failedCount: number;
  }>;
}

interface HistoryQuery {
  page?: number;
  limit?: number;
  status?: string;
  format?: string;
  parserId?: number | string;
}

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

let cachedUserId: string | null = null;

const USER_ID_STORAGE_KEY = 'parse_service_user_id';
const LOGIN_STORAGE_KEY = 'parse_service_login';
const ROLE_STORAGE_KEY = 'parse_service_role';

function parseApiError(error: unknown): {
  message: string;
  statusCode?: number;
} {
  const fallback =
    error instanceof Error ? error.message : String(error ?? 'Unknown error');

  try {
    const parsed = JSON.parse(fallback) as {
      message?: string | string[];
      statusCode?: number;
    };
    const parsedMessage = Array.isArray(parsed.message)
      ? String(parsed.message[0] ?? fallback)
      : typeof parsed.message === 'string'
        ? parsed.message
        : fallback;
    return {
      message: parsedMessage,
      statusCode: parsed.statusCode,
    };
  } catch {
    return { message: fallback };
  }
}

function isUserNotFoundError(error: unknown): boolean {
  const { message, statusCode } = parseApiError(error);
  return (
    statusCode === 404 &&
    /user\s+.+\s+not\s+found/i.test(message)
  );
}

function clearStoredUserId(): void {
  cachedUserId = null;
  localStorage.removeItem(USER_ID_STORAGE_KEY);
}

async function pickCurrentUserIdByList(): Promise<string> {
  const storedRole = localStorage.getItem(ROLE_STORAGE_KEY)?.trim().toLowerCase();
  const storedLoginRaw = localStorage.getItem(LOGIN_STORAGE_KEY)?.trim();
  if (storedRole === 'admin') {
    throw new Error('Вы вошли как администратор. Откройте админ-панель.');
  }
  if (storedRole !== 'user' || !storedLoginRaw) {
    throw new Error(
      'Сессия пользователя не найдена. Выполните вход через landing на этом же адресе (localhost или 127.0.0.1).',
    );
  }

  const users = await apiRequest<AdminUser[]>('/admin/users');
  if (!users.length) {
    throw new Error('Нет доступных пользователей. Создайте пользователя в админке.');
  }

  const storedLogin = storedLoginRaw.toLowerCase();
  const byLogin = users.find((user) => {
    const name = user.name?.trim().toLowerCase();
    const email = user.email?.trim().toLowerCase();
    return user.status === 'active' && (name === storedLogin || email === storedLogin);
  });

  if (!byLogin) {
    throw new Error('Пользователь не найден или заблокирован. Войдите снова.');
  }

  const picked = byLogin.id;
  cachedUserId = picked;
  localStorage.setItem(USER_ID_STORAGE_KEY, picked);
  localStorage.setItem(ROLE_STORAGE_KEY, 'user');
  return picked;
}

async function withCurrentUser<T>(
  run: (userId: string) => Promise<T>,
): Promise<T> {
  const userId = await resolveCurrentUserId();

  try {
    return await run(userId);
  } catch (error) {
    if (!isUserNotFoundError(error)) {
      throw error;
    }

    clearStoredUserId();
    const refreshedUserId = await resolveCurrentUserId({ forceRefresh: true });
    return run(refreshedUserId);
  }
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toFormat(value: BackendFormat): ExportFormat {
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
      unique.add(toFormat(format as BackendFormat));
    }
  }

  return unique.size > 0 ? Array.from(unique) : [];
}

function isRawParser(value: unknown): value is RawParser {
  return Boolean(value) && typeof value === 'object' && (
    'id' in (value as Record<string, unknown>) ||
    'parserId' in (value as Record<string, unknown>) ||
    'name' in (value as Record<string, unknown>) ||
    'parserName' in (value as Record<string, unknown>) ||
    'parserPrefix' in (value as Record<string, unknown>) ||
    'slug' in (value as Record<string, unknown>)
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

function normalizeParser(raw: RawParser): Parser {
  const resolvedId = String(raw.id ?? raw.parserId ?? raw.slug ?? raw.parserPrefix ?? '');
  const resolvedName =
    raw.name?.trim() ||
    raw.parserName?.trim() ||
    raw.title?.trim() ||
    raw.parserPrefix?.trim() ||
    raw.slug?.trim() ||
    `parser-${resolvedId || 'unknown'}`;

  const resolvedCategory =
    raw.category?.trim() ||
    raw.group?.trim() ||
    raw.type?.trim() ||
    'Общее';
  const resolvedParserPrefix =
    raw.parserPrefix?.trim() ||
    raw.prefix?.trim() ||
    raw.slug?.trim() ||
    resolvedId;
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

function toBackendFormat(value: ExportFormat): 'json' | 'csv' | 'xlsx' | 'xml' {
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

function toStatus(value: BackendHistoryStatus): ParserStatus {
  switch (value) {
    case 'success':
      return 'SUCCESS';
    case 'failed':
      return 'FAILED';
    case 'in_progress':
    case 'processing':
    case 'pending':
      return 'PROCESSING';
    case 'cancelled':
      return 'CANCELLED';
    default:
      return 'STOPPED';
  }
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseFileSizeBytes(value: string | number | null | undefined): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 ? value : undefined;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return undefined;
}

function toPositiveInt(value: unknown, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  const int = Math.trunc(parsed);
  return int > 0 ? int : fallback;
}

function buildHistoryPath(query: HistoryQuery = {}): string {
  const params = new URLSearchParams();
  params.set('page', String(query.page ?? 1));
  params.set('limit', String(query.limit ?? 10));

  if (query.status) params.set('status', query.status);
  if (query.format) params.set('format', query.format);
  if (query.parserId !== undefined && query.parserId !== null) {
    params.set('parserId', String(query.parserId));
  }

  return `/parsers/my-downloads/history?${params.toString()}`;
}

function mapHistoryItemToEntry(item: UserDownloadsHistoryItem): HistoryEntry {
  const startedAt = item.createdAt || item.downloadedAt || new Date().toISOString();
  const fileSizeBytes = parseFileSizeBytes(item.fileSizeBytes);

  return {
    id: String(item.id),
    parserId: String(item.parserId),
    parser: item.parserName,
    status: toStatus(item.status),
    format: toFormat(item.format),
    fileSize: fileSizeBytes ? fileSizeBytes / (1024 * 1024) : undefined,
    date: formatDate(startedAt),
    time: formatTime(startedAt),
    startedAt,
    completedAt: item.downloadedAt ?? undefined,
    progress: item.status === 'processing' || item.status === 'pending' ? 50 : undefined,
    error: item.errorMessage ?? undefined,
    canDownload: item.status === 'success',
  };
}

async function fetchHistoryPage(query: HistoryQuery = {}): Promise<UserDownloadsHistoryResponse> {
  return apiRequest<UserDownloadsHistoryResponse>(buildHistoryPath(query));
}

async function fetchAllHistory(query: Omit<HistoryQuery, 'page' | 'limit'> = {}): Promise<UserDownloadsHistoryItem[]> {
  const limit = 100;
  const allItems: UserDownloadsHistoryItem[] = [];

  let page = 1;
  let totalPages = 1;
  do {
    const response = await fetchHistoryPage({ ...query, page, limit });
    allItems.push(...response.items);
    totalPages = response.meta.totalPages || 1;
    page += 1;
  } while (page <= totalPages);

  return allItems;
}

export async function getUserHistoryPage(
  page = 1,
  limit = 5,
  options?: { status?: string },
): Promise<UserHistoryPage> {
  const response = await fetchHistoryPage({
    page,
    limit,
    status: options?.status,
  });
  const normalizedPage = toPositiveInt(response.meta.page, page);
  const normalizedLimit = toPositiveInt(response.meta.limit, limit);
  const normalizedTotal = Math.max(0, Math.trunc(Number(response.meta.total) || 0));
  const normalizedTotalPages = toPositiveInt(response.meta.totalPages, 1);

  return {
    items: response.items.map(mapHistoryItemToEntry),
    meta: {
      page: normalizedPage,
      limit: normalizedLimit,
      total: normalizedTotal,
      totalPages: normalizedTotalPages,
    },
  };
}

export async function resolveCurrentUserId(options?: { forceRefresh?: boolean }): Promise<string> {
  const forceRefresh = options?.forceRefresh ?? false;

  if (!forceRefresh && cachedUserId) {
    return cachedUserId;
  }

  if (!forceRefresh) {
    const envUserId = (import.meta.env.VITE_USER_ID as string | undefined)?.trim();
    if (envUserId) {
      cachedUserId = envUserId;
      localStorage.setItem(USER_ID_STORAGE_KEY, envUserId);
      return envUserId;
    }

    const storedUserId = localStorage.getItem(USER_ID_STORAGE_KEY)?.trim();
    if (storedUserId) {
      cachedUserId = storedUserId;
      return storedUserId;
    }
  }

  return pickCurrentUserIdByList();
}

export async function resolveCurrentUserLogin(): Promise<string> {
  const role = localStorage.getItem(ROLE_STORAGE_KEY)?.trim().toLowerCase();
  const storedLogin = localStorage.getItem(LOGIN_STORAGE_KEY)?.trim();
  if (role === 'user' && storedLogin) {
    return storedLogin;
  }

  const user = await withCurrentUser((userId) =>
    apiRequest<AdminUser>(`/admin/users/${userId}`),
  );
  const userId = user.id;
  const login = user.name?.trim() || user.email?.trim() || userId;

  if (login) {
    localStorage.setItem(LOGIN_STORAGE_KEY, login);
    localStorage.setItem(ROLE_STORAGE_KEY, 'user');
  }

  return login;
}

export async function getParsersForCurrentUser(): Promise<Parser[]> {
  return apiRequest<unknown>('/parsers').then((payload) => {
    return extractParsers(payload).map(normalizeParser);
  });
}

export async function getUserHistory(): Promise<HistoryEntry[]> {
  const allItems = await fetchAllHistory();

  return allItems
    .map(mapHistoryItemToEntry)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export async function getDashboardData(): Promise<{
  stats: DashboardStats;
  popular: PopularParser[];
  recentOps: HistoryEntry[];
  activeJob: ActiveJob | null;
}> {
  const [summaryResponse, historyResponse, activeResponse] = await Promise.all([
    apiRequest<UserDownloadsSummaryResponse>('/parsers/my-downloads/summary'),
    fetchHistoryPage({ page: 1, limit: 5 }),
    fetchHistoryPage({ page: 1, limit: 1, status: 'processing' }),
  ]);

  const recentOps = historyResponse.items
    .map(mapHistoryItemToEntry)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  const popular = [...summaryResponse.parsers]
    .map((parser) => ({
      name: parser.parserName,
      runs: parser.callsCount,
      success: parser.successCount,
      failed: parser.failedCount,
    }))
    .sort((a, b) => b.runs - a.runs);

  const activeItemRaw = activeResponse.items[0] ?? null;
  const activeItem = activeItemRaw ? mapHistoryItemToEntry(activeItemRaw) : null;

  const activeJob: ActiveJob | null = activeItem
    ? {
        id: activeItem.id,
        parserId: activeItem.parserId,
        parser: activeItem.parser,
        status: 'PROCESSING',
        progress: activeItem.progress ?? 50,
        format: activeItem.format,
        startedAt: activeItem.startedAt,
      }
    : null;

  return {
    stats: {
      totalRuns: summaryResponse.summary.totalRequests,
      success: summaryResponse.summary.successRequests,
      failed: summaryResponse.summary.failedRequests,
      pending: summaryResponse.summary.pendingRequests,
      processing: summaryResponse.summary.processingRequests,
      filesDownloaded: summaryResponse.summary.successRequests,
    },
    popular,
    recentOps,
    activeJob,
  };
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

  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^\"]+)"?/);
  const filename = match?.[1] || `parser-${parserId}.${backendFormat}`;

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}

export async function stopRun(runId: string): Promise<void> {
  await apiRequest(`/admin/history/${runId}/cancel`, {
    method: 'PATCH',
  });
}

export async function repeatRun(runId: string): Promise<void> {
  await apiRequest(`/admin/history/${runId}/repeat`, {
    method: 'POST',
  });
}

export async function getDownloadsForCurrentUser(): Promise<DownloadFile[]> {
  const history = await fetchAllHistory({ status: 'success' });

  return history
    .map((item) => {
      const fileSizeBytes = parseFileSizeBytes(item.fileSizeBytes);
      const sourceDate = item.downloadedAt || item.createdAt;

      return {
        sourceDate,
        id: String(item.id),
        name:
          item.fileName ||
          `${item.parserName.toLowerCase().replace(/\s+/g, '_')}-${String(item.id)}.${item.format}`,
        type: toFormat(item.format),
        parser: item.parserName,
        date: formatDate(sourceDate),
        size: item.fileSize || formatBytes(fileSizeBytes),
        historyId: String(item.id),
      };
    })
    .sort((a, b) => new Date(b.sourceDate).getTime() - new Date(a.sourceDate).getTime())
    .map(({ sourceDate: _sourceDate, ...file }) => file);
}

export async function downloadRunFile(historyId: string): Promise<void> {
  const url = buildApiUrl(`/parsers/my-downloads/${historyId}/download`);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download file (${response.status})`);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^\"]+)"?/);
  const filename = match?.[1] || `result-${historyId}.json`;

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}

export async function getApiInfoForCurrentUser(): Promise<ApiInfo> {
  const token = await generateApiTokenForCurrentUser();
  return {
    token,
    totalRequests: 0,
    todayRequests: 0,
    requestHistory: [],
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
