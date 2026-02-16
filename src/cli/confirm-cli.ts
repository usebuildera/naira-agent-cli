import { Command } from 'commander';
import api from '../utils/api';
import { defaultRuntime } from '../runtime';
import { sanitizeErrorMessage } from '../utils/errors';

import { SanitizedTransactionResponse } from '../types';

interface ConfirmResponse {
    status?: string;
    reference?: string;
    sessionToken?: string;
    sessionExpiresIn?: number;
    sessionId?: string;
    sessionExpiresAt?: number;
    transaction?: SanitizedTransactionResponse;
    [key: string]: unknown;
}

export class ConfirmCommand {
    static async execute(opts: { reference: string; code: string }) {
        try {
            const reference = opts.reference;
            const code = opts.code;

            if (!reference) {
                defaultRuntime.error('Reference is required (--reference or -r)');
                return;
            }

            if (!code) {
                defaultRuntime.error('OTP code is required (--code or -c)');
                return;
            }

            // Determine endpoint based on reference prefix
            let endpoint: string;
            if (reference.startsWith('TX-')) {
                endpoint = '/naira/transfer/confirm';
            } else if (reference.startsWith('BILL-')) {
                endpoint = '/naira/bills/confirm';
            } else if (reference.startsWith('SES-')) {
                endpoint = '/naira/session/confirm';
            } else {
                defaultRuntime.error('Invalid reference format. Must start with TX-, BILL-, or SES-');
                return;
            }

            const response = await api.post<ConfirmResponse>(endpoint, { reference, code });

            if (response.data) {
                const { sessionToken, sessionExpiresIn, transaction } = response.data;

                if (sessionToken && sessionExpiresIn) {
                    defaultRuntime.log('Confirmation successful. Session token issued:');
                    if (response.data.sessionId) {
                        defaultRuntime.log(`Session ID: ${response.data.sessionId}`);
                    }
                    defaultRuntime.log(`Token: ${sessionToken}`);
                    defaultRuntime.log(`Expires in: ${Math.floor(sessionExpiresIn / 60)} minutes`);
                } else {
                    defaultRuntime.log('Transaction confirmed!');
                }

                if (transaction) {
                    defaultRuntime.log('--- Transaction Details ---');
                    defaultRuntime.log(`ID:        ${transaction.id}`);
                    defaultRuntime.log(`Status:    ${transaction.status}`);
                    defaultRuntime.log(`Reference: ${transaction.reference}`);
                    if (transaction.amount) {
                        defaultRuntime.log(`Amount:    ${transaction.currency || 'NGN'} ${transaction.amount}`);
                    }
                    if (transaction.description) {
                        defaultRuntime.log(`Reason:    ${transaction.description}`);
                    }
                    defaultRuntime.log('---------------------------');
                } else if (response.data) {
                    // Fallback for other non-transaction confirmations (like session) if transaction is not present
                    const { transaction: _, sessionToken: __, sessionId: ___, ...rest } = response.data;
                    if (Object.keys(rest).length > 0) {
                        defaultRuntime.log(JSON.stringify(rest, null, 2));
                    }
                }
            }
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Confirmation failed'));
        }
    }
}

export function registerConfirmCli(program: Command) {
    program
        .command('confirm')
        .description('Confirm a pending transfer, bill payment, or session request with an email OTP code')
        .requiredOption('-r, --reference <string>', 'Reference (e.g. TX-ABC123, BILL-XYZ789, SES-XYZ123)')
        .requiredOption('-c, --code <string>', 'Email confirmation OTP code')
        .action((opts: { reference: string; code: string }) => ConfirmCommand.execute(opts));
}
