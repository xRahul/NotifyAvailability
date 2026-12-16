import { USER_AGENT_DESKTOP } from '../src/constants';
import { runCheck } from '../src/application/runCheck';
import {
  ensureNotificationSetup,
  showAvailabilityNotification,
} from '../src/adapters/notifications';
import { saveWatchConfig } from '../src/adapters/configStorage';
import { DEFAULT_CONFIG, WatchConfig } from '../src/domain/watchConfig';

jest.mock('../src/adapters/notifications', () => ({
  __esModule: true,
  AVAILABILITY_CHANNEL_ID: 'availability',
  ensureNotificationSetup: jest.fn(),
  showAvailabilityNotification: jest.fn(),
}));

jest.mock('../src/adapters/configStorage', () => ({
  __esModule: true,
  saveWatchConfig: jest.fn(),
}));

const mockedSetup = ensureNotificationSetup as jest.MockedFunction<
  typeof ensureNotificationSetup
>;
const mockedShow = showAvailabilityNotification as jest.MockedFunction<
  typeof showAvailabilityNotification
>;
const mockedSave = saveWatchConfig as jest.MockedFunction<
  typeof saveWatchConfig
>;

const URL = 'https://example.com/product';
const HTML = '<html><body><p>Buy Widget — In Stock!</p></body></html>';
const NOW = 1_000;

type TextResponse = { ok: boolean; status?: number; text: () => Promise<string> };
let fetchMock: jest.Mock<Promise<TextResponse>, [string, RequestInit?]>;

const makeCfg = (overrides: Partial<WatchConfig> = {}): WatchConfig => ({
  ...DEFAULT_CONFIG,
  url: URL,
  searchText: 'In Stock',
  taskSet: 'yes',
  webPlatformType: 'mobile',
  lastChecked: '0',
  caseSensitiveSearch: 'yes',
  searchAbsence: 'no',
  alerting: 'no',
  lastNotifiedAt: '0',
  ...overrides,
});

describe('runCheck', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchMock = jest.fn();
    (globalThis as Record<string, unknown>).fetch = fetchMock;
    mockedSetup.mockResolvedValue(true);
  });

  describe('matching matrix', () => {
    it.each([
      ['found sensitive absence:no -> alerts', 'In Stock', 'yes', 'no', 'found', true, true],
      ['found absence:yes -> silent', 'In Stock', 'yes', 'yes', 'found', false, false],
      ['found insensitive -> alerts', 'In Stock', 'no', 'no', 'found', true, true],
      ['absent sensitive absence:yes -> alerts', 'Missing', 'yes', 'yes', 'absent', true, true],
      ['absent absence:no -> silent', 'Missing', 'yes', 'no', 'absent', false, false],
    ])('%s', async (_name, searchText, sensitive, absence, result, alerting, notified) => {
      fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
      const outcome = await runCheck(
        makeCfg({ searchText: String(searchText), caseSensitiveSearch: sensitive as 'yes' | 'no', searchAbsence: absence as 'yes' | 'no' }),
        NOW,
      );
      expect(outcome).toEqual({ result, alerting, notified });
    });

    it('escapes regex special characters in case-insensitive search', async () => {
      fetchMock.mockResolvedValue({ ok: true, text: async () => '<html>a.b</html>' });
      const outcome = await runCheck(makeCfg({ searchText: 'a.b', caseSensitiveSearch: 'no' }), NOW);
      expect(outcome.result).toBe('found');
    });
  });

  it('sends desktop UA only when webPlatformType is desktop', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    await runCheck(makeCfg({ webPlatformType: 'desktop' }), NOW);
    expect(fetchMock).toHaveBeenCalledWith(URL, {
      headers: { 'User-Agent': USER_AGENT_DESKTOP },
      signal: expect.any(Object),
    });
    await runCheck(makeCfg({ webPlatformType: 'mobile' }), NOW);
    expect(fetchMock.mock.calls[1][1]?.headers).toBeUndefined();
  });

  it('does nothing when url is empty', async () => {
    const outcome = await runCheck(makeCfg({ url: '' }), NOW);
    expect(outcome).toEqual({ result: '', alerting: false, notified: false });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedSave).not.toHaveBeenCalled();
  });

  it('does nothing when searchText is empty', async () => {
    const outcome = await runCheck(makeCfg({ searchText: '' }), NOW);
    expect(outcome).toEqual({ result: '', alerting: false, notified: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('records the failure and never notifies on a network error', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    const outcome = await runCheck(makeCfg({ alerting: 'yes' }), NOW);
    expect(outcome).toEqual({ result: 'error', alerting: true, notified: false, error: 'network error' });
    expect(mockedSave).toHaveBeenCalledWith({
      lastChecked: '1000',
      lastResult: 'error',
      lastError: 'network error',
    });
    expect(mockedShow).not.toHaveBeenCalled();
  });

  it('records an HTTP status failure as an error, not an absence', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, text: async () => '' });
    const outcome = await runCheck(makeCfg(), NOW);
    expect(outcome.error).toBe('HTTP 403');
  });

  it('notifies on the transition into the alert state', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    const first = await runCheck(makeCfg({ alerting: 'no', lastNotifiedAt: '0' }), NOW);
    expect(first).toEqual({ result: 'found', alerting: true, notified: true });
    expect(mockedSave).toHaveBeenCalledWith({ alerting: 'yes', lastNotifiedAt: '1000' });
  });

  it('stays quiet while alerting inside cooldown', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    const again = await runCheck(makeCfg({ alerting: 'yes', lastNotifiedAt: '1000' }), 60_000);
    expect(again).toEqual({ result: 'found', alerting: true, notified: false });
    expect(mockedShow).not.toHaveBeenCalled();
  });

  it('re-notifies after cooldown', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    const later = await runCheck(makeCfg({ alerting: 'yes', lastNotifiedAt: '1000' }), 3_601_000);
    expect(later.notified).toBe(true);
    expect(mockedSave).toHaveBeenCalledWith({ alerting: 'yes', lastNotifiedAt: '3601000' });
  });

  it('clears alerting without notifying', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => '<html>gone</html>' });
    const cleared = await runCheck(makeCfg({ alerting: 'yes', lastNotifiedAt: '1000' }), 5_000);
    expect(cleared).toEqual({ result: 'absent', alerting: false, notified: false });
    expect(mockedSave).toHaveBeenCalledWith({ alerting: 'no' });
  });

  it('re-entering alert notifies immediately', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    const back = await runCheck(makeCfg({ alerting: 'no', lastNotifiedAt: '1000' }), 6_000);
    expect(back.notified).toBe(true);
  });

  it('treats empty stored lastNotifiedAt as elapsed cooldown while alerting', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    const outcome = await runCheck(makeCfg({ alerting: 'yes', lastNotifiedAt: '' }), 4_000_000);
    expect(outcome.notified).toBe(true);
  });

  it('persists lastChecked on every successful fetch', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => '<html>nothing</html>' });
    await runCheck(makeCfg(), NOW);
    expect(mockedSave).toHaveBeenCalledWith(
      expect.objectContaining({ lastChecked: '1000', lastResult: 'absent', lastError: '' }),
    );
  });

  it('does not notify when permission denied, but still records result', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    mockedSetup.mockResolvedValue(false);
    const outcome = await runCheck(makeCfg(), NOW);
    expect(outcome).toEqual({ result: 'found', alerting: true, notified: false });
    expect(mockedShow).not.toHaveBeenCalled();
  });

  it('still notifies after cooldown when previous state saved', async () => {
    fetchMock.mockResolvedValue({ ok: true, text: async () => HTML });
    mockedSetup.mockResolvedValue(true);
    const outcome = await runCheck(makeCfg({ alerting: 'yes', lastNotifiedAt: '0' }), 4_000_000);
    expect(outcome.notified).toBe(true);
  });
});
