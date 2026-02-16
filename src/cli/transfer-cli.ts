import { Command } from 'commander';
import api from '../utils/api';
import { defaultRuntime } from '../runtime';
import { sanitizeErrorMessage } from '../utils/errors';

import { SanitizedTransactionResponse } from '../types';

interface TransferResponse extends SanitizedTransactionResponse {
    status: string;
    maskedEmail?: string;
    message?: string;
}

export class TransferCommand {
    static async execute(opts: {
        bankCode: string;
        accountNumber: string;
        amount: string;
        reason?: string;
        sessionToken?: string;
    }) {
        try {
            const amount = Number.parseFloat(opts.amount);
            if (!Number.isFinite(amount) || amount <= 0) {
                defaultRuntime.error('Amount must be a valid number greater than 0.');
                return;
            }

            const response = await api.post<TransferResponse>(
                '/naira/transfer',
                {
                    bankCode: opts.bankCode,
                    accountNumber: opts.accountNumber,
                    amount,
                    reason: opts.reason || 'Transfer',
                },
                {
                    headers: opts.sessionToken
                        ? { 'X-Transaction-Session': opts.sessionToken }
                        : undefined,
                },
            );

            const data = response.data;

            if (data.status === 'pending_otp') {
                defaultRuntime.log(`Transaction pending. Email confirmation OTP sent to ${data.maskedEmail}`);
                defaultRuntime.log(`Reference: ${data.reference}`);
                defaultRuntime.log(`Confirm with: naira confirm -r ${data.reference} -c <code>`);
            } else {
                defaultRuntime.success('Transfer initiated successfully!');
                defaultRuntime.log(`Reference: ${data.reference}`);
                defaultRuntime.log(`Status:    ${data.status}`);
                defaultRuntime.log(`Amount:    NGN ${data.amount}`);
            }
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Transfer failed'));
        }
    }
}

export function registerTransferCli(program: Command) {
    program
        .command('transfer')
        .description('Initiate a bank transfer; include --session-token to skip OTP when a valid session exists')
        .requiredOption('-b, --bank-code <string>', 'Destination bank code')
        .requiredOption('-a, --account-number <string>', 'Destination account number')
        .requiredOption('-m, --amount <number>', 'Amount in Naira')
        .option('-r, --reason <string>', 'Transfer reason/narration')
        .option('-s, --session-token <string>', 'Optional transaction session token')
        .action((opts: { bankCode: string; accountNumber: string; amount: string; reason?: string; sessionToken?: string }) =>
            TransferCommand.execute(opts),
        );
}
