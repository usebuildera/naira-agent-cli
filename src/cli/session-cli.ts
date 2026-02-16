import { Command } from 'commander';
import api from '../utils/api';
import { defaultRuntime } from '../runtime';
import { sanitizeErrorMessage } from '../utils/errors';

interface SessionInfo {
    sessionId: string;
    token: string;
    label?: string;
    createdAt: number;
    expiresAt: number;
    durationMinutes?: number;
}

export class SessionCommand {
    static async request(opts: { label?: string; duration?: string }) {
        try {
            const durationMinutes = opts.duration ? Number.parseInt(opts.duration, 10) : undefined;
            const response = await api.post('/naira/session/request', { label: opts.label, durationMinutes });
            const data = response.data as {
                reference?: string;
                maskedEmail?: string;
                message?: string;
                sessionId?: string;
                sessionToken?: string;
                sessionExpiresIn?: number;
                sessionExpiresAt?: number;
                label?: string;
            };
            defaultRuntime.log(data.message || 'Session request submitted.');
            if (data.sessionToken && data.sessionExpiresIn) {
                defaultRuntime.log(`Session issued immediately: ${data.sessionId}`);
                defaultRuntime.log(`Token: ${data.sessionToken}`);
                if (data.sessionExpiresIn) {
                    defaultRuntime.log(`Expires in: ${Math.floor(data.sessionExpiresIn / 60)} minutes`);
                }
                return;
            }
            if (data.reference && data.reference.startsWith('SES-')) {
                defaultRuntime.log(`Reference: ${data.reference}`);
                defaultRuntime.log(`Confirm with: naira-agent confirm -r ${data.reference} -c <code>`);
            }
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to request session'));
        }
    }

    static async getStatus() {
        try {
            const response = await api.get('/naira/session/status');
            const data = response.data as { active: boolean; count?: number };
            if (!data.active) {
                defaultRuntime.log('No active transaction sessions.');
                return;
            }
            defaultRuntime.log(`Active transaction sessions: ${data.count ?? 1}`);
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to get session status'));
        }
    }

    static async revoke(opts?: { sessionId?: string }) {
        try {
            await api.post('/naira/session/revoke', { sessionId: opts?.sessionId });
            defaultRuntime.log(opts?.sessionId ? `Session ${opts.sessionId} revoked.` : 'All transaction sessions revoked.');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to revoke session'));
        }
    }

    static async listSessions() {
        try {
            const response = await api.get('/naira/session');
            const sessions = response.data as SessionInfo[];
            if (!Array.isArray(sessions) || sessions.length === 0) {
                defaultRuntime.log('No active transaction sessions.');
                return;
            }
            defaultRuntime.log('Active transaction sessions:');
            sessions.forEach((s) => {
                defaultRuntime.log(`- [${s.sessionId}] ${s.label || 'unlabeled'} | ${s.durationMinutes ?? '?'} mins | expires ${new Date(s.expiresAt).toLocaleString()}`);
                defaultRuntime.log(`  token: ${s.token}`);
            });
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to list sessions'));
        }
    }

}

export function registerSessionCli(program: Command) {
    const session = program
        .command('session')
        .description('Manage transaction sessions (request, list, status, revoke)');

    session
        .command('request')
        .description('Request a transaction session for task execution (OTP confirmation required when OTP is enabled)')
        .option('-l, --label <string>', 'Optional label (e.g. bulk payouts, nightly bot)')
        .option('-d, --duration <minutes>', 'Session duration in minutes (5-120, default 30)')
        .action((opts) => SessionCommand.request(opts));

    session
        .command('status')
        .description('Check whether any transaction sessions are currently active')
        .action(() => SessionCommand.getStatus());

    session
        .command('list')
        .description('List active transaction sessions with labels, expiry, and token values')
        .action(() => SessionCommand.listSessions());

    session
        .command('revoke')
        .description('Revoke transaction sessions (all by default, or one via --session-id)')
        .option('-i, --session-id <string>', 'Revoke a specific session by ID')
        .action((opts) => SessionCommand.revoke(opts));
}
