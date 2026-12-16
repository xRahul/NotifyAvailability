import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { resumeWatchIfNeeded } from '../src/adapters/backgroundFetch';
import { useWatchConfig } from '../src/hooks/useWatchConfig';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
  setItem: (key: string, value: string) => { mockStore.set(key, value); return Promise.resolve(); },
  getMany: (keys: string[]) => Promise.resolve(keys.reduce<Record<string, string | null>>((acc, key) => { acc[key] = mockStore.get(key) ?? null; return acc; }, {})),
  setMany: (entries: Record<string, string>) => { for (const [key, value] of Object.entries(entries)) mockStore.set(key, value); return Promise.resolve(); },
  getAllKeys: () => Promise.resolve(Array.from(mockStore.keys())),
  clear: () => { mockStore.clear(); return Promise.resolve(); },
}));

jest.mock('../src/adapters/backgroundFetch', () => ({
  __esModule: true,
  startWatch: jest.fn(),
  stopWatch: jest.fn(),
  resumeWatchIfNeeded: jest.fn(),
}));

const mockedResume = resumeWatchIfNeeded as jest.MockedFunction<typeof resumeWatchIfNeeded>;

describe('useWatchConfig', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
    mockedResume.mockResolvedValue(undefined);
  });

  it('persists a field and keeps config state', async () => {
    const { result } = await renderHook(() => useWatchConfig());
    await act(async () => {
      result.current.persist('caseSensitiveSearch', 'no');
    });
    await waitFor(() => expect(mockStore.get('caseSensitiveSearch')).toBe('no'));
  });

  it('auto-resumes on mount when taskSet is yes', async () => {
    mockStore.set('taskSet', 'yes');
    await renderHook(() => useWatchConfig());
    await waitFor(() => expect(mockedResume).toHaveBeenCalledTimes(1));
  });
});
