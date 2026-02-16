import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { Transaction } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class HistoryCommand {
    static register(program: Command) {
        const instance = new HistoryCommand();

        program
            .command('history')
            .description('View your recent transaction history, including transfers, bill payments, and deposits. Shows status, amount, and reference for each transaction.')
            .option('-l, --limit <number>', 'Maximum number of transactions to display (default: 10)', '10')
            .option('-o, --offset <number>', 'Offset for pagination', '0')
            .action((opts) => instance.execute(opts));
    }

    private async execute(opts: { limit: string; offset: string }) {
        try {
            const limit = Number.parseInt(opts.limit, 10);
            const offset = Number.parseInt(opts.offset, 10);
            if (!Number.isInteger(limit) || limit < 1) {
                defaultRuntime.error('Limit must be an integer greater than 0.');
                return;
            }
            if (!Number.isInteger(offset) || offset < 0) {
                defaultRuntime.error('Offset must be an integer greater than or equal to 0.');
                return;
            }

            const { data } = await api.get('/naira/history', {
                params: {
                    limit,
                    offset,
                }
            });

            if (!data || data.length === 0) {
                defaultRuntime.log('No transactions found.');
                return;
            }

            defaultRuntime.log('--- Transaction History ---');
            data.forEach((tx: Transaction) => {
                const date = new Date(tx.createdAt).toLocaleString();
                const amount = tx.amount.toLocaleString('en-NG', { style: 'currency', currency: tx.currency || 'NGN' });
                const type = tx.type.padEnd(12);
                const status = tx.status.padEnd(8);
                defaultRuntime.log(`[${date}] ${type} | ${status} | ${amount} | Ref: ${tx.reference}`);
                if (tx.description) {
                    defaultRuntime.log(`  Description: ${tx.description}`);
                }
            });
            defaultRuntime.log('---------------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Could not fetch history'));
        }
    }
}

export function registerHistoryCli(program: Command) {
    HistoryCommand.register(program);
}
