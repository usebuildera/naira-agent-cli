import axios, { InternalAxiosRequestConfig } from 'axios';
import config from './config';

const api = axios.create({
    baseURL: config.get('serverUrl') as string,
    timeout: 30_000, // 30-second timeout to prevent indefinite hangs
});

/** Track requests that have already been retried to avoid infinite loops */
const retriedRequests = new WeakSet<object>();

api.interceptors.request.use((req) => {
    const token = config.get('accessToken');
    if (token) {
        req.headers.Authorization = `Bearer ${token}`;
    }

    return req;
});

api.interceptors.response.use(
    (response) => {
        if (response.data && typeof response.data === 'object' && 'data' in response.data) {
            return { ...response, data: response.data.data };
        }
        return response;
    },
    async (error) => {
        const originalRequest: InternalAxiosRequestConfig | undefined = error.config;

        // Some axios/network errors may not include request config.
        if (!originalRequest) {
            return Promise.reject(error);
        }

        if (error.response?.status === 401 && !retriedRequests.has(originalRequest)) {
            retriedRequests.add(originalRequest);

            const refreshToken = config.get('refreshToken');
            if (refreshToken) {
                try {
                    const { data } = await axios.post(`${config.get('serverUrl')}/auth/refresh`, {
                        refresh_token: refreshToken,
                    });

                    const payload = data?.data ?? data;
                    const nextAccessToken = payload?.access_token;
                    const nextRefreshToken = payload?.refresh_token;

                    if (typeof nextAccessToken === 'string' && nextAccessToken.length > 0) {
                        config.set('accessToken', nextAccessToken);
                    } else {
                        config.delete('accessToken');
                    }

                    if (typeof nextRefreshToken === 'string' && nextRefreshToken.length > 0) {
                        config.set('refreshToken', nextRefreshToken);
                    } else {
                        config.delete('refreshToken');
                    }

                    if (!nextAccessToken) {
                        return Promise.reject(new Error('Token refresh did not return an access token'));
                    }

                    originalRequest.headers = originalRequest.headers || {};
                    originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
                    return api(originalRequest);
                } catch (refreshError: unknown) {
                    // Refresh token failed, clear session
                    config.delete('accessToken');
                    config.delete('refreshToken');
                    config.delete('user');
                    return Promise.reject(refreshError);
                }
            }
        }

        return Promise.reject(error);
    }
);

export default api;
