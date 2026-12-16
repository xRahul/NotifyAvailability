import { decideAlert, formatCheckResult, isAlertState, matchesText, userAgentFor } from '../src/domain/checkDecision';
import { USER_AGENT_DESKTOP } from '../src/constants';

describe('checkDecision', () => {
  it.each([
    ['exact match sensitive', '<p>In Stock</p>', 'In Stock', true, true],
    ['case miss sensitive', '<p>in stock</p>', 'In Stock', true, false],
    ['case-insensitive match', '<p>IN STOCK</p>', 'In Stock', false, true],
    ['regex chars literal', '<p>a.b</p>', 'a.b', false, true],
  ])('matchesText: %s', (_name, html, text, sensitive, expected) => {
    expect(matchesText(String(html), String(text), Boolean(sensitive))).toBe(expected);
  });

  it.each([
    [true, false, true],
    [false, false, false],
    [false, true, true],
    [true, true, false],
  ])('isAlertState found=%s absence=%s -> %s', (found, absence, expected) => {
    expect(isAlertState(found, absence)).toBe(expected);
  });

  it('maps platform to user agent', () => {
    expect(userAgentFor('desktop')).toBe(USER_AGENT_DESKTOP);
    expect(userAgentFor('mobile')).toBeUndefined();
    expect(userAgentFor('tablet')).toBeUndefined();
  });
});

describe('decideAlert and formatCheckResult', () => {
  it('decides transitions and cooldown', () => {
    expect(decideAlert({ alerting: false, lastNotifiedAt: 0 }, true, 1000)).toEqual({ alerting: true, notify: true, lastNotifiedAt: 1000 });
    expect(decideAlert({ alerting: true, lastNotifiedAt: 1000 }, true, 60_000)).toEqual({ alerting: true, notify: false, lastNotifiedAt: 1000 });
    expect(decideAlert({ alerting: true, lastNotifiedAt: 1000 }, true, 3_601_000)).toEqual({ alerting: true, notify: true, lastNotifiedAt: 3_601_000 });
    expect(decideAlert({ alerting: true, lastNotifiedAt: 1000 }, false, 5000)).toEqual({ alerting: false, notify: false, lastNotifiedAt: 1000 });
  });

  it('formats check results', () => {
    expect(formatCheckResult('found', '')).toBe('Found');
    expect(formatCheckResult('absent', '')).toBe('Not found');
    expect(formatCheckResult('error', 'HTTP 403')).toBe('Check failed (HTTP 403)');
    expect(formatCheckResult('error', '')).toBe('Check failed (unknown error)');
    expect(formatCheckResult('', '')).toBe('Not checked yet');
  });
});
