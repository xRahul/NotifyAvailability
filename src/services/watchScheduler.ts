import BackgroundFetch, {
  type HeadlessEvent,
} from 'react-native-background-fetch';

import { loadWatchConfig } from '../storage/configStorage';
import { WatchConfig } from '../domain/watchConfig';

import { runCheck } from './checkService';

const MINIMUM_FETCH_INTERVAL_MINUTES = 15;

type Tick = () => Promise<void>;

export type SchedulerBackend = Pick<
  typeof BackgroundFetch,
  'configure' | 'start' | 'stop' | 'finish'
>;

async function runGuardedTask(
  taskId: string,
  performCheck: (cfg: WatchConfig) => Promise<unknown>,
  backend: SchedulerBackend,
): Promise<void> {
  try {
    const cfg = await loadWatchConfig();
    if (cfg.taskSet !== 'yes' || cfg.url === '' || cfg.searchText === '') {
      return;
    }
    await performCheck(cfg);
  } catch (error) {
    console.error('[watchScheduler]', error);
  } finally {
    backend.finish(taskId);
  }
}

export async function startWatch(
  onTick: Tick,
  backend: SchedulerBackend = BackgroundFetch,
): Promise<void> {
  await backend.configure(
    {
      minimumFetchInterval: MINIMUM_FETCH_INTERVAL_MINUTES,
      stopOnTerminate: false,
      startOnBoot: true,
      enableHeadless: true,
    },
    async taskId => {
      await runGuardedTask(taskId, async () => onTick(), backend);
    },
    taskId => {
      console.error('[watchScheduler] timeout', taskId);
      backend.finish(taskId);
    },
  );
  await backend.start();
}

export async function stopWatch(
  backend: SchedulerBackend = BackgroundFetch,
): Promise<void> {
  await backend.stop();
}

export async function resumeWatchIfNeeded(
  onTick: Tick,
  backend: SchedulerBackend = BackgroundFetch,
): Promise<void> {
  const cfg = await loadWatchConfig();
  if (cfg.taskSet === 'yes') {
    await startWatch(onTick, backend);
  } else {
    await stopWatch(backend);
  }
}

export async function runScheduledCheck(
  event: HeadlessEvent,
  backend: SchedulerBackend = BackgroundFetch,
): Promise<void> {
  if (event.timeout) {
    backend.finish(event.taskId);
    return;
  }
  await runGuardedTask(event.taskId, runCheck, backend);
}
