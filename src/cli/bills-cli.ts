import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { Biller, Variation, SanitizedTransactionResponse } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

interface BillPayResponse extends SanitizedTransactionResponse {
    status: string;
    maskedEmail?: string;
    message?: string;
}

export class BillsCommand {
    static register(program: Command) {
        const instance = new BillsCommand();

        const bills = program
            .command('bills')
            .description('Pay for various bills including Airtime, Mobile Data, Cable TV, Electricity, and Betting. The command will guide you through selecting a biller and a service plan.');

        bills
            .command('categories')
            .description('List bill categories')
            .action(() => instance.listCategories());

        bills
            .command('billers')
            .description('List billers for a category')
            .requiredOption('-c, --category <type>', 'AIRTIME, DATA, TV, ELECTRICITY')
            .action((opts) => instance.listBillers(opts.category));

        bills
            .command('plans')
            .description('List plans for a biller')
            .requiredOption('-c, --category <type>', 'AIRTIME, DATA, TV, ELECTRICITY')
            .requiredOption('-b, --biller <id>', 'Biller ID')
            .action((opts) => instance.listPlans(opts.category, opts.biller));

        bills
            .command('pay')
            .description('Pay for a bill; include --session-token to skip OTP when a valid session exists')
            .requiredOption('-c, --category <type>', 'AIRTIME, DATA, TV, ELECTRICITY')
            .requiredOption('-b, --biller <id>', 'Biller ID')
            .option('-p, --plan <id>', 'Plan/Variation ID (if required)')
            .requiredOption('-t, --target <string>', 'Phone number, smartcard, or meter number')
            .requiredOption('-a, --amount <number>', 'Amount')
            .option('-s, --session-token <string>', 'Optional transaction session token')
            .action((opts) => instance.executePay(opts));
    }

    private listCategories() {
        ['AIRTIME', 'DATA', 'TV', 'ELECTRICITY'].forEach(c => defaultRuntime.log(c));
    }

    private async listBillers(category: string) {
        try {
            const { data } = await api.get<Biller[]>('/naira/bills/billers', { params: { category } });
            data.forEach((b: Biller) => defaultRuntime.log(`${b.id}: ${b.name}`));
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to fetch billers'));
        }
    }

    private async listPlans(category: string, billerId: string) {
        try {
            const { data } = await api.get<Variation[]>('/naira/bills/variations', { params: { category, billerId } });
            data.forEach((v: Variation) => {
                const id = v.id || v.variation_code;
                const amount = v.amount ?? v.variation_amount;
                const amountStr = (amount === '0' || amount === 0) ? 'Variable' : `N${amount}`;
                defaultRuntime.log(`${id}: ${v.name} (${amountStr})`);
            });
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to fetch plans'));
        }
    }

    private async executePay(opts: { category: string; biller: string; plan?: string; target: string; amount: string; sessionToken?: string }) {
        try {
            const amount = Number.parseFloat(opts.amount);
            if (!Number.isFinite(amount) || amount <= 0) {
                defaultRuntime.error('Amount must be a valid number greater than 0.');
                return;
            }

            const { data } = await api.post<BillPayResponse>(
                '/naira/bills/pay',
                {
                    category: opts.category,
                    billerId: opts.biller,
                    variationId: opts.plan,
                    target: opts.target,
                    amount,
                },
                {
                    headers: opts.sessionToken
                        ? { 'X-Transaction-Session': opts.sessionToken }
                        : undefined,
                },
            );

            if (data.status === 'pending_otp') {
                defaultRuntime.log(`Payment pending. Email confirmation OTP sent to ${data.maskedEmail}`);
                defaultRuntime.log(`Reference: ${data.reference}`);
                defaultRuntime.log(`Confirm with: naira confirm -r ${data.reference} -c <code>`);
            } else {
                defaultRuntime.success(`Payment successful!`);
                defaultRuntime.log(`Reference: ${data.reference}`);
                defaultRuntime.log(`Status:    ${data.status}`);
                defaultRuntime.log(`Amount:    NGN ${data.amount}`);
            }
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Payment failed'));
        }
    }
}

export function registerBillsCli(program: Command) {
    BillsCommand.register(program);
}
