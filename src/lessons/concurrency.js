import { beat, lesson } from './short-lesson.js';

const shot = (name, seconds, caption, voice) =>
  beat('conc-' + name, seconds, caption, voice, 'conc-' + name);

const phases = [
  shot('incident', 8, [
    [0, .24, 'A dashboard request comes in for Team 42.'],
    [.28, .49, 'The load balancer sends a health check 50 ms later.'],
    [.73, .97, 'The health check took 251 ms to return OK.'],
  ], 'The dashboard request arrives first. A health check follows 50 milliseconds later. Why does a simple “OK” take 251 milliseconds?'),
  shot('process', 8, [
    [0, .13, 'We trace both requests to the same server process.'],
    [.36, .53, 'The process has its own view of memory.'],
    [.66, .95, 'The operating system also tracks its open connections.'],
  ], 'Both requests reach the same running program, called a process. The operating system tracks its memory, files and network connections.'),
  shot('threads', 9, [
    [0, .2, 'A thread runs instructions and keeps a stack of function calls.'],
    [.34, .47, 'A second thread gets its own stack.'],
    [.61, .95, 'Both threads can access the same heap.'],
  ], 'Inside a process, a thread runs instructions. Each thread has its own stack of function calls. They can share data in memory called the heap.'),
  shot('core', 8, [
    [0, .14, 'Two threads are ready. This core can run one at a time.'],
    [.43, .63, 'The operating system schedules thread A.'],
    [.73, .94, 'Thread B stays ready until it gets a turn.'],
  ], 'Both threads are ready. This CPU core runs one at a time. The operating system’s scheduler picks A first.'),
  shot('blocking', 9, [
    [0, .24, 'Our server has one request thread. It asks for the profile.'],
    [.35, .48, 'A blocking read puts that thread to sleep.'],
    [.59, .96, 'The health check waits even though the core is free.'],
  ], 'Our only request thread waits for profile data. That’s a blocking read. The CPU is free, but nobody can answer the health check.'),
  shot('switch', 9, [
    [0, .29, 'The scheduler saves A’s registers and next instruction.'],
    [.42, .61, 'It restores the saved state of a ready thread.'],
    [.7, .96, 'Switching the running thread is a context switch.'],
  ], 'What if B were ready? The scheduler could save A’s place and restore B’s, just like switching bookmarks. That’s a context switch.'),
  shot('interleave', 8, [
    [0, .2, 'The core starts A.'],
    [.3, .49, 'B gets a turn before A finishes.'],
    [.68, .97, 'Both tasks make progress over the same period. That’s concurrency.'],
  ], 'A starts, then B gets a turn before A finishes. Both tasks make progress on one core. That’s concurrency.'),
  shot('parallel', 8, [
    [0, .08, 'Now each thread gets its own core.'],
    [.39, .63, 'Both execute at the same instant.'],
    [.69, .96, 'That simultaneous execution is parallelism.'],
  ], 'Give each thread a separate core. Now they can run at exactly the same time. That’s parallelism.'),
  shot('sync', 8, [
    [0, .29, 'A synchronous file read waits for the data before returning.'],
    [.42, .64, 'The asynchronous version returns a promise.'],
    [.72, .97, 'The caller can do other work while the read finishes.'],
  ], 'A synchronous read waits for the file. An asynchronous read can return a promise now and deliver the data later.'),
  shot('loop', 10, [
    [0, .24, 'In Node.js, the dashboard starts a network request.'],
    [.34, .52, 'The await pauses this handler until the promise settles.'],
    [.63, .96, 'The event loop can run the health check meanwhile.'],
  ], 'In Node.js, the dashboard asks for the profile. While await pauses that handler, the event loop lets the same JavaScript thread answer the health check.'),
  shot('resume', 9, [
    [0, .26, 'The operating system signals that data is available.'],
    [.37, .53, 'Node reads the response and the promise resolves.'],
    [.68, .97, 'The handler resumes in a microtask after the current stack clears.'],
  ], 'The OS alerts Node. Node reads the reply and resolves the promise. Once the current code finishes, a microtask resumes our function.'),
  shot('pool', 10, [
    [0, .32, 'Node uses the operating system to monitor network sockets.'],
    [.43, .6, 'Many file operations run on a pool of native threads.'],
    [.7, .97, 'When all workers are busy, new jobs wait in a queue.'],
  ], 'The OS watches network connections for Node. Many file operations use a team of worker threads instead. When all the workers are busy, new jobs queue up.'),
  shot('cpu', 9, [
    [0, .23, 'The handler starts a long calculation.'],
    [.32, .45, 'The calculation occupies the JavaScript thread even inside async.'],
    [.62, .95, 'A worker pool can run that calculation off the main thread.'],
  ], 'What about a long calculation? Even in an async function, it occupies the JavaScript thread. Move heavy work to a limited pool of worker threads.'),
  beat('conc-route', 8, [
    [0, .22, 'The dashboard displays a team profile and its usage.'],
    [.45, .9, 'Both requests already have the team ID they need.'],
  ], 'Let’s speed up the dashboard too. The profile and usage requests both need Team 42’s ID. We already have it.'),
  shot('serial', 8, [
    [0, .24, 'The first call requests the profile.'],
    [.43, .63, 'The usage request starts after the first await finishes.'],
    [.71, .96, 'The handler returns both results.'],
  ], 'In our local demo, we ask for the profile first. We wait 300 milliseconds before we even request usage.'),
  shot('sum', 8, [
    [0, .39, 'The profile request takes about 300 ms.'],
    [.48, .68, 'Usage adds another 200 ms.'],
    [.74, .98, 'The dashboard takes about 500 ms. The health check finished earlier.'],
  ], 'Usage takes 200 more milliseconds. That’s 500 altogether. Meanwhile, the health check has already finished.'),
  shot('start', 9, [
    [0, .19, 'We start the profile request and keep its promise.'],
    [.26, .45, 'We start the usage request immediately.'],
    [.59, .97, 'Promise.all waits for both results.'],
  ], 'Why wait? Start both calls straight away. Each returns a promise. Pass both to Promise.all so the dashboard can use both results together.'),
  shot('max', 8, [
    [0, .21, 'Both requests start together.'],
    [.32, .42, 'Usage finishes after about 200 ms.'],
    [.58, .97, 'The dashboard is ready when the profile arrives at 300 ms.'],
  ], 'Usage finishes at 200 milliseconds, profile at 300. We saved 200 milliseconds simply by letting the waits overlap.'),
  shot('order', 8, [
    [0, .23, 'We pass the profile promise to Promise.all first.'],
    [.38, .67, 'Usage finishes first, but the profile stays at index zero.'],
    [.72, .98, 'If either call rejects, the combined promise rejects.'],
  ], 'Promise.all keeps the input order, so profile stays first. If either fails, the combined promise rejects. The other call can keep running.'),
  shot('limits', 9, [
    [0, .31, 'Suppose usage needs an ID from the profile. It has to wait.'],
    [.43, .69, 'For independent teams, we allow two requests at a time.'],
    [.76, .97, 'The next request starts when a slot opens.'],
  ], 'If usage needs a value from the profile, it must wait. For independent teams, we allow 2 calls at a time to protect the service.'),
  shot('race', 10, [
    [0, .19, 'Two handlers increment the same request counter.'],
    [.3, .47, 'Both read zero before either writes.'],
    [.72, .98, 'Both write one. The counter missed a request.'],
  ], 'Now watch the request counter. Both functions read 0 before either writes. Both add 1 and save 1. We handled 2 requests, but counted only 1.'),
  shot('mutex', 9, [
    [0, .27, 'We use one lock to cover the read and the write.'],
    [.39, .61, 'B waits for A to release that lock.'],
    [.68, .97, 'B now reads one and writes two.'],
  ], 'Use a shared lock called a mutex. A holds it from reading to writing. Once A saves 1, B reads 1 and saves 2.'),
  shot('deadlock', 9, [
    [0, .33, 'A holds lock X. B holds lock Y.'],
    [.43, .69, 'Each needs the lock the other holds.'],
    [.76, .96, 'Neither can finish. This is a deadlock.'],
  ], 'What if A holds lock X and needs Y, while B holds Y and needs X? Both wait forever. That’s a deadlock.'),
  shot('ordered', 8, [
    [0, .24, 'Both handlers now request X before Y.'],
    [.35, .64, 'B waits for X without holding Y.'],
    [.71, .97, 'A can release both locks so B can proceed.'],
  ], 'Have both ask for X first. B waits without holding Y, so A can finish. Always release locks, even after an error.'),
  shot('trace', 9, [
    [0, .16, 'We send the same two requests again.'],
    [.32, .48, 'The health check returns while the profile is loading.'],
    [.61, .97, 'The dashboard finishes around 300 ms. Both requests are counted.'],
  ], 'Let’s run it again. The health check gets an immediate reply. The dashboard loads in about 300 milliseconds, and the counter correctly shows 2.'),
];

export const concurrency = {
  ...lesson('concurrency', 'Programming', 'Concurrency', phases, [
    { term: 'Local experiment', summary: 'Download <a href="/examples/concurrency/dashboard.mjs" download="dashboard.mjs">dashboard.mjs</a> and run <code>node dashboard.mjs</code> with Node 24. It starts a loopback HTTP server on an available port and queries it in two ways. Both issue a health probe after roughly 50 ms. No packages or external calls are required.' },
    { term: 'What to measure', summary: 'The first blocking server is a thought experiment. The runnable Node server uses nonblocking timers to model 300 ms and 200 ms service delays. Both runs can answer the probe early. The sequential dashboard waits about 500 ms, the concurrent one about 300 ms plus overhead. These are illustrative latencies, not production benchmarks.' },
    { term: 'Scheduling', summary: 'A process has an address space and resources. Threads share process memory, but have their own registers and stacks. The scheduler runs ready threads. A blocked thread can sleep while others run. A context switch saves execution state. A JavaScript callback change need not involve an OS thread switch.' },
    { term: 'Node execution', summary: 'In this example a single event loop runs JavaScript handlers. Network I/O normally uses OS readiness or completion notifications. Many filesystem and cryptographic operations use the libuv worker pool. Worker threads for CPU-intensive JavaScript are a separate mechanism.' },
    { term: 'Promises', summary: 'The calls initiate work. Promise.all returns a promise of results in input order and rejects on the first rejection it observes. Handle errors. Use allSettled when you need every outcome. Cancellation requires support from the underlying operation. The demo checks response.ok because fetch does not reject just because the HTTP status is 500.' },
    { term: 'Shared state', summary: 'Run <code>node counter.mjs</code> with <a href="/examples/concurrency/counter.mjs" download="counter.mjs">counter.mjs</a>. Both increments read the same value, yield, then overwrite each other. A promise-based mutex serializes the critical section. For a simple in-process counter a synchronous increment without an intervening await also works.' },
    { term: 'Lock scope', summary: 'A local mutex only protects cooperating code in this process. For cross-process updates, use storage-level coordination such as an atomic increment or a transaction. Use consistent lock ordering and release locks in finally blocks. Avoid holding locks across slow network waits.' },
    { term: 'References', summary: '<a href="https://nodejs.org/learn/asynchronous-work/dont-block-the-event-loop" target="_blank" rel="noreferrer">Node event loop and pool</a> · <a href="https://nodejs.org/api/worker_threads.html" target="_blank" rel="noreferrer">Worker threads</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all" target="_blank" rel="noreferrer">Promise.all</a> · <a href="https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html" target="_blank" rel="noreferrer">Deadlock</a>' },
  ]),
  subtitle: 'A request for the team dashboard',
  singleTake: true,
};
