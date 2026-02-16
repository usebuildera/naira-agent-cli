import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGet, mockPost, mockRuntime } = vi.hoisted(() => ({
    mockGet: vi.fn(),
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
        get: mockGet,
        post: mockPost,
    },
}));

vi.mock('../src/runtime', () => ({
    __esModule: true,
    defaultRuntime: mockRuntime,
}));

vi.mock('axios', () => ({
    __esModule: true,
    default: {
        isAxiosError: vi.fn((err: unknown) => Boolean((err as Record<string, unknown>)?.isAxiosError)),
    },
}));

import { AccountsCommand } from '../src/cli/accounts-cli';

describe('AccountsCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('list', () => {
        it('displays accounts when data is returned', async () => {
            mockGet.mockResolvedValueOnce({
                data: [
                    { bankName: 'OPay', accountNumber: '1234567890', accountName: 'John Doe' },
                    { bankName: 'PalmPay', accountNumber: '0987654321', accountName: 'Jane Doe' },
                ],
            });

            const instance = new AccountsCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockGet).toHaveBeenCalledWith('/naira/accounts');
            expect(mockRuntime.log).toHaveBeenCalledWith('--- Virtual Accounts ---');
            expect(mockRuntime.log).toHaveBeenCalledWith(
                expect.stringContaining('OPay')
            );
            expect(mockRuntime.log).toHaveBeenCalledWith(
                expect.stringContaining('1234567890')
            );
        });

        it('logs message when no accounts exist', async () => {
            mockGet.mockResolvedValueOnce({ data: [] });

            const instance = new AccountsCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockRuntime.log).toHaveBeenCalledWith(
                'No virtual accounts found. They are usually created automatically after successful KYC.'
            );
        });

        it('handles API errors gracefully', async () => {
            mockGet.mockRejectedValueOnce({ isAxiosError: true, response: { data: { message: 'Unauthorized' } } });

            const instance = new AccountsCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockRuntime.error).toHaveBeenCalledWith('Unauthorized');
        });
    });
});
