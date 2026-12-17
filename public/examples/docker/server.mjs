import http from 'node:http';

import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

// Local demo. A real audit service also needs authentication and durable storage.
await mkdir('data', { recursive: true });
const log = 'data/events.ndjson';
await appendFile(log, '');

const app = http.createServer(async (req, res) => {
  try {
    if (req.url === '/events' && req.method === 'POST') {
      const event = { id: randomUUID(), created: new Date().toISOString() };
      const record = JSON.stringify(event) + '\n';
      await appendFile(log, record);
      res.writeHead(201, { 'Content-Type': 'application/json' }).end(record);
    } else if (req.url === '/events' && req.method === 'GET') {
      const records = await readFile(log);
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson' }).end(records);
    } else {
      res.writeHead(404).end();
    }
  } catch (error) {
    console.error(error);
    res.writeHead(500).end('Storage error');
  }
});

app.listen(3000, '0.0.0.0', () => console.log('Listening on port 3000'));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => app.close());
}
