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
import { apiRequest, buildApiUrl } from './client';

interface AdminUser {
  id: string;
  status: 'active' | 'blocked';
}

interface AdminParser {
  id: string;
  name: string;
  description: string;
  category: string;
  icon?: string;
  supportedFormats: Array<'json' | 'csv' | 'xlsx' | 'xml'>;
}

interface AdminUserAccess {
  parserId: string;
  hasAccess: boolean;
}

interface AdminHistory {
  id: string;
  parserId: string;
  parserName: string;
  status: 'success' | 'failed' | 'in_progress' | 'cancelled';
  exportFormat: 'json' | 'csv' | 'xlsx' | 'xml';
  rowsCount?: number;
  fileSize?: number;
  startedAt: string;
  completedAt?: string;
  duration?: number;
  errorMessage?: string;
}

let cachedUserId: string | null = null;

const USER_ID_STORAGE_KEY = 'parse_service_user_id';

function toFormat(value: AdminHistory['exportFormat'] | AdminParser['supportedFormats'][number]): ExportFormat {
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

function toStatus(value: AdminHistory['status']): ParserStatus {
  switch (value) {
    case 'success':
      return 'SUCCESS';
    case 'failed':
      return 'FAILED';
    case 'in_progress':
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

function formatSizeMb(sizeMb: number | undefined): string {
  if (!sizeMb || sizeMb <= 0) return '0 MB';
  return `${sizeMb.toFixed(1)} MB`;
}

export async function resolveCurrentUserId(): Promise<string> {
  if (cachedUserId) {
    return cachedUserId;
  }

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

  const users = await apiRequest<AdminUser[]>('/admin/users');
  if (!users.length) {
    throw new Error('No users available. Create a user in admin frontend first.');
  }

  const picked = users.find((u) => u.status === 'active')?.id ?? users[0].id;
  cachedUserId = picked;
  localStorage.setItem(USER_ID_STORAGE_KEY, picked);
  return picked;
}

export async function getParsersForCurrentUser(): Promise<Parser[]> {
  const userId = await resolveCurrentUserId();

  const [parsers, accessList] = await Promise.all([
    apiRequest<AdminParser[]>('/admin/parsers'),
    apiRequest<AdminUserAccess[]>(`/admin/users/${userId}/access`),
  ]);

  const allowed = new Map(accessList.map((a) => [a.parserId, a.hasAccess]));

  return parsers
    .filter((parser) => allowed.get(parser.id))
    .map((parser) => ({
      id: parser.id,
      name: parser.name,
      type: parser.category,
      description: parser.description,
      icon: parser.icon,
      supportedFormats: parser.supportedFormats.map((format) => toFormat(format)),
    }));
}

export async function getUserHistory(): Promise<HistoryEntry[]> {
  const userId = await resolveCurrentUserId();
  const history = await apiRequest<AdminHistory[]>(`/admin/users/${userId}/history`);

  return history
    .map((item) => ({
      id: item.id,
      parserId: item.parserId,
      parser: item.parserName,
      status: toStatus(item.status),
      format: toFormat(item.exportFormat),
      count: item.rowsCount,
      fileSize: item.fileSize,
      date: formatDate(item.startedAt),
      time: formatTime(item.startedAt),
      startedAt: item.startedAt,
      completedAt: item.completedAt,
      progress: item.status === 'in_progress' ? 50 : undefined,
      error: item.errorMessage,
      canDownload: item.status === 'success',
    }))
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export async function getDashboardData(): Promise<{
  stats: DashboardStats;
  popular: PopularParser[];
  recentOps: HistoryEntry[];
  activeJob: ActiveJob | null;
}> {
  const history = await getUserHistory();

  const totalRuns = history.length;
  const success = history.filter((h) => h.status === 'SUCCESS').length;
  const failed = history.filter((h) => h.status === 'FAILED').length;
  const filesDownloaded = history.filter((h) => h.canDownload).length;

  const countsByParser = new Map<string, number>();
  for (const item of history) {
    countsByParser.set(item.parser, (countsByParser.get(item.parser) ?? 0) + 1);
  }

  const popular = [...countsByParser.entries()]
    .map(([name, runs]) => ({ name, runs }))
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 5);

  const activeItem = history.find((h) => h.status === 'PROCESSING') ?? null;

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
    stats: { totalRuns, success, failed, filesDownloaded },
    popular,
    recentOps: history.slice(0, 5),
    activeJob,
  };
}

export async function runParserForCurrentUser(
  parserId: string,
  format: ExportFormat,
): Promise<void> {
  const userId = await resolveCurrentUserId();

  await apiRequest(`/admin/parsers/${parserId}/run`, {
    method: 'POST',
    body: {
      userId,
      region: 'all',
      format: toBackendFormat(format),
    },
  });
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
  const history = await getUserHistory();

  return history
    .filter((entry) => entry.canDownload)
    .map((entry) => ({
      id: entry.id,
      name: `${entry.parser.toLowerCase().replace(/\s+/g, '_')}_${entry.date.replace(/\./g, '-')}.${entry.format.toLowerCase()}`,
      type: entry.format,
      parser: entry.parser,
      date: entry.date,
      size: formatSizeMb(entry.fileSize),
      historyId: entry.id,
    }));
}

export async function downloadRunFile(historyId: string): Promise<void> {
  const url = buildApiUrl(`/admin/history/${historyId}/download`);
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
  const userId = await resolveCurrentUserId();
  return apiRequest<ApiInfo>(`/admin/users/${userId}/api-info`);
}

export async function generateApiTokenForCurrentUser(): Promise<string> {
  const userId = await resolveCurrentUserId();
  const result = await apiRequest<{ token: string }>(`/admin/users/${userId}/api-token`, {
    method: 'POST',
  });
  return result.token;
}
