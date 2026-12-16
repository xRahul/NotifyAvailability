import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadWatchConfig, saveWatchConfig } from '../src/adapters/configStorage';
import { DEFAULT_CONFIG } from '../src/domain/watchConfig';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
  setItem: (key: string, value: string) => {
    mockStore.set(key, value);
    return Promise.resolve();
  },
  getMany: (keys: string[]) =>
    Promise.resolve(
      keys.reduce<Record<string, string | null>>((acc, key) => {
        acc[key] = mockStore.get(key) ?? null;
        return acc;
      }, {}),
    ),
  setMany: (entries: Record<string, string>) => {
    for (const [key, value] of Object.entries(entries)) {
      mockStore.set(key, value);
    }
    return Promise.resolve();
  },
  getAllKeys: () => Promise.resolve(Array.from(mockStore.keys())),
  clear: () => {
    mockStore.clear();
    return Promise.resolve();
  },
}));

describe('configStorage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns DEFAULT_CONFIG when storage is empty', async () => {
    await expect(loadWatchConfig()).resolves.toEqual(DEFAULT_CONFIG);
  });

  it('honors legacy stored values and keeps defaults for missing keys', async () => {
    await AsyncStorage.setItem('url', 'https://example.com');
    await AsyncStorage.setItem('taskSet', 'yes');
    await AsyncStorage.setItem('lastChecked', '1700000000000');

    await expect(loadWatchConfig()).resolves.toEqual({
      ...DEFAULT_CONFIG,
      url: 'https://example.com',
      taskSet: 'yes',
      lastChecked: '1700000000000',
    });
  });

  it('saveWatchConfig writes only patch fields', async () => {
    await saveWatchConfig({ url: 'https://example.com', taskSet: 'yes' });

    await expect(AsyncStorage.getAllKeys()).resolves.toEqual([
      'url',
      'taskSet',
    ]);
    await expect(AsyncStorage.getItem('url')).resolves.toBe(
      'https://example.com',
    );
    await expect(AsyncStorage.getItem('taskSet')).resolves.toBe('yes');
  });

  it('skips explicitly undefined patch fields', async () => {
    await saveWatchConfig({ url: undefined, searchText: 'In Stock' });

    await expect(AsyncStorage.getAllKeys()).resolves.toEqual(['searchText']);
    await expect(AsyncStorage.getItem('url')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('searchText')).resolves.toBe('In Stock');
  });

  it('round-trips a saved patch onto defaults', async () => {
    await saveWatchConfig({
      url: 'https://example.com/page',
      searchText: 'In Stock',
      caseSensitiveSearch: 'no',
    });

    await expect(loadWatchConfig()).resolves.toEqual({
      ...DEFAULT_CONFIG,
      url: 'https://example.com/page',
      searchText: 'In Stock',
      caseSensitiveSearch: 'no',
    });
  });

  it('hydrates unknown stored values verbatim (pins F-07 as-is)', async () => {
    await AsyncStorage.setItem('taskSet', 'maybe');
    await AsyncStorage.setItem('webPlatformType', 'toaster');
    await AsyncStorage.setItem('caseSensitiveSearch', 'perhaps');
    await AsyncStorage.setItem('searchAbsence', 'sometimes');
    const cfg = await loadWatchConfig();
    expect(cfg.taskSet).toBe('maybe');
    expect(cfg.webPlatformType).toBe('toaster');
    expect(cfg.caseSensitiveSearch).toBe('perhaps');
    expect(cfg.searchAbsence).toBe('sometimes');
  });

  it('writes every WatchConfig field under its own key', async () => {
    const all = {
      url: 'u', searchText: 's', taskSet: 'yes' as const,
      webPlatformType: 'desktop' as const, lastChecked: '1',
      caseSensitiveSearch: 'no' as const, searchAbsence: 'yes' as const,
    };
    await saveWatchConfig(all);
    const keys = await AsyncStorage.getAllKeys();
    expect([...keys].sort()).toEqual(Object.keys(all).sort());
  });

  it('defaults check state on a fresh install', async () => {
    const cfg = await loadWatchConfig();
    expect(cfg.lastResult).toBe('');
    expect(cfg.lastError).toBe('');
    expect(cfg.alerting).toBe('no');
    expect(cfg.lastNotifiedAt).toBe('0');
  });

  it('hydrates stored lastResult/lastNotifiedAt verbatim', async () => {
    await AsyncStorage.setItem('lastResult', 'bogus');
    await AsyncStorage.setItem('lastNotifiedAt', '');
    const cfg = await loadWatchConfig();
    expect(cfg.lastResult).toBe('bogus');
    expect(cfg.lastNotifiedAt).toBe('');
  });

  it('round-trips the four check-state keys', async () => {
    await saveWatchConfig({
      lastResult: 'error',
      lastError: 'HTTP 403',
      alerting: 'yes',
      lastNotifiedAt: '1760000000000',
    });
    const cfg = await loadWatchConfig();
    expect(cfg.lastResult).toBe('error');
    expect(cfg.lastError).toBe('HTTP 403');
    expect(cfg.alerting).toBe('yes');
    expect(cfg.lastNotifiedAt).toBe('1760000000000');
  });
});
