import { runCheck } from '../src/application/runCheck';
import { DEFAULT_CONFIG, WatchConfig } from '../src/domain/watchConfig';

jest.mock('../src/adapters/notifications', () => ({
  __esModule: true,
  AVAILABILITY_CHANNEL_ID: 'availability',
  ensureNotificationSetup: jest.fn().mockResolvedValue(true),
  showAvailabilityNotification: jest.fn(),
}));

jest.mock('../src/adapters/configStorage', () => ({
  __esModule: true,
  saveWatchConfig: jest.fn(),
}));

const cfg: WatchConfig = {
  ...DEFAULT_CONFIG,
  url: 'https://example.com/product',
  searchText: 'In Stock',
  taskSet: 'yes',
};

it('uses injected fetchText port without touching global fetch', async () => {
  const originalFetch = globalThis.fetch;
  const fake = jest.fn().mockResolvedValue('<html>In Stock</html>');
  await expect(runCheck(cfg, 1000, fake)).resolves.toEqual({
    result: 'found',
    alerting: true,
    notified: true,
  });
  expect(fake).toHaveBeenCalledWith('https://example.com/product', 'mobile');
  expect(globalThis.fetch).toBe(originalFetch);
});
