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

import { LogoutCommand } from '../src/cli/logout-cli';

describe('LogoutCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('sends refresh token to server and clears local session', async () => {
        mockConfig.get.mockReturnValue('my-refresh-token');
        mockPost.mockResolvedValueOnce({});

        const instance = new LogoutCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        expect(mockPost).toHaveBeenCalledWith('/auth/logout', { refresh_token: 'my-refresh-token' });
        expect(mockConfig.delete).toHaveBeenCalledWith('accessToken');
        expect(mockConfig.delete).toHaveBeenCalledWith('refreshToken');
        expect(mockConfig.delete).toHaveBeenCalledWith('user');
        expect(mockRuntime.success).toHaveBeenCalledWith('Logged out successfully from this device.');
    });

    it('clears local session even if server request fails', async () => {
        mockConfig.get.mockReturnValue('my-refresh-token');
        mockPost.mockRejectedValueOnce(new Error('Network error'));

        const instance = new LogoutCommand() as unknown as { execute(): Promise<void> };
        await instance.execute();

        // Should still clear local tokens despite server failure
        expect(mockConfig.delete).toHaveBeenCalledWith('accessToken');
        expect(mockConfig.delete).toHaveBeenCalledWith('refreshToken');
        expect(mockConfig.delete).toHaveBeenCalledWith('user');
        expect(mockRuntime.success).toHaveBeenCalledWith('Logged out successfully from this device.');
    });
});
