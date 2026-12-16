import { USER_AGENT_DESKTOP, WEB_PLATFORM_DESKTOP } from '../constants';

import { CheckOutcome, WatchConfig, WebPlatformType } from '../domain/watchConfig';
import { escapeRegExp } from '../domain/escapeRegExp';

import {
  ensureNotificationSetup,
  showAvailabilityNotification,
} from '../adapters/notifications';
import { saveWatchConfig } from '../adapters/configStorage';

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
    platform === WEB_PLATFORM_DESKTOP
      ? { 'User-Agent': USER_AGENT_DESKTOP }
      : undefined;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      headers,
      signal: controller.signal,
    });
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
  fetchText: FetchText = defaultFetchText,
): Promise<CheckOutcome> {
  if (!cfg.url || !cfg.searchText) {
    return { textFound: false, notified: false };
  }

  let html: string;
  try {
    html = await fetchText(cfg.url, cfg.webPlatformType);
  } catch {
    return { textFound: false, notified: false };
  }

  const textFound =
    cfg.caseSensitiveSearch === 'yes'
      ? html.includes(cfg.searchText)
      : new RegExp(escapeRegExp(cfg.searchText), 'i').test(html);

  await saveWatchConfig({ lastChecked: Date.now().toString() });

  const shouldNotify =
    (cfg.searchAbsence === 'no' && textFound) ||
    (cfg.searchAbsence === 'yes' && !textFound);
  if (!shouldNotify) {
    return { textFound, notified: false };
  }

  if (!(await ensureNotificationSetup())) {
    return { textFound, notified: false };
  }

  await showAvailabilityNotification(cfg.searchText, cfg.url, textFound);
  return { textFound, notified: true };
}
