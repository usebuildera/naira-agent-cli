import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockConfig = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

const mockApiRequest = vi.fn();
const requestUse = vi.fn();
let responseErrorHandler: ((error: any) => Promise<unknown>) | undefined;

(mockApiRequest as any).interceptors = {
  request: {
    use: requestUse,
  },
  response: {
    use: vi.fn((_: unknown, onError: (error: any) => Promise<unknown>) => {
      responseErrorHandler = onError;
    }),
  },
};

vi.mock('../src/utils/config', () => ({
  __esModule: true,
  default: mockConfig,
}));

vi.mock('axios', () => {
  const create = vi.fn(() => mockApiRequest);
  const post = vi.fn();
  const isAxiosError = vi.fn((error: any) => Boolean(error?.isAxiosError));
  return {
    __esModule: true,
    default: { create, post, isAxiosError },
    create,
    post,
    isAxiosError,
  };
});

import axios from 'axios';

describe('api interceptor', () => {
  const loadApiModule = async () => {
    await import('../src/utils/api');
  };

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    responseErrorHandler = undefined;
    mockConfig.get.mockReset();
    mockConfig.set.mockReset();
    mockConfig.delete.mockReset();
  });

  it('rejects cleanly when axios error has no config', async () => {
    await loadApiModule();

    const handler = responseErrorHandler as (error: any) => Promise<unknown>;
    const error = { response: { status: 401 } };

    await expect(handler(error)).rejects.toBe(error);
  });

  it('clears local session if refresh fails after 401', async () => {
    await loadApiModule();

    mockConfig.get.mockImplementation((key: string) => {
      if (key === 'refreshToken') return 'refresh-token';
      if (key === 'serverUrl') return 'http://localhost:3000/api';
      return undefined;
    });

    (axios as any).post.mockRejectedValueOnce(new Error('refresh failed'));

    const originalRequest: Record<string, unknown> = { headers: {} };
    const handler = responseErrorHandler as (error: any) => Promise<unknown>;

    await expect(
      handler({
        config: originalRequest,
        response: { status: 401 },
      })
    ).rejects.toBeDefined();

    expect(mockConfig.delete).toHaveBeenCalledWith('accessToken');
    expect(mockConfig.delete).toHaveBeenCalledWith('refreshToken');
    expect(mockConfig.delete).toHaveBeenCalledWith('user');
  });
});
