import { USER_AGENT_DESKTOP, WEB_PLATFORM_DESKTOP } from '../constants';
import { escapeRegExp } from './escapeRegExp';
import { WebPlatformType } from './watchConfig';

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
