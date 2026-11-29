import 'dotenv/config';
import { createHash } from 'node:crypto';

const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;

const timestamp = Math.floor(Date.now() / 1000);
const signature = createHash('sha1').update(`timestamp=${timestamp}${secret}`).digest('hex');

const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const form = new FormData();
form.set('file', tinyPng);
form.set('api_key', key);
form.set('timestamp', String(timestamp));
form.set('signature', signature);

const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
  method: 'POST',
  body: form,
});

console.log('STATUS:', res.status);
console.log('SERVER:', res.headers.get('server'), '| x-request-id:', res.headers.get('x-request-id'));
console.log('BODY:', (await res.text()).slice(0, 600));