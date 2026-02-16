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

import { ProfileCommand } from '../src/cli/profile-cli';

describe('ProfileCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('displays full user profile and balance', async () => {
        mockGet.mockResolvedValueOnce({
            data: {
                profile: {
                    firstname: 'John',
                    lastname: 'Doe',
                    email: 'john@example.com',
                    phone: '08012345678',
                    status: 'ACTIVE',
                    kycTier: 2,
                    kycVerificationStatus: 'VERIFIED',
                },
                balance: 50000,
            },
        });

        const instance = new ProfileCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockGet).toHaveBeenCalledWith('/naira/profile');
        expect(mockRuntime.log).toHaveBeenCalledWith('--- User Profile ---');
        expect(mockRuntime.log).toHaveBeenCalledWith('Name:   John Doe');
        expect(mockRuntime.log).toHaveBeenCalledWith('Email:  john@example.com');
        expect(mockRuntime.log).toHaveBeenCalledWith('Phone:  08012345678');
        expect(mockRuntime.log).toHaveBeenCalledWith('Status: ACTIVE');
        expect(mockRuntime.log).toHaveBeenCalledWith('KYC:    Tier 2 (VERIFIED)');
        expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('50,000'));
    });

    it('displays N/A for missing phone', async () => {
        mockGet.mockResolvedValueOnce({
            data: {
                profile: {
                    firstname: 'Jane',
                    lastname: 'Doe',
                    email: 'jane@example.com',
                    status: 'ACTIVE',
                    kycTier: 1,
                    kycVerificationStatus: 'PENDING',
                },
                balance: 0,
            },
        });

        const instance = new ProfileCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.log).toHaveBeenCalledWith('Phone:  N/A');
    });

    it('handles API error', async () => {
        mockGet.mockRejectedValueOnce({
            isAxiosError: true,
            response: { data: { message: 'Not authenticated' } },
        });

        const instance = new ProfileCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.error).toHaveBeenCalledWith('Not authenticated');
    });
});
