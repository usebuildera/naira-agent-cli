import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { BalanceResponse, UserAccount } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class BalanceCommand {
    static register(program: Command) {
        const instance = new BalanceCommand();

        program
            .command('balance')
            .description('Retrieve the current available balance for your Jovita Naira account. The balance is returned in Naira (NGN).')
            .action(() => instance.execute());
    }

    private async execute() {
        try {
            const { data: balanceData } = await api.get<BalanceResponse>('/naira/balance');
            defaultRuntime.log(`Balance: ${balanceData.currency} ${balanceData.balance}`);

            try {
                const { data: accountData } = await api.get<UserAccount[]>('/naira/accounts');
                if (accountData && accountData.length > 0) {
                    defaultRuntime.log('\n--- Linked Accounts ---');
                    accountData.forEach((acc: UserAccount) => {
                        defaultRuntime.log(`${acc.bankName}: ${acc.accountNumber} (${acc.accountName})`);
                    });
                }
            } catch (accountErr: unknown) {
                defaultRuntime.warn('Could not fetch linked accounts.');
            }
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to fetch balance'));
        }
    }
}

export function registerBalanceCli(program: Command) {
    BalanceCommand.register(program);
}
