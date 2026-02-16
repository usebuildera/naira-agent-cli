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

import { BanksCommand } from '../src/cli/banks-cli';

describe('BanksCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('displays list of supported banks', async () => {
        mockGet.mockResolvedValueOnce({
            data: [
                { name: 'Access Bank', code: '044' },
                { name: 'OPay', code: '100004' },
            ],
        });

        const instance = new BanksCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockGet).toHaveBeenCalledWith('/naira/banks');
        expect(mockRuntime.log).toHaveBeenCalledWith('--- Supported Banks ---');
        expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('Access Bank'));
        expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('100004'));
    });

    it('logs message when no banks found', async () => {
        mockGet.mockResolvedValueOnce({ data: [] });

        const instance = new BanksCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.log).toHaveBeenCalledWith('No banks found.');
    });

    it('handles API errors', async () => {
        mockGet.mockRejectedValueOnce({
            isAxiosError: true,
            response: { data: { message: 'Service unavailable' } },
        });

        const instance = new BanksCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.error).toHaveBeenCalledWith('Service unavailable');
    });
});
