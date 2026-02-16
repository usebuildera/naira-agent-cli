import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPost, mockRuntime, mockConfig } = vi.hoisted(() => ({
    mockPost: vi.fn(),
    mockRuntime: {
        log: vi.fn(),
        error: vi.fn(),
        success: vi.fn(),
        warn: vi.fn(),
    },
    mockConfig: {
        get: vi.fn(),
        set: vi.fn(),
        delete: vi.fn(),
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

vi.mock('../src/utils/config', () => ({
    __esModule: true,
    default: mockConfig,
}));

vi.mock('axios', () => ({
    __esModule: true,
    default: {
        isAxiosError: vi.fn((err: unknown) => Boolean((err as Record<string, unknown>)?.isAxiosError)),
    },
}));

vi.mock('crypto', () => ({
    randomUUID: () => 'test-uuid-1234',
}));

import { LoginCommand } from '../src/cli/login-cli';

describe('LoginCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('generates a deviceId if one does not exist and posts authorize', async () => {
        mockConfig.get.mockReturnValue(undefined);
        mockPost.mockResolvedValueOnce({
            data: {
                verification_uri: 'https://example.com/verify',
                user_code: 'ABCD-1234',
                device_code: 'dev-code-1',
                interval: 5,
            },
        });

        const instance = new LoginCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockConfig.set).toHaveBeenCalledWith('deviceId', 'test-uuid-1234');
        expect(mockPost).toHaveBeenCalledWith('/auth/device/authorize', {
            client_id: 'test-uuid-1234',
            client_name: 'Naira CLI',
        });
        expect(mockRuntime.log).toHaveBeenCalledWith('Visit: https://example.com/verify');
        expect(mockRuntime.log).toHaveBeenCalledWith('Enter Code: ABCD-1234');
    });

    it('uses existing deviceId if available', async () => {
        mockConfig.get.mockReturnValue('existing-device-id');
        mockPost.mockResolvedValueOnce({
            data: {
                verification_uri_complete: 'https://example.com/verify?code=ABCD',
                device_code: 'dev-code-1',
                interval: 5,
            },
        });

        const instance = new LoginCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockConfig.set).not.toHaveBeenCalledWith('deviceId', expect.anything());
        expect(mockPost).toHaveBeenCalledWith('/auth/device/authorize', {
            client_id: 'existing-device-id',
            client_name: 'Naira CLI',
        });
        expect(mockRuntime.log).toHaveBeenCalledWith('Visit: https://example.com/verify?code=ABCD');
    });

    it('handles authorize API error', async () => {
        mockConfig.get.mockReturnValue('device-id');
        mockPost.mockRejectedValueOnce({
            isAxiosError: true,
            response: { data: { message: 'Server error' } },
        });

        const instance = new LoginCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockRuntime.error).toHaveBeenCalledWith('Server error');
    });
});
