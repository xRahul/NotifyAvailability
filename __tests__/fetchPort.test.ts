import { runCheck } from '../src/services/checkService';
import { DEFAULT_CONFIG, WatchConfig } from '../src/domain/watchConfig';

jest.mock('../src/services/notificationService', () => ({
  __esModule: true,
  AVAILABILITY_CHANNEL_ID: 'availability',
  ensureNotificationSetup: jest.fn().mockResolvedValue(true),
  showAvailabilityNotification: jest.fn(),
}));

jest.mock('../src/storage/configStorage', () => ({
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
  await expect(runCheck(cfg, fake)).resolves.toEqual({
    textFound: true,
    notified: true,
  });
  expect(fake).toHaveBeenCalledWith('https://example.com/product', 'mobile');
  expect(globalThis.fetch).toBe(originalFetch);
});
