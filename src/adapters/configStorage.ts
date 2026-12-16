import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_CONFIG, WatchConfig } from '../domain/watchConfig';

const CONFIG_KEYS = [
  'url',
  'searchText',
  'taskSet',
  'webPlatformType',
  'lastChecked',
  'caseSensitiveSearch',
  'searchAbsence',
  'lastResult',
  'lastError',
  'alerting',
  'lastNotifiedAt',
] as const;

export async function loadWatchConfig(): Promise<WatchConfig> {
  const values = await AsyncStorage.getMany([...CONFIG_KEYS]);
  const updates: Partial<Record<keyof WatchConfig, string>> = {};
  for (const key of CONFIG_KEYS) {
    const value = values[key];
    if (value !== null) {
      updates[key] = value;
    }
  }
  return { ...DEFAULT_CONFIG, ...updates } as WatchConfig;
}

export async function saveWatchConfig(
  patch: Partial<WatchConfig>,
): Promise<void> {
  const entries: Record<string, string> = {};
  for (const key of CONFIG_KEYS) {
    if (patch[key] !== undefined) {
      entries[key] = String(patch[key]);
    }
  }
  await AsyncStorage.setMany(entries);
}
