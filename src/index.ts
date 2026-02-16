#!/usr/bin/env node
import { Command } from 'commander';
import { registerLoginCli } from './cli/login-cli';
import { registerBalanceCli } from './cli/balance-cli';
import { registerTransferCli } from './cli/transfer-cli';
import { registerBillsCli } from './cli/bills-cli';
import { registerConfirmCli } from './cli/confirm-cli';
import { registerHistoryCli } from './cli/history-cli';
import { registerBeneficiaryCli } from './cli/beneficiary-cli';
import { registerBanksCli } from './cli/banks-cli';
import { registerAccountsCli } from './cli/accounts-cli';
import { registerProfileCli } from './cli/profile-cli';
import { registerSettingsCli } from './cli/settings-cli';
import { registerLogoutCli } from './cli/logout-cli';
import { registerResolveCli } from './cli/resolve-cli';
import { registerSessionCli } from './cli/session-cli';

const { version } = require('../package.json') as { version: string };

const program = new Command();

program
    .name('naira-agent')
    .description('CLI for Naira Payments: transfers, bill payments, KYC, account operations, and OTP-gated transaction sessions for AI or long-running tasks.')
    .version(version);

registerLoginCli(program);
registerBalanceCli(program);
registerTransferCli(program);
registerBillsCli(program);
registerConfirmCli(program);
registerHistoryCli(program);
registerBeneficiaryCli(program);
registerBanksCli(program);
registerAccountsCli(program);
registerProfileCli(program);
registerSettingsCli(program);
registerLogoutCli(program);
registerResolveCli(program);
registerSessionCli(program);

program.parse(process.argv);

if (!process.argv.slice(2).length) {
    program.outputHelp();
}
