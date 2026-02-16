import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { sanitizeErrorMessage } from '../utils/errors';

export class ResolveCommand {
    static register(program: Command) {
        const instance = new ResolveCommand();

        program
            .command('resolve')
            .description('Resolve a bank account number to an account name. This is useful for verifying recipient details before initiating a transfer.')
            .requiredOption('-b, --bank <bankCode>', 'The bank code of the recipient bank (e.g., 100004 for OPay)')
            .requiredOption('-a, --account <number>', 'The account number to resolve')
            .action((opts) => instance.execute(opts));
    }

    private async execute(opts: { bank: string; account: string }) {
        try {
            const { data } = await api.post('/naira/transfer/resolve', {
                bankCode: opts.bank,
                accountNumber: opts.account,
            });

            if (!data || !data.accountName) {
                defaultRuntime.error('Could not resolve account name. Please verify the bank code and account number.');
                return;
            }

            defaultRuntime.log('--- Account Details ---');
            defaultRuntime.log(`Account Name:   ${data.accountName}`);
            defaultRuntime.log(`Account Number: ${opts.account}`);
            defaultRuntime.log(`Bank Code:      ${opts.bank}`);
            defaultRuntime.log('-----------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Account resolution failed'));
        }
    }
}

export function registerResolveCli(program: Command) {
    ResolveCommand.register(program);
}
