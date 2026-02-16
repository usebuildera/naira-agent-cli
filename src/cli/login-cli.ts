import axios from 'axios';
import * as crypto from 'crypto';
import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import config from '../utils/config';
import { sanitizeErrorMessage } from '../utils/errors';

const MAX_POLL_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const MAX_POLL_ATTEMPTS = 60;

export class LoginCommand {
    static register(program: Command) {
        const instance = new LoginCommand();

        program
            .command('login')
            .description('Authenticate your CLI session with the Jovita Payment Server using the Device Flow. This will provide a link and a user code for you to approve in your browser.')
            .action(() => instance.execute());
    }

    private async execute() {
        try {
            const agentName =
                process.env.NAIRA_AGENT_NAME?.trim() ||
                process.env.AGENT_NAME?.trim() ||
                'Naira CLI';

            let deviceId = config.get('deviceId') as string;
            if (!deviceId) {
                deviceId = crypto.randomUUID();
                config.set('deviceId', deviceId);
            }

            const { data } = await api.post('/auth/device/authorize', {
                client_id: deviceId,
                client_name: agentName,
            });

            defaultRuntime.log(`Visit: ${data.verification_uri_complete || data.verification_uri}`);
            if (!data.verification_uri_complete) {
                defaultRuntime.log(`Enter Code: ${data.user_code}`);
            }
            defaultRuntime.log(`Waiting for approval...`);

            const pollInterval = data.interval * 1000 || 5000;
            const device_code = data.device_code;
            const client_id = deviceId;
            const client_name = agentName;
            const startTime = Date.now();
            let attempts = 0;

            const poll = setInterval(async () => {
                attempts++;

                // Enforce polling limits
                if (attempts > MAX_POLL_ATTEMPTS || (Date.now() - startTime) > MAX_POLL_DURATION_MS) {
                    clearInterval(poll);
                    defaultRuntime.error('Login timed out. Please try again.');
                    process.exit(1);
                }

                try {
                    const tokenRes = await api.post('/auth/device/token', {
                        device_code,
                        client_id,
                        client_name,
                        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
                    });

                    if (tokenRes.data.access_token) {
                        clearInterval(poll);
                        config.set('accessToken', tokenRes.data.access_token);
                        config.set('refreshToken', tokenRes.data.refresh_token);
                        defaultRuntime.success('Successfully authenticated!');
                        process.exit(0);
                    }
                } catch (err: unknown) {
                    if (axios.isAxiosError(err)) {
                        const errorRes = err.response?.data;
                        const errorMessage = errorRes?.message || errorRes?.error;

                        if (errorMessage === 'authorization_pending') {
                            return;
                        }

                        clearInterval(poll);
                        defaultRuntime.error(errorMessage || 'Login failed');
                        process.exit(1);
                    }
                }
            }, pollInterval);

        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to initiate login'));
        }
    }
}

export function registerLoginCli(program: Command) {
    LoginCommand.register(program);
}
