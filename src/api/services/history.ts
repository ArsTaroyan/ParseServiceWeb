import type { ExportFormat, HistoryEntry, ParserStatus } from '../../types';
import { apiRequest } from '../client';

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
  parserId: number | string;
  parserName: string;
  format: BackendFormat;
  status: BackendHistoryStatus;
  errorMessage?: string | null;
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
}

interface UserDownloadsHistoryResponse {
  items: UserDownloadsHistoryItem[];
  meta: UserDownloadsHistoryMeta;
}

interface HistoryQuery {
  page?: number;
  limit?: number;
  status?: string;
  format?: string;
  parserId?: number | string;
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

export function mapHistoryItemToEntry(item: UserDownloadsHistoryItem): HistoryEntry {
  const startedAt = item.createdAt || item.downloadedAt || new Date().toISOString();
  const fileSizeBytes = parseFileSizeBytes(item.fileSizeBytes ?? item.fileSize);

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

export async function fetchHistoryPageRaw(
  query: HistoryQuery = {},
): Promise<UserDownloadsHistoryResponse> {
  return apiRequest<UserDownloadsHistoryResponse>(buildHistoryPath(query));
}

async function fetchAllHistory(
  query: Omit<HistoryQuery, 'page' | 'limit'> = {},
): Promise<UserDownloadsHistoryItem[]> {
  const limit = 100;
  const allItems: UserDownloadsHistoryItem[] = [];

  let page = 1;
  let totalPages = 1;
  do {
    const response = await fetchHistoryPageRaw({ ...query, page, limit });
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
  const response = await fetchHistoryPageRaw({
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

export async function getUserHistory(): Promise<HistoryEntry[]> {
  const allItems = await fetchAllHistory();

  return allItems
    .map(mapHistoryItemToEntry)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export async function getProcessingHistory(): Promise<HistoryEntry[]> {
  const processingItems = await fetchAllHistory({ status: 'processing' });

  return processingItems
    .map(mapHistoryItemToEntry)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export async function stopRun(runId: string): Promise<void> {
  await apiRequest(`/admin/history/${runId}/cancel`, {
    method: 'PATCH',
  });
}
