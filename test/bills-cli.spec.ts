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

import { BillsCommand } from '../src/cli/bills-cli';

describe('BillsCommand', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('listCategories', () => {
        it('prints all four bill categories', () => {
            const instance = new BillsCommand() as unknown as { listCategories(): void };
            instance.listCategories();

            expect(mockRuntime.log).toHaveBeenCalledWith('AIRTIME');
            expect(mockRuntime.log).toHaveBeenCalledWith('DATA');
            expect(mockRuntime.log).toHaveBeenCalledWith('TV');
            expect(mockRuntime.log).toHaveBeenCalledWith('ELECTRICITY');
            expect(mockRuntime.log).toHaveBeenCalledTimes(4);
        });
    });

    describe('listBillers', () => {
        it('fetches and displays billers for a category', async () => {
            mockGet.mockResolvedValueOnce({
                data: [
                    { id: 'mtn', name: 'MTN Nigeria' },
                    { id: 'glo', name: 'Glo' },
                ],
            });

            const instance = new BillsCommand() as unknown as { listBillers(category: string): Promise<void> };
            await instance.listBillers('AIRTIME');

            expect(mockGet).toHaveBeenCalledWith('/naira/bills/billers', { params: { category: 'AIRTIME' } });
            expect(mockRuntime.log).toHaveBeenCalledWith('mtn: MTN Nigeria');
            expect(mockRuntime.log).toHaveBeenCalledWith('glo: Glo');
        });

        it('handles error when fetching billers', async () => {
            mockGet.mockRejectedValueOnce({
                isAxiosError: true,
                response: { data: { message: 'Category not found' } },
            });

            const instance = new BillsCommand() as unknown as { listBillers(category: string): Promise<void> };
            await instance.listBillers('INVALID');

            expect(mockRuntime.error).toHaveBeenCalledWith('Category not found');
        });
    });

    describe('listPlans', () => {
        it('fetches and displays plan variations', async () => {
            mockGet.mockResolvedValueOnce({
                data: [
                    { variation_code: 'mtn-100mb', name: '100MB', fixed_price: 'Yes', variation_amount: '100' },
                    { variation_code: 'mtn-var', name: 'Custom', fixed_price: 'No', variation_amount: '0' },
                ],
            });

            const instance = new BillsCommand() as unknown as { listPlans(category: string, billerId: string): Promise<void> };
            await instance.listPlans('DATA', 'mtn');

            expect(mockGet).toHaveBeenCalledWith('/naira/bills/variations', { params: { category: 'DATA', billerId: 'mtn' } });
            expect(mockRuntime.log).toHaveBeenCalledWith('mtn-100mb: 100MB (N100)');
            expect(mockRuntime.log).toHaveBeenCalledWith('mtn-var: Custom (Variable)');
        });

        it('handles error when fetching plans', async () => {
            mockGet.mockRejectedValueOnce({ message: 'Network error' });

            const instance = new BillsCommand() as unknown as { listPlans(category: string, billerId: string): Promise<void> };
            await instance.listPlans('DATA', 'mtn');

            expect(mockRuntime.error).toHaveBeenCalledWith('Failed to fetch plans');
        });
    });

    describe('executePay', () => {
        it('rejects invalid amount before calling API', async () => {
            const instance = new BillsCommand() as unknown as {
                executePay(opts: { category: string; biller: string; plan?: string; target: string; amount: string }): Promise<void>;
            };
            await instance.executePay({
                category: 'AIRTIME',
                biller: 'mtn',
                target: '08012345678',
                amount: 'abc',
            });

            expect(mockPost).not.toHaveBeenCalled();
            expect(mockRuntime.error).toHaveBeenCalledWith('Amount must be a valid number greater than 0.');
        });

        it('rejects zero amount', async () => {
            const instance = new BillsCommand() as unknown as {
                executePay(opts: { category: string; biller: string; target: string; amount: string }): Promise<void>;
            };
            await instance.executePay({
                category: 'AIRTIME',
                biller: 'mtn',
                target: '08012345678',
                amount: '0',
            });

            expect(mockPost).not.toHaveBeenCalled();
            expect(mockRuntime.error).toHaveBeenCalledWith('Amount must be a valid number greater than 0.');
        });

        it('posts correct payment payload for valid input', async () => {
            mockPost.mockResolvedValueOnce({
                data: { reference: 'bill-ref-1', status: 'SUCCESS' },
            });

            const instance = new BillsCommand() as unknown as {
                executePay(opts: { category: string; biller: string; plan?: string; target: string; amount: string }): Promise<void>;
            };
            await instance.executePay({
                category: 'AIRTIME',
                biller: 'mtn',
                plan: 'mtn-100',
                target: '08012345678',
                amount: '100',
            });

            expect(mockPost).toHaveBeenCalledWith(
                '/naira/bills/pay',
                {
                    category: 'AIRTIME',
                    billerId: 'mtn',
                    variationId: 'mtn-100',
                    target: '08012345678',
                    amount: 100,
                },
                { headers: undefined },
            );
            expect(mockRuntime.success).toHaveBeenCalledWith('Payment successful!');
            expect(mockRuntime.log).toHaveBeenCalledWith('Reference: bill-ref-1');
        });

        it('handles payment API error', async () => {
            mockPost.mockRejectedValueOnce({
                isAxiosError: true,
                response: { data: { message: 'Insufficient funds' } },
            });

            const instance = new BillsCommand() as unknown as {
                executePay(opts: { category: string; biller: string; target: string; amount: string }): Promise<void>;
            };
            await instance.executePay({
                category: 'AIRTIME',
                biller: 'mtn',
                target: '08012345678',
                amount: '500',
            });

            expect(mockRuntime.error).toHaveBeenCalledWith('Insufficient funds');
        });
    });
});
