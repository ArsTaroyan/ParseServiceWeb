import type { ActiveJob, DashboardStats, HistoryEntry, PopularParser } from '../../types';
import { apiRequest } from '../client';
import { fetchHistoryPageRaw, mapHistoryItemToEntry } from './history';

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

interface DashboardPayload {
  stats: DashboardStats;
  popular: PopularParser[];
  recentOps: HistoryEntry[];
  activeJob: ActiveJob | null;
}

export async function getDashboardData(): Promise<DashboardPayload> {
  const [summaryResponse, historyResponse, activeResponse] = await Promise.all([
    apiRequest<UserDownloadsSummaryResponse>('/parsers/my-downloads/summary'),
    fetchHistoryPageRaw({ page: 1, limit: 5 }),
    fetchHistoryPageRaw({ page: 1, limit: 50, status: 'processing' }),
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

  const activeEntries = activeResponse.items
    .map(mapHistoryItemToEntry)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  const activeItem = activeEntries[0] ?? null;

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
