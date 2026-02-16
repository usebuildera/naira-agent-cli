import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { Bank } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class BanksCommand {
    static register(program: Command) {
        const instance = new BanksCommand();

        program
            .command('banks')
            .description('Fetch and list all supported banks and their respective bank codes for transfers. Use these codes when initiating a transfer or resolving an account.')
            .action(() => instance.execute());
    }

    private async execute() {
        try {
            const { data } = await api.get('/naira/banks');
            if (!data || data.length === 0) {
                defaultRuntime.log('No banks found.');
                return;
            }

            defaultRuntime.log('--- Supported Banks ---');
            data.forEach((bank: Bank) => {
                defaultRuntime.log(`${bank.name.padEnd(40)} | ${bank.code}`);
            });
            defaultRuntime.log('-----------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Could not fetch banks'));
        }
    }
}

export function registerBanksCli(program: Command) {
    BanksCommand.register(program);
}
