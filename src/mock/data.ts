import type {
  Parser,
  HistoryEntry,
  DownloadFile,
  DashboardStats,
  PopularParser,
  ApiInfo,
  ActiveJob,
} from '../types'

export const parsersMock: Parser[] = [
  {
    id: 1,
    name: 'Wildberries Parser',
    type: 'Marketplace',
    description: 'Парсинг товаров Wildberries: цены, рейтинги, отзывы, остатки',
    icon: 'pi-shopping-cart',
  },
  {
    id: 2,
    name: 'OLX Parser',
    type: 'Marketplace',
    description: 'Парсинг объявлений OLX: товары, контакты, цены',
    icon: 'pi-tag',
  },
  {
    id: 3,
    name: 'Google Maps Parser',
    type: 'Геоданные',
    description: 'Парсинг организаций, отзывов и координат с Google Maps',
    icon: 'pi-map-marker',
  },
  {
    id: 4,
    name: 'LinkedIn Parser',
    type: 'Соцсеть',
    description: 'Парсинг профилей, компаний, вакансий LinkedIn',
    icon: 'pi-users',
  },
  {
    id: 5,
    name: 'Amazon Parser',
    type: 'Marketplace',
    description: 'Парсинг товаров Amazon: цены, описания, отзывы',
    icon: 'pi-box',
  },
  {
    id: 6,
    name: 'Instagram Parser',
    type: 'Соцсеть',
    description: 'Парсинг профилей, подписчиков и публикаций Instagram',
    icon: 'pi-camera',
  },
]

export const activeJobMock: ActiveJob = {
  parserId: 1,
  parser: 'Wildberries Parser',
  status: 'PROCESSING',
  progress: 65,
  format: 'CSV',
  startedAt: '2026-03-24T19:30:00',
}

export const dashboardStatsMock: DashboardStats = {
  totalRuns: 128,
  success: 110,
  failed: 18,
  filesDownloaded: 342,
}

export const popularParsersMock: PopularParser[] = [
  { name: 'Wildberries', runs: 64 },
  { name: 'OLX', runs: 42 },
  { name: 'Google Maps', runs: 22 },
]

export const historyMock: HistoryEntry[] = [
  {
    id: 8342,
    parserId: 1,
    parser: 'Wildberries',
    status: 'SUCCESS',
    format: 'CSV',
    count: 120,
    date: '24.03.2026',
  },
  {
    id: 8341,
    parserId: 2,
    parser: 'OLX',
    status: 'PROCESSING',
    format: 'JSON',
    progress: 45,
    date: '24.03.2026',
  },
  {
    id: 8340,
    parserId: 3,
    parser: 'Google Maps',
    status: 'FAILED',
    format: 'XLSX',
    count: 0,
    date: '23.03.2026',
    error: 'Timeout',
  },
  {
    id: 8339,
    parserId: 1,
    parser: 'Wildberries',
    status: 'SUCCESS',
    format: 'JSON',
    count: 540,
    date: '23.03.2026',
  },
  {
    id: 8338,
    parserId: 4,
    parser: 'LinkedIn',
    status: 'SUCCESS',
    format: 'CSV',
    count: 89,
    date: '22.03.2026',
  },
  {
    id: 8337,
    parserId: 5,
    parser: 'Amazon',
    status: 'STOPPED',
    format: 'XLSX',
    count: 34,
    date: '22.03.2026',
  },
]

export const filesMock: DownloadFile[] = [
  {
    id: 1,
    name: 'wb_products_24.csv',
    type: 'CSV',
    parser: 'Wildberries',
    date: '24.03.2026',
    size: '2.4 MB',
    historyId: 8342,
  },
  {
    id: 2,
    name: 'wb_products_23.json',
    type: 'JSON',
    parser: 'Wildberries',
    date: '23.03.2026',
    size: '5.1 MB',
    historyId: 8339,
  },
  {
    id: 3,
    name: 'linkedin_profiles.csv',
    type: 'CSV',
    parser: 'LinkedIn',
    date: '22.03.2026',
    size: '1.2 MB',
    historyId: 8338,
  },
  {
    id: 4,
    name: 'amazon_items.xlsx',
    type: 'XLSX',
    parser: 'Amazon',
    date: '22.03.2026',
    size: '3.7 MB',
    historyId: 8337,
  },
]

export const apiInfoMock: ApiInfo = {
  token: null, // User has not generated a token yet
  totalRequests: 542,
  todayRequests: 23,
  requestHistory: [
    {
      id: 101,
      endpoint: 'https://api-maps.yandex.ru/v3/',
      method: 'GET',
      status: 200,
      date: '24.03.2026',
      time: '14:22:15'
    },
    {
      id: 102,
      endpoint: 'https://api-maps.yandex.ru/v3/',
      method: 'GET',
      status: 200,
      date: '24.03.2026',
      time: '12:05:43'
    },
    {
      id: 103,
      endpoint: 'https://api-maps.yandex.ru/v3/',
      method: 'GET',
      status: 403,
      date: '23.03.2026',
      time: '18:45:10'
    },
    {
      id: 104,
      endpoint: 'https://api.dataforge.io/v1/parse',
      method: 'POST',
      status: 200,
      date: '23.03.2026',
      time: '09:12:00'
    }
  ]
}
