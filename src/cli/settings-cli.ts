import { Command } from 'commander';
import api from '../utils/api';
import { defaultRuntime } from '../runtime';
import { sanitizeErrorMessage } from '../utils/errors';

interface OtpStatusResponse {
    enabled: boolean;
}

export class SettingsCommand {
    static register(program: Command) {
        const settings = program
            .command('settings')
            .description('Manage account settings');

        const otp = settings
            .command('otp')
            .description('Email confirmation OTP settings for transactions');

        otp
            .command('enable')
            .description('Enable email confirmation OTP for transactions')
            .action(() => SettingsCommand.enableOtp());

        otp
            .command('disable')
            .description('Disable email confirmation OTP for transactions')
            .action(() => SettingsCommand.disableOtp());

        otp
            .command('status')
            .description('Check email confirmation OTP status')
            .action(() => SettingsCommand.otpStatus());
    }

    private static async enableOtp() {
        try {
            const { data } = await api.post<OtpStatusResponse>('/naira/settings/otp/enable');
            defaultRuntime.success('Email confirmation OTP enabled for transactions.');
            defaultRuntime.log(`Status: ${data.enabled ? 'enabled' : 'disabled'}`);
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to enable OTP'));
        }
    }

    private static async disableOtp() {
        try {
            const { data } = await api.post<OtpStatusResponse>('/naira/settings/otp/disable');
            defaultRuntime.log('Email confirmation OTP disabled. Transactions will execute immediately.');
            defaultRuntime.log(`Status: ${data.enabled ? 'enabled' : 'disabled'}`);
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to disable OTP'));
        }
    }

    private static async otpStatus() {
        try {
            const { data } = await api.get<OtpStatusResponse>('/naira/settings/otp/status');
            defaultRuntime.log(`Email confirmation OTP: ${data.enabled ? 'enabled' : 'disabled'}`);
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to get OTP status'));
        }
    }
}

export function registerSettingsCli(program: Command) {
    SettingsCommand.register(program);
}
