export type ParserStatus = 'SUCCESS' | 'FAILED' | 'PROCESSING' | 'STOPPED'

export interface Parser {
  id: number
  name: string
  type: string
  description?: string
  icon?: string
}

export interface ActiveJob {
  parserId: number
  parser: string
  status: 'PROCESSING'
  progress: number
  format: ExportFormat
  startedAt: string
}

export type ExportFormat = 'CSV' | 'JSON' | 'XLSX'

export interface HistoryEntry {
  id: number
  parserId: number
  parser: string
  status: ParserStatus
  format: ExportFormat
  count?: number
  date: string
  progress?: number
  error?: string
}

export interface DownloadFile {
  id: number
  name: string
  type: ExportFormat
  parser: string
  date: string
  size: string
  historyId: number
}

export interface DashboardStats {
  totalRuns: number
  success: number
  failed: number
  filesDownloaded: number
}

export interface PopularParser {
  name: string
  runs: number
}

export interface ApiRequest {
  id: number
  endpoint: string
  method: string
  status: number
  date: string
  time: string
}

export interface ApiInfo {
  token: string | null
  totalRequests: number
  todayRequests: number
  requestHistory: ApiRequest[]
}
