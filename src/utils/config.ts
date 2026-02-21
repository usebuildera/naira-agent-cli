import fs from 'fs';
import os from 'os';
import path from 'path';
import Conf from 'conf';

const schema = {
    serverUrl: {
        type: 'string',
        default: 'https://api-naira.usebuildera.com/api',
    },
    accessToken: {
        type: 'string',
    },
    refreshToken: {
        type: 'string',
    },
    deviceId: {
        type: 'string',
    },
    user: {
        type: 'object',
        properties: {
            email: { type: 'string' },
            firstname: { type: 'string' },
            lastname: { type: 'string' },
        }
    }
} as const;

const config = new Conf({
    schema,
    projectName: 'naira-agent',
    cwd: path.join(os.homedir(), '.naira-agent'),
    configName: 'config'
});

// Restrict config file to owner-only read/write (0600)
// Prevents other users/processes from reading stored tokens
try {
    fs.chmodSync(config.path, 0o600);
} catch {
    // Ignore if file doesn't exist yet — will be created on first write
}

export default config;
