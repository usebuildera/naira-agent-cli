
import config from './src/utils/config';

console.log('Current serverUrl:', config.get('serverUrl'));
console.log('accessToken:', config.get('accessToken') ? 'SET' : 'NOT SET');
console.log('refreshToken:', config.get('refreshToken') ? 'SET' : 'NOT SET');
console.log('deviceId:', config.get('deviceId') || 'NOT SET');
