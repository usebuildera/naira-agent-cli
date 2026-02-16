import chalk from 'chalk';

export class Runtime {
    log(message: string) {
        console.log(message);
    }

    error(message: string) {
        console.error(chalk.red(`Error: ${message}`));
    }

    success(message: string) {
        console.log(chalk.green(message));
    }

    warn(message: string) {
        console.log(chalk.yellow(`Warning: ${message}`));
    }
}

export const defaultRuntime = new Runtime();
