import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { Beneficiary } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class BeneficiaryCommand {
    static register(program: Command) {
        const instance = new BeneficiaryCommand();

        const beneficiary = program
            .command('beneficiary')
            .description('Manage your saved beneficiaries for quick transfers. You can list saved beneficiaries or add new ones to your account.');

        beneficiary
            .command('list')
            .description('Fetch and display all your saved beneficiaries, showing their names, bank codes, and account numbers.')
            .action(() => instance.list());

        beneficiary
            .command('add')
            .description('Save a new beneficiary to your account for future transfers. Requires a bank code, account number, and the beneficiary name.')
            .requiredOption('-n, --name <string>', 'The name to save for this beneficiary')
            .requiredOption('-a, --account <number>', 'The account number of the beneficiary')
            .requiredOption('-b, --bank <bankCode>', 'The bank code of the beneficiary bank')
            .option('--bank-name <string>', 'Bank name')
            .action((opts) => instance.add(opts));
    }

    private async list() {
        try {
            const { data } = await api.get('/naira/beneficiaries');
            if (!data || data.length === 0) {
                defaultRuntime.log('No beneficiaries saved.');
                return;
            }

            defaultRuntime.log('--- Beneficiaries ---');
            data.forEach((b: Beneficiary) => {
                defaultRuntime.log(`${b.accountName.padEnd(20)} | ${b.bankName.padEnd(15)} | ${b.accountNumber}`);
            });
            defaultRuntime.log('---------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Could not fetch beneficiaries'));
        }
    }

    private async add(opts: { name: string; account: string; bank: string; bankName?: string }) {
        try {
            const { data } = await api.post('/naira/beneficiaries', {
                accountName: opts.name,
                accountNumber: opts.account,
                bankCode: opts.bank,
                bankName: opts.bankName || 'Unknown Bank',
            });
            defaultRuntime.success(`Beneficiary ${data.accountName} added successfully.`);
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Could not add beneficiary'));
        }
    }
}

export function registerBeneficiaryCli(program: Command) {
    BeneficiaryCommand.register(program);
}
