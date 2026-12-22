import { createCipheriv, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadScripts } from './script-reader.js';

// Keep the access key in the ignored local scripts directory across updates.
const scripts = loadScripts();
const keyFile = 'script/.reader-key';
if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
const key = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex');
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key, iv);
const data = Buffer.concat([iv, cipher.update(JSON.stringify(scripts)), cipher.final(), cipher.getAuthTag()]);
writeFileSync('tools/voiceovers.bin', data);
