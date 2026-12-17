// Run with Node 24. All HTTP traffic stays on the loopback interface.
import http from 'node:http';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';

const api = http.createServer(async (req, res) => {
  if (req.url === '/health') return res.end('OK');
  if (req.url === '/profile') {
    await wait(300);
    return res.end('Team 42');
  }
  if (req.url === '/usage') {
    await wait(200);
    return res.end('87 GB');
  }
  res.writeHead(404).end();
});

api.listen(0, '127.0.0.1');
await once(api, 'listening');
const origin = 'http://127.0.0.1:' + api.address().port;
let start;
async function get(path) {
  const response = await fetch(origin + path);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const value = await response.text();
  console.log(Math.round(performance.now() - start), 'ms', path, value);
  return value;
}

const profile = () => get('/profile');
const usage = () => get('/usage');
async function sequential() {
  const p = await profile();
  const u = await usage();
  return [p, u];
}
async function concurrent() {
  const p = profile();
  const u = usage();
  return Promise.all([p, u]);
}

try {
  // Warm up fetch before comparing. Timers simulate service latency.
  await (await fetch(origin + '/health')).text();
  for (const run of [sequential, concurrent]) {
    console.log('\n' + run.name);
    start = performance.now();
    const dashboard = run();
    const probe = wait(50).then(() => get('/health'));
    const [results, health] = await Promise.all([dashboard, probe]);
    assert.deepEqual(results, ['Team 42', '87 GB']);
    assert.equal(health, 'OK');
    console.log('Dashboard order', results);
  }
} finally {
  api.close();
}
