import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { VirtualAccount } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class AccountsCommand {
    static register(program: Command) {
        const instance = new AccountsCommand();

        const accounts = program
            .command('accounts')
            .description('Manage your virtual bank accounts. You can list existing accounts or create a new dedicated virtual account for receiving funds.');

        accounts
            .command('list')
            .description('Retrieve a list of all your active virtual bank accounts, showing the bank name, account number, and account holder name.')
            .action(() => instance.list());
    }

    private async list() {
        try {
            const { data } = await api.get('/naira/accounts');
            if (!data || data.length === 0) {
                defaultRuntime.log('No virtual accounts found. They are usually created automatically after successful KYC.');
                return;
            }

            defaultRuntime.log('--- Virtual Accounts ---');
            data.forEach((acc: VirtualAccount) => {
                defaultRuntime.log(`${acc.bankName.padEnd(20)} | ${acc.accountNumber} | ${acc.accountName}`);
            });
            defaultRuntime.log('------------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to fetch accounts'));
        }
    }
}

export function registerAccountsCli(program: Command) {
    AccountsCommand.register(program);
}
