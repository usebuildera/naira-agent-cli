import { Command } from 'commander';
import { defaultRuntime } from '../runtime';
import api from '../utils/api';
import { ProfileResponse } from '../types';
import { sanitizeErrorMessage } from '../utils/errors';

export class ProfileCommand {
    static register(program: Command) {
        const instance = new ProfileCommand();

        program
            .command('profile')
            .description('Display your user profile information, including name, email, and current KYC (Know Your Customer) verification status.')
            .action(() => instance.execute());
    }

    private async execute() {
        try {
            const { data } = await api.get<ProfileResponse>('/naira/profile');
            const { profile, balance } = data;

            defaultRuntime.log('--- User Profile ---');
            defaultRuntime.log(`Name:   ${profile.firstname} ${profile.lastname}`);
            defaultRuntime.log(`Email:  ${profile.email}`);
            defaultRuntime.log(`Phone:  ${profile.phone || 'N/A'}`);
            defaultRuntime.log(`Status: ${profile.status}`);
            defaultRuntime.log(`KYC:    Tier ${profile.kycTier} (${profile.kycVerificationStatus})`);
            defaultRuntime.log(`Balance: NGN ${balance.toLocaleString()}`);
            defaultRuntime.log('--------------------');
        } catch (err: unknown) {
            defaultRuntime.error(sanitizeErrorMessage(err, 'Failed to fetch profile'));
        }
    }
}

export function registerProfileCli(program: Command) {
    ProfileCommand.register(program);
}
