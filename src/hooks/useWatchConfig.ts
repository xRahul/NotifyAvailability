import { useCallback, useEffect, useState } from 'react';

import { resumeWatchIfNeeded, startWatch, stopWatch } from '../adapters/backgroundFetch';
import { loadWatchConfig, saveWatchConfig } from '../adapters/configStorage';
import { ensureNotificationSetup } from '../adapters/notifications';
import { runCheck } from '../application/runCheck';
import { DEFAULT_CONFIG, WatchConfig } from '../domain/watchConfig';

const URL_PATTERN = /^https:\/\//i;
const URL_ERROR = 'URL must start with https://';
const SEARCH_ERROR = 'Search string cannot be empty';

async function performCheck(
  cfg: WatchConfig,
  onStored: (stored: WatchConfig) => void,
): Promise<void> {
  await runCheck(cfg);
  const stored = await loadWatchConfig();
  onStored(stored);
}

export interface WatchConfigApi {
  config: WatchConfig;
  loading: boolean;
  formError: string | null;
  persist: <K extends keyof WatchConfig>(key: K, value: WatchConfig[K]) => void;
  patchConfig: (patch: Partial<WatchConfig>) => void;
  startWatchFlow: () => Promise<void>;
  stopWatchFlow: () => Promise<void>;
}

export function useWatchConfig(): WatchConfigApi {
  const [config, setConfig] = useState<WatchConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const patchConfig = useCallback((patch: Partial<WatchConfig>): void => {
    setConfig(prev => ({ ...prev, ...patch }));
  }, []);

  const tick = useCallback(async (): Promise<void> => {
    try {
      const cfg = await loadWatchConfig();
      await performCheck(cfg, stored =>
        setConfig(prev => ({
          ...prev,
          lastChecked: stored.lastChecked,
          lastResult: stored.lastResult,
          lastError: stored.lastError,
          alerting: stored.alerting,
        })),
      );
    } catch (error) {
      console.error('[App] background check failed', error);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initialize = async (): Promise<void> => {
      try {
        const stored = await loadWatchConfig();
        if (!active) {
          return;
        }
        setConfig(stored);
        await resumeWatchIfNeeded(tick);
      } catch (error) {
        console.error('[App] startup failed', error);
      }
    };
    initialize();
    return () => {
      active = false;
    };
  }, [tick]);

  const persist = <K extends keyof WatchConfig>(
    key: K,
    value: WatchConfig[K],
  ): void => {
    const patch: Partial<WatchConfig> = {};
    patch[key] = value;
    saveWatchConfig(patch).catch(error =>
      console.error(`[App] failed to persist ${key}`, error),
    );
  };

  const startWatchFlow = async (): Promise<void> => {
    const trimmedUrl = config.url.trim();
    if (!URL_PATTERN.test(trimmedUrl)) {
      setFormError(URL_ERROR);
      return;
    }
    if (!config.searchText.trim()) {
      setFormError(SEARCH_ERROR);
      return;
    }
    setFormError(null);
    setLoading(true);
    try {
      if (!(await ensureNotificationSetup())) {
        return;
      }
      const nextConfig: WatchConfig = {
        ...config,
        url: trimmedUrl,
        taskSet: 'yes',
      };
      setConfig(nextConfig);
      try {
        await saveWatchConfig(nextConfig);
        await startWatch(tick);
        await performCheck(nextConfig, stored =>
          setConfig(prev => ({
            ...prev,
            lastChecked: stored.lastChecked,
            lastResult: stored.lastResult,
            lastError: stored.lastError,
            alerting: stored.alerting,
          })),
        );
      } catch (error) {
        console.error('[App] watch start failed', error);
      }
    } catch (error) {
      console.error('[App] start failed', error);
    } finally {
      setLoading(false);
    }
  };

  const stopWatchFlow = async (): Promise<void> => {
    setConfig(prev => ({ ...prev, taskSet: 'no' }));
    try {
      await stopWatch();
    } catch (error) {
      console.error('[App] stop failed', error);
    } finally {
      try {
        await saveWatchConfig({ taskSet: 'no' });
      } catch (error) {
        console.error('[App] failed to persist stop', error);
      }
    }
  };

  return {
    config,
    loading,
    formError,
    persist,
    patchConfig,
    startWatchFlow,
    stopWatchFlow,
  };
}
