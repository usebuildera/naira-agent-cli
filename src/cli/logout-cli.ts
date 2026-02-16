import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import config from '../utils/config';
import { sanitizeErrorMessage } from '../utils/errors';

export class LogoutCommand {
    static register(program: Command) {
        const instance = new LogoutCommand();

        program
            .command('logout')
            .description('Terminate your current Jovita CLI session and securely remove your authentication token from the local machine.')
            .action(() => instance.execute());
    }

    private async execute() {
        try {
            const refreshToken = config.get('refreshToken');

            // Attempt to notify server for blacklisting
            await api.post('/auth/logout', {
                refresh_token: refreshToken
            }).catch(() => {
                defaultRuntime.warn('Could not notify server. Token may still be valid server-side.');
            });

            // Always clear local session (including deviceId for rotation)
            config.delete('accessToken');
            config.delete('refreshToken');
            config.delete('user');
            config.delete('deviceId');

            defaultRuntime.success('Logged out successfully from this device.');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'An unexpected error occurred during logout.'));
        }
    }
}

export function registerLogoutCli(program: Command) {
    LogoutCommand.register(program);
}
