import assert from 'node:assert/strict';

// Two handlers in one process update the same in-memory request count.
let count = 0;
async function increment() {
  const seen = count;
  await Promise.resolve(); // Yield before the write so the next handler can read.
  count = seen + 1;
}

await Promise.all([increment(), increment()]);
assert.equal(count, 1);
console.log('Lost update. Expected 2, got', count);

// FIFO handoff of one exclusive turn. This mutex only coordinates this process.
let tail = Promise.resolve();
async function exclusive(work) {
  const previous = tail;
  let release;
  tail = new Promise(resolve => { release = resolve; });
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}

count = 0;
await Promise.all([exclusive(increment), exclusive(increment)]);
assert.equal(count, 2);
console.log('With the mutex, got', count);
