import { USER_AGENT_DESKTOP } from '../constants';
import { saveWatchConfig } from '../adapters/configStorage';
import {
  ensureNotificationSetup,
  showAvailabilityNotification,
} from '../adapters/notifications';
import {
  decideAlert,
  isAlertState,
  matchesText,
  userAgentFor,
} from '../domain/checkDecision';
import {
  CheckOutcome,
  WatchConfig,
  WatchResult,
  WebPlatformType,
} from '../domain/watchConfig';

export type FetchText = (
  url: string,
  platform: WebPlatformType,
) => Promise<string>;

export class HttpError extends Error {
  constructor(public readonly status: number) {
    super('HTTP ' + status);
    this.name = 'HttpError';
  }
}

const defaultFetchText: FetchText = async (url, platform) => {
  const headers =
    userAgentFor(platform) !== undefined
      ? { 'User-Agent': USER_AGENT_DESKTOP }
      : undefined;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) {
      throw new HttpError(response.status);
    }
    return await response.text();
  } finally {
    clearTimeout(timeoutId);
  }
};

export async function runCheck(
  cfg: WatchConfig,
  now: number = Date.now(),
  fetchText: FetchText = defaultFetchText,
): Promise<CheckOutcome> {
  if (!cfg.url || !cfg.searchText) {
    return { result: '', alerting: cfg.alerting === 'yes', notified: false };
  }

  let html: string;
  try {
    html = await fetchText(cfg.url, cfg.webPlatformType);
  } catch (error) {
    const reason =
      error instanceof HttpError ? `HTTP ${error.status}` : 'network error';
    await saveWatchConfig({
      lastChecked: now.toString(),
      lastResult: 'error',
      lastError: reason,
    });
    return {
      result: 'error',
      alerting: cfg.alerting === 'yes',
      notified: false,
      error: reason,
    };
  }

  const textFound = matchesText(
    html,
    cfg.searchText,
    cfg.caseSensitiveSearch === 'yes',
  );
  const result: WatchResult = textFound ? 'found' : 'absent';
  const alerting = isAlertState(textFound, cfg.searchAbsence === 'yes');
  await saveWatchConfig({
    lastChecked: now.toString(),
    lastResult: result,
    lastError: '',
  });

  if (!alerting) {
    if (cfg.alerting === 'yes') {
      await saveWatchConfig({ alerting: 'no' });
    }
    return { result, alerting: false, notified: false };
  }

  const decision = decideAlert(
    {
      alerting: cfg.alerting === 'yes',
      lastNotifiedAt: Number(cfg.lastNotifiedAt || '0'),
    },
    true,
    now,
  );
  if (!decision.notify) {
    return { result, alerting: true, notified: false };
  }

  await saveWatchConfig({
    alerting: 'yes',
    lastNotifiedAt: decision.lastNotifiedAt.toString(),
  });
  if (!(await ensureNotificationSetup())) {
    return { result, alerting: true, notified: false };
  }
  await showAvailabilityNotification(cfg.searchText, cfg.url, textFound);
  return { result, alerting: true, notified: true };
}
