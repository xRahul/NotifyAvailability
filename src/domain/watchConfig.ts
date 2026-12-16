export type YesNo = 'yes' | 'no';

export type WatchResult = 'found' | 'absent' | 'error';

export type WebPlatformType = 'mobile' | 'desktop' | 'tablet';

export interface WatchConfig {
  url: string;
  searchText: string;
  taskSet: YesNo;
  webPlatformType: WebPlatformType;
  lastChecked: string;
  caseSensitiveSearch: YesNo;
  searchAbsence: YesNo;
  lastResult: WatchResult | '';
  lastError: string;
  alerting: YesNo;
  lastNotifiedAt: string;
}

export const DEFAULT_CONFIG: WatchConfig = {
  url: '',
  searchText: '',
  taskSet: 'no',
  webPlatformType: 'mobile',
  lastChecked: '0',
  caseSensitiveSearch: 'yes',
  searchAbsence: 'no',
  lastResult: '',
  lastError: '',
  alerting: 'no',
  lastNotifiedAt: '0',
};

export type CheckOutcome = {
  result: WatchResult | '';
  alerting: boolean;
  notified: boolean;
  error?: string;
};
