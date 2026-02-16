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

import { BeneficiaryCommand } from '../src/cli/beneficiary-cli';

describe('BeneficiaryCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('list', () => {
        it('displays saved beneficiaries', async () => {
            mockGet.mockResolvedValueOnce({
                data: [
                    { accountName: 'Jane Doe', bankName: 'GTBank', accountNumber: '0011223344' },
                ],
            });

            const instance = new BeneficiaryCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockGet).toHaveBeenCalledWith('/naira/beneficiaries');
            expect(mockRuntime.log).toHaveBeenCalledWith('--- Beneficiaries ---');
            expect(mockRuntime.log).toHaveBeenCalledWith(expect.stringContaining('Jane Doe'));
        });

        it('shows message when no beneficiaries saved', async () => {
            mockGet.mockResolvedValueOnce({ data: [] });

            const instance = new BeneficiaryCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockRuntime.log).toHaveBeenCalledWith('No beneficiaries saved.');
        });

        it('handles API error on list', async () => {
            mockGet.mockRejectedValueOnce({
                isAxiosError: true,
                response: { data: { message: 'Unauthorized' } },
            });

            const instance = new BeneficiaryCommand() as unknown as { list(): Promise<void> };
            await instance.list();

            expect(mockRuntime.error).toHaveBeenCalledWith('Unauthorized');
        });
    });

    describe('add', () => {
        it('adds a new beneficiary with correct payload', async () => {
            mockPost.mockResolvedValueOnce({
                data: { accountName: 'Jane Doe' },
            });

            const instance = new BeneficiaryCommand() as unknown as {
                add(opts: { name: string; account: string; bank: string; bankName?: string }): Promise<void>;
            };
            await instance.add({ name: 'Jane Doe', account: '0011223344', bank: '058', bankName: 'GTBank' });

            expect(mockPost).toHaveBeenCalledWith('/naira/beneficiaries', {
                accountName: 'Jane Doe',
                accountNumber: '0011223344',
                bankCode: '058',
                bankName: 'GTBank',
            });
            expect(mockRuntime.success).toHaveBeenCalledWith('Beneficiary Jane Doe added successfully.');
        });

        it('defaults bankName to Unknown Bank when not provided', async () => {
            mockPost.mockResolvedValueOnce({
                data: { accountName: 'Jane Doe' },
            });

            const instance = new BeneficiaryCommand() as unknown as {
                add(opts: { name: string; account: string; bank: string; bankName?: string }): Promise<void>;
            };
            await instance.add({ name: 'Jane Doe', account: '0011223344', bank: '058' });

            expect(mockPost).toHaveBeenCalledWith('/naira/beneficiaries', expect.objectContaining({
                bankName: 'Unknown Bank',
            }));
        });

        it('handles API error on add', async () => {
            mockPost.mockRejectedValueOnce({
                isAxiosError: true,
                response: { data: { message: 'Duplicate beneficiary' } },
            });

            const instance = new BeneficiaryCommand() as unknown as {
                add(opts: { name: string; account: string; bank: string }): Promise<void>;
            };
            await instance.add({ name: 'Jane Doe', account: '0011223344', bank: '058' });

            expect(mockRuntime.error).toHaveBeenCalledWith('Duplicate beneficiary');
        });
    });
});
