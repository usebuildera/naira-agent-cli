import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPost, mockRuntime } = vi.hoisted(() => ({
  mockPost: vi.fn(),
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
    post: mockPost,
  },
}));

vi.mock('../src/runtime', () => ({
  __esModule: true,
  defaultRuntime: mockRuntime,
}));

import { TransferCommand } from '../src/cli/transfer-cli';

describe('TransferCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects invalid transfer amount before calling API', async () => {
    await TransferCommand.execute({
      bankCode: '100004',
      accountNumber: '0123456789',
      amount: 'abc',
    });

    expect(mockPost).not.toHaveBeenCalled();
    expect(mockRuntime.error).toHaveBeenCalledWith(
      'Amount must be a valid number greater than 0.'
    );
  });

  it('initiates transfer for valid input', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        reference: 'ref-1',
        status: 'PENDING',
        amount: 2500,
        id: 'tx-1'
      }
    });

    await TransferCommand.execute({
      bankCode: '100004',
      accountNumber: '0123456789',
      amount: '2500',
      reason: 'Lunch',
    });

    expect(mockPost).toHaveBeenCalledWith(
      '/naira/transfer',
      {
        bankCode: '100004',
        accountNumber: '0123456789',
        amount: 2500,
        reason: 'Lunch',
      },
      { headers: undefined },
    );
    expect(mockRuntime.success).toHaveBeenCalledWith('Transfer initiated successfully!');
    expect(mockRuntime.log).toHaveBeenCalledWith('Reference: ref-1');
  });
});
