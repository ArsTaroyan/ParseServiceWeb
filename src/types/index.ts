export type ParserStatus =
  | 'SUCCESS'
  | 'FAILED'
  | 'PROCESSING'
  | 'STOPPED'
  | 'CANCELLED';

export type ExportFormat = 'CSV' | 'JSON' | 'XLSX' | 'XML';

export interface Parser {
  id: string;
  name: string;
  type: string;
  parserPrefix?: string;
  category?: string;
  isActive?: boolean;
  description?: string;
  icon?: string;
  supportedFormats: ExportFormat[];
}

export interface ActiveJob {
  id: string;
  parserId: string;
  parser: string;
  status: 'PROCESSING';
  progress: number;
  format: ExportFormat;
  startedAt: string;
}

export interface HistoryEntry {
  id: string;
  parserId: string;
  parser: string;
  status: ParserStatus;
  format: ExportFormat;
  count?: number;
  fileSize?: number;
  date: string;
  time: string;
  startedAt: string;
  completedAt?: string;
  progress?: number;
  error?: string;
  canDownload: boolean;
}

export interface DownloadFile {
  id: string;
  name: string;
  type: ExportFormat;
  parser: string;
  date: string;
  size: string;
  historyId: string;
}

export interface DashboardStats {
  totalRuns: number;
  success: number;
  failed: number;
  pending: number;
  processing: number;
  filesDownloaded: number;
}

export interface PopularParser {
  name: string;
  runs: number;
  success?: number;
  failed?: number;
}

export interface ApiRequest {
  id: number;
  endpoint: string;
  method: string;
  status: number;
  date: string;
  time: string;
}

export interface ApiInfo {
  token: string | null;
  totalRequests: number;
  todayRequests: number;
  requestHistory: ApiRequest[];
}
