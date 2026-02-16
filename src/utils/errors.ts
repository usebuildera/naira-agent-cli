import axios from 'axios';

const MAX_ERROR_LENGTH = 200;

/**
 * Extract a safe, user-facing error message from an unknown error.
 * Strips stack traces and truncates excessively long messages.
 */
export function sanitizeErrorMessage(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
        const serverMessage = err.response?.data?.message;
        if (typeof serverMessage === 'string' && serverMessage.length > 0) {
            return serverMessage.slice(0, MAX_ERROR_LENGTH);
        }
        return fallback;
    }

    if (err instanceof Error) {
        // Never expose raw stack traces
        return err.message.slice(0, MAX_ERROR_LENGTH);
    }

    return fallback;
}
