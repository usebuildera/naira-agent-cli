import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGet, mockRuntime } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockRuntime: {
    log: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
    warn: vi.fn(),
  },
}));

vi.mock('../src/utils/api', () => ({
  __esModule: true,
  default: {
    get: mockGet,
  },
}));

vi.mock('../src/runtime', () => ({
  __esModule: true,
  defaultRuntime: mockRuntime,
}));

import { HistoryCommand } from '../src/cli/history-cli';

describe('HistoryCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects non-positive limit before calling API', async () => {
    const cmd = new HistoryCommand() as any;
    await cmd.execute({ limit: '0', offset: '0' });

    expect(mockGet).not.toHaveBeenCalled();
    expect(mockRuntime.error).toHaveBeenCalledWith(
      'Limit must be an integer greater than 0.'
    );
  });

  it('rejects negative offset before calling API', async () => {
    const cmd = new HistoryCommand() as any;
    await cmd.execute({ limit: '10', offset: '-1' });

    expect(mockGet).not.toHaveBeenCalled();
    expect(mockRuntime.error).toHaveBeenCalledWith(
      'Offset must be an integer greater than or equal to 0.'
    );
  });

  it('passes parsed numeric params to history endpoint', async () => {
    mockGet.mockResolvedValueOnce({ data: [] });

    const cmd = new HistoryCommand() as any;
    await cmd.execute({ limit: '12', offset: '3' });

    expect(mockGet).toHaveBeenCalledWith('/naira/history', {
      params: {
        limit: 12,
        offset: 3,
      },
    });
  });
});
