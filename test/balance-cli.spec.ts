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

vi.mock('axios', () => ({
    __esModule: true,
    default: {
        isAxiosError: vi.fn((err: unknown) => Boolean((err as Record<string, unknown>)?.isAxiosError)),
    },
}));

import { BalanceCommand } from '../src/cli/balance-cli';

describe('BalanceCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('displays balance and linked accounts', async () => {
        mockGet
            .mockResolvedValueOnce({ data: { balance: 15000, currency: 'NGN' } })
            .mockResolvedValueOnce({
                data: [{ bankName: 'OPay', accountNumber: '1234567890', accountName: 'John Doe' }],
            });

        const instance = new BalanceCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.log).toHaveBeenCalledWith('Balance: NGN 15000');
        expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('Linked Accounts'));
        expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('OPay'));
    });

    it('displays balance without accounts if accounts fetch fails', async () => {
        mockGet
            .mockResolvedValueOnce({ data: { balance: 500, currency: 'NGN' } })
            .mockRejectedValueOnce(new Error('Network error'));

        const instance = new BalanceCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.log).toHaveBeenCalledWith('Balance: NGN 500');
        expect(mockRuntime.error).not.toHaveBeenCalled();
    });

    it('handles balance API error', async () => {
        mockGet.mockRejectedValueOnce({
            isAxiosError: true,
            response: { data: { message: 'Session expired' } },
        });

        const instance = new BalanceCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.error).toHaveBeenCalledWith('Session expired');
    });
});
