import { USER_AGENT_DESKTOP, WEB_PLATFORM_DESKTOP } from '../constants';
import { escapeRegExp } from './escapeRegExp';
import { WatchResult, WebPlatformType } from './watchConfig';

export const matchesText = (
  html: string,
  searchText: string,
  caseSensitive: boolean,
): boolean =>
  caseSensitive
    ? html.includes(searchText)
    : new RegExp(escapeRegExp(searchText), 'i').test(html);

export const isAlertState = (
  textFound: boolean,
  searchAbsence: boolean,
): boolean => textFound !== searchAbsence;

export const userAgentFor = (
  platform: WebPlatformType,
): string | undefined =>
  platform === WEB_PLATFORM_DESKTOP ? USER_AGENT_DESKTOP : undefined;

export const NOTIFY_COOLDOWN_MS = 60 * 60 * 1000;

export interface AlertState {
  alerting: boolean;
  lastNotifiedAt: number;
}

export interface AlertDecision {
  alerting: boolean;
  notify: boolean;
  lastNotifiedAt: number;
}

export const decideAlert = (
  prev: AlertState,
  nextAlerting: boolean,
  nowMs: number,
  cooldownMs: number = NOTIFY_COOLDOWN_MS,
): AlertDecision => {
  if (!nextAlerting) {
    return { alerting: false, notify: false, lastNotifiedAt: prev.lastNotifiedAt };
  }
  if (!prev.alerting) {
    return { alerting: true, notify: true, lastNotifiedAt: nowMs };
  }
  const cooldownOver = nowMs - prev.lastNotifiedAt >= cooldownMs;
  return {
    alerting: true,
    notify: cooldownOver,
    lastNotifiedAt: cooldownOver ? nowMs : prev.lastNotifiedAt,
  };
};

export const formatCheckResult = (
  result: WatchResult | '',
  error: string,
): string => {
  if (result === 'found') return 'Found';
  if (result === 'absent') return 'Not found';
  if (result === 'error') return `Check failed (${error || 'unknown error'})`;
  return 'Not checked yet';
};
