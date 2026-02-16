import api from './src/utils/api';
import config from './src/utils/config';

console.log('Config path:', config.path);
console.log('Access Token:', config.get('accessToken') ? 'Present' : 'Missing');

api.interceptors.request.use((req) => {
    console.log('Headers in interceptor:', req.headers);
    return req;
});

async function test() {
    try {
        const res = await api.get('/naira/profile');
        console.log('Success:', res.data);
    } catch (err: any) {
        console.log('Error status:', err.response?.status);
        console.log('Error data:', err.response?.data);
    }
}

test();
