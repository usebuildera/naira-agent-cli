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

vi.mock('axios', () => ({
    __esModule: true,
    default: {
        isAxiosError: vi.fn((err: unknown) => Boolean((err as Record<string, unknown>)?.isAxiosError)),
    },
}));

import { ResolveCommand } from '../src/cli/resolve-cli';

describe('ResolveCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('resolves and displays account details', async () => {
        mockPost.mockResolvedValueOnce({
            data: { accountName: 'John Doe' },
        });

        const instance = new ResolveCommand() as unknown as {
            execute(opts: { bank: string; account: string }): Promise<void>;
        };
        await instance.execute({ bank: '100004', account: '0123456789' });

        expect(mockPost).toHaveBeenCalledWith('/naira/transfer/resolve', {
            bankCode: '100004',
            accountNumber: '0123456789',
        });
        expect(mockRuntime.log).toHaveBeenCalledWith('--- Account Details ---');
        expect(mockRuntime.log).toHaveBeenCalledWith('Account Name:   John Doe');
        expect(mockRuntime.log).toHaveBeenCalledWith('Account Number: 0123456789');
        expect(mockRuntime.log).toHaveBeenCalledWith('Bank Code:      100004');
    });

    it('shows error when accountName is missing from response', async () => {
        mockPost.mockResolvedValueOnce({ data: {} });

        const instance = new ResolveCommand() as unknown as {
            execute(opts: { bank: string; account: string }): Promise<void>;
        };
        await instance.execute({ bank: '100004', account: '0000000000' });

        expect(mockRuntime.error).toHaveBeenCalledWith(
            'Could not resolve account name. Please verify the bank code and account number.'
        );
    });

    it('handles null response data', async () => {
        mockPost.mockResolvedValueOnce({ data: null });

        const instance = new ResolveCommand() as unknown as {
            execute(opts: { bank: string; account: string }): Promise<void>;
        };
        await instance.execute({ bank: '100004', account: '0000000000' });

        expect(mockRuntime.error).toHaveBeenCalledWith(
            'Could not resolve account name. Please verify the bank code and account number.'
        );
    });

    it('handles API error', async () => {
        mockPost.mockRejectedValueOnce({
            isAxiosError: true,
            response: { data: { message: 'Invalid bank code' } },
        });

        const instance = new ResolveCommand() as unknown as {
            execute(opts: { bank: string; account: string }): Promise<void>;
        };
        await instance.execute({ bank: 'invalid', account: '0123456789' });

        expect(mockRuntime.error).toHaveBeenCalledWith('Invalid bank code');
    });
});
