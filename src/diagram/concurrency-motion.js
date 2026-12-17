import { ink, group, label, repeat, dot } from './illustration-kit.js';
import { cue } from './short-motion.js';
import { navy, milk, azure, mint, gold, orange, metal, line, stroke, panel, text, mono,
  footer, chip, editor, typeLine, route, travel, reveal } from './systems.js';
import { chassis, unit } from './compute-hardware.js';

// The trace is a model, with arrival times measured outside the server.
// Replay the same requests after changing the handler so the only difference
// on screen is when each response completes.
function requests(end) {
  const status = end
    ? [[' 51 ms   200   /health', gold, 'first'], ['300 ms   200   /dashboard', azure, 'last']]
    : [['300 ms   200   /dashboard', azure, 'first'], ['301 ms   200   /health', gold, 'last']];
  return editor(57, 'Sample trace  ·  Team 42', [
    ['  0 ms   GET   /dashboard', azure],
    [' 50 ms   GET   /health', gold, 'probe'],
    ...status,
  ]) +
    panel(21, 319, 438, 194, navy, 8) +
    mono(46, 362, '/dashboard', 20, azure) +
    cue('dashboard', panel(46, 377, 384, 31, azure, 3)) +
    cue('healthLabel', mono(110, 449, '/health', 20, gold)) +
    cue('health', panel(110, 463, end ? 3 : 321, 31, gold, 2)) +
    cue('cursor', stroke('M46 374V498', milk, 2) + dot(46, 374, 5, milk, milk)) +
    cue('latency', chip(240, 565, 389, end ? '/health   51 − 50 = 1 ms' : '/health   301 − 50 = 251 ms', end ? mint : gold)) +
    (end ? footer('Requests counted   2 / 2') : '');
}

function traceRequests(end) {
  return ctx => {
    const { timeline, find, enter } = ctx;
    const start = end ? .04 : .19;
    const duration = .45;
    const probe = start + duration / 6;
    const grow = (name, at, span) => timeline.from(find(name), {
      scaleX: 0, transformOrigin: '0% 50%', duration: span, ease: 'none',
    }, at);
    grow('dashboard', start, duration);
    timeline.to(find('cursor'), { x: 385, duration, ease: 'none' }, start);
    enter('probe', probe, { x: -6 }, .045);
    enter('healthLabel', probe, { x: -6 }, .045);
    grow('health', probe, end ? .01 : duration * 5/6);
    enter('first', end ? .18 : .635, { y: 6 }, .045);
    enter('last', end ? .49 : .685, { y: 6 }, .045);
    enter('latency', end ? .35 : .74);
    if (end) enter('answer', .72);
  };
}

function memory(threads) {
  return panel(25, 131, 430, 412, navy) + mono(50, 172, 'SERVER PROCESS   PID 4812', 19, mint) +
    (threads ?
      cue('a', chip(139, 227, 172, 'Thread A', azure) +
        repeat(3, i => panel(62, 273+i*29, 154, 23, azure, 2)) + text(139, 386, 'Stack A', 20, milk)) +
      cue('b', chip(341, 227, 172, 'Thread B', gold) +
        repeat(2, i => panel(264, 302+i*29, 154, 23, gold, 2)) + text(341, 386, 'Stack B', 20, milk)) +
      cue('heap', stroke('M139 403V451M341 403V451', milk) + chip(240, 474, 374, 'Shared heap', mint)) :
      cue('memory', text(240, 231, 'Virtual address space', 23, milk) +
        repeat(4, i => group(50, 253+i*42, panel(0, 0, 380, 35, [metal, azure, mint, gold][i], 2) +
          mono(15, 25, ['Program code', 'Global data', 'Heap', 'Thread stack'][i], 19, navy)))) +
      cue('sockets', text(240, 482, 'Open sockets and files', 23, milk)));
}

function core() {
  return chip(126, 161, 186, 'Ready · A', azure) + chip(354, 161, 186, 'Ready · B', gold) +
    route('pick', 'M126 187V231H240V281', azure) +
    chip(240, 305, 319, 'OS scheduler', metal) +
    chassis(240, 567, 1.05) +
    cue('work', stroke('M240 329V365L197 433', ink, 3) + chip(200, 449, 138, 'A runs', azure));
}

function blocking() {
  return cue('handler', chip(240, 158, 346, 'A · dashboard handler', azure)) +
    route('read', 'M126 185V356', azure) +
    cue('disk', unit(126, 477, 'Network', metal)) +
    cue('sleep', chip(340, 298, 211, 'Blocking read', orange)) +
    cue('health', chip(340, 398, 211, '/health · queued', gold)) +
    cue('cpu', panel(38, 512, 404, 55, navy) + text(240, 548, 'Core free for other threads', 21, milk));
}

function switching() {
  const saved = (x, name, pc, fill) => group(x, 301, panel(-93, 0, 186, 173, navy) +
    text(0, 38, name, 21, fill) + mono(0, 83, 'PC  '+pc, 20, milk, 'middle') +
    mono(0, 119, 'SP  '+(x===125?'0x8A':'0x7D'), 20, milk, 'middle') +
    repeat(6, i => panel(-76+i*26, 136, 21, 19, fill, 1)));
  return cue('first', chip(240, 158, 236, 'Core · thread A', azure)) +
    cue('next', chip(240, 158, 236, 'Core · thread B', gold)) +
    route('save', 'M206 185V230H125V299', azure) + route('load', 'M354 299V230H274V185', gold) +
    cue('state', saved(125, 'Saved A', '0x40', azure)) + saved(354, 'Ready B', '0x92', gold) +
    cue('labels', label(240, 534, 'PC · next instruction', 21) + label(240, 569, 'SP · stack pointer', 21)) +
    footer('Context switch   A → B');
}

function scheduling(parallel) {
  const part = (id,x,y,w,value,color) => cue(id, panel(x, y, w, 71, color)) +
    cue(id+'Label', text(x+w/2, y+44, value, 24));
  return mono(240, 165, 'TIME  →', 19, ink, 'middle') +
    label(42, 230, 'Core 1', 22, 'start') + panel(42, 249, 396, 81, navy) +
    (parallel ?
      label(42, 387, 'Core 2', 22, 'start') + panel(42, 406, 396, 81, navy) +
      part('a', 47, 254, 386, 'Thread A', azure) + part('b', 47, 411, 386, 'Thread B', gold) :
      part('a', 47, 254, 95, 'A', azure) + part('b', 146, 254, 145, 'B', gold) + part('c', 295, 254, 138, 'A', azure) +
      cue('life', stroke('M47 370V391H433V370', ink) + label(240, 426, 'A in progress', 21) +
        stroke('M146 451V472H291V451', ink) + label(219, 507, 'B in progress', 21))) +
    cue('cursor', stroke(parallel ? 'M47 240V506' : 'M47 240V351', ink, 3) + dot(47, 237, 6, mint, navy)) +
    footer(parallel ? 'Parallelism' : 'Concurrency');
}

function schedule(parallel) {
  return ({ find, enter, timeline }) => {
    function bar(name, at, duration) {
      timeline.from(find(name), { scaleX: 0, transformOrigin: '0% 50%', duration, ease: 'none' }, at);
      enter(name+'Label', at+duration*.63, { y: 0 }, .045);
    }
    if (parallel) {
      bar('a', .09, .52);
      bar('b', .09, .52);
    } else {
      bar('a', .09, .13);
      bar('b', .22, .20);
      bar('c', .42, .19);
      enter('life', .64);
    }
    timeline.to(find('cursor'), { x: 386, duration: .52, ease: 'none' }, .09);
    enter('answer', .82);
  };
}

function sync() {
  return editor(126, 'Synchronous', [["readFileSync('data.json')", gold]]) +
    cue('wait', panel(43, 265, 393, 56, gold) + text(240, 301, 'Caller waits for the result', 21)) +
    cue('async', editor(365, 'Asynchronous · fs/promises', [["const p = readFile('data.json')", mint]])) +
    cue('later', chip(122, 531, 171, 'Promise', mint) + stroke('M211 531H251M240 524L251 531L240 538', ink) +
      chip(349, 531, 187, 'Result later', metal));
}

function loop(resume) {
  return editor(115, 'Dashboard handler', [['const p = await profile();', azure], ['send(p);', mint, 'send']]) +
    cue('ring', dot(241, 428, 124, 'none', line) +
      stroke('M351 367L363 397L376 371M126 488L118 459L101 481', ink, 3)) +
    cue('flow', dot(241, 304, 11, mint, navy)) +
    chip(240, 428, 184, 'Event loop', metal) +
    cue('socket', chip(241, 306, 206, resume ? 'Socket ready' : 'Await profile', azure)) +
    cue('handler', chip(241, 551, 228, resume ? 'Resume A' : 'Run /health', gold));
}

function eventLoop(resume) {
  return ({ find, timeline, enter }) => {
    enter('socket', .08);
    timeline.to(find('flow'), { rotation: 360, transformOrigin: '50% 614%', duration: .62, ease: 'none' }, .12);
    enter('handler', .42);
    if (resume) enter('send', .65);
    else timeline.set(find('send'), { opacity: 0 }, 0);
  };
}

function pool() {
  return chip(240, 153, 240, 'Event loop', metal) +
    route('socket', 'M203 181V225H125V278', azure) +
    route('file', 'M277 181V225H355V278', mint) +
    cue('net', chip(125, 305, 196, 'TCP socket', azure) +
      stroke('M125 329V382', ink) + unit(125, 515, 'OS / I/O', azure)) +
    cue('pool', chip(355, 305, 196, 'File read', mint) + stroke('M355 329V369', ink) +
      panel(257, 370, 196, 157, navy) + text(355, 411, 'libuv pool', 21, milk) +
      repeat(4, i => panel(271+i*43, 439, 38, 63, mint, 2))) +
    cue('waiting', label(355, 566, 'Queue when full', 20)) +
    footer('Sockets need no worker per request');
}

function cpu() {
  return editor(116, 'Main JavaScript thread', [
      ['async function report() {', milk], ['  computeReport();', orange, 'work'], ['}', milk],
    ]) +
    cue('busy', chip(240, 360, 379, 'Event loop busy', orange)) +
    cue('offload', stroke('M240 386V423H125V446M240 423H355V446', ink) +
      chip(125, 475, 189, 'Worker 1', mint) + chip(355, 475, 189, 'Worker 2', mint) +
      mono(240, 554, 'node:worker_threads', 21, ink, 'middle'));
}

function dashboard(concurrent) {
  const fn = concurrent ? 'concurrent' : 'sequential';
  const wait = concurrent ? '' : 'await ';
  return editor(136, 'dashboard.mjs', [
      ['async function '+fn+'() {', milk],
      ['  const p = '+wait+'profile();', azure, 'profile'],
      ['  const u = '+wait+'usage();', mint, 'usage'],
      [concurrent ? '  return Promise.all([p, u]);' : '  return [p, u];', gold, 'result'],
      ['}', milk],
    ]) +
    cue('p', chip(127, 459, 195, '/profile', azure)) +
    cue('u', chip(353, 459, 195, '/usage', mint)) +
    cue('join', stroke('M127 485V513H353V485M240 513V540', ink) +
      chip(240, 557, 264, '[profile, usage]', gold));
}

function calls(concurrent) {
  return ctx => {
    typeLine(ctx, 'profile', .04, .14);
    ctx.enter('p', .18);
    typeLine(ctx, 'usage', concurrent ? .2 : .43, .14);
    ctx.enter('u', concurrent ? .34 : .57);
    typeLine(ctx, 'result', concurrent ? .37 : .6, .14);
    ctx.enter('join', .75);
  };
}

// Identical scale and response times on both timelines isolate the effect of the two awaits.
function waterfall(overlap) {
  const bar = (id, x, y, w, color) => cue(id, panel(x, y, w, 56, color));
  return mono(40, 100, 'Elapsed time (ms)', 19, ink) + panel(18, 123, 444, 362, navy) +
    repeat(6, i => group(40 + i*80, 169, mono(0, 0, String(i*100), 18, metal, 'middle') +
      stroke('M0 15V295', line, 2))) +
    mono(41, 216, '/profile', 20, azure) + mono(41, 355, '/usage', 20, mint) +
    bar('p', 40, 230, 240, azure) + bar('u', overlap ? 40 : 280, 370, 160, mint) +
    cue('pTime', text(160, 266, '300 ms', 23)) + cue('uTime', text(overlap ? 120 : 360, 406, '200 ms', 23)) +
    cue('health', stroke('M80 182V193M80 231V304M80 370V461', gold, 2) + dot(80, 313, 8, gold, navy) +
      mono(103, 320, '/health at 50 ms', 18, gold)) +
    cue('cursor', stroke('M40 186V464', milk, 3) + dot(40, 464, 6, milk, milk)) +
    cue('total', chip(240, 545, 385, overlap ? 'max(300, 200) ≈ 300 ms' : '300 + 200 ≈ 500 ms', overlap ? mint : metal)) +
    footer(overlap ? 'About 200 ms saved' : 'The probe runs during the wait');
}

function measure(overlap) {
  return ({ timeline, find, enter }) => {
    const bar = (id, start, duration) => timeline.from(find(id),
      { scaleX: 0, transformOrigin: '0% 50%', duration, ease: 'none' }, start);
    bar('p', .06, .39);
    bar('u', overlap ? .06 : .45, .26);
    enter('pTime', .33);
    enter('uTime', overlap ? .25 : .64);
    enter('health', .125, { x: -6 });
    timeline.to(find('cursor'), { x: overlap ? 240 : 400, duration: overlap ? .39 : .65, ease: 'none' }, .06);
    enter('total', overlap ? .53 : .72);
    enter('answer', .83);
  };
}

function order() {
  return mono(240, 96, 'Promise.all([profile, usage])', 21, ink, 'middle') +
    chip(128, 169, 198, '0 · profile', azure) + chip(352, 169, 198, '1 · usage', mint) +
    route('slow', 'M128 194V359', azure) + route('fast', 'M352 194V359', mint) +
    cue('usage', chip(352, 389, 190, '87 GB', mint) + label(367, 286, '200 ms', 21, 'start')) +
    cue('profile', chip(128, 389, 190, 'Team 42', azure) + label(143, 286, '300 ms', 21, 'start')) +
    cue('result', editor(458, 'On success', [["['Team 42', '87 GB']", milk]])) +
    footer('Rejection does not cancel other calls');
}

function limits() {
  return chip(117, 167, 171, 'profile()', azure) +
    route('id', 'M204 167H266', azure) + cue('dep', chip(361, 167, 188, 'usage(id)', mint)) +
    cue('reason', label(240, 240, 'Usage needs the profile ID', 21)) +
    cue('slots', panel(26, 313, 428, 186, navy) + text(240, 353, 'Two active slots', 22, milk) +
      panel(47, 388, 178, 75, line) + panel(255, 388, 178, 75, line)) +
    cue('active', chip(136, 426, 153, 'Team 1', azure)) +
    cue('other', chip(344, 426, 153, 'Team 2', mint)) +
    cue('queued', chip(136, 550, 153, 'Team 3', gold)) +
    cue('wait', label(344, 557, 'In queue', 21));
}

function counter(locked) {
  const lane = (x, name, color) => group(x, 296, panel(-96, 0, 192, 216, navy) +
    text(0, 38, 'Handler '+name, 22, color) + stroke('M-94 56H94', line, 2));
  const read = (x, n) => mono(x, 394, 'read  '+n, 23, milk, 'middle');
  const write = (x, n) => mono(x, 485, 'write '+n, 23, n===2 ? mint : gold, 'middle');
  return editor(107, 'counter.mjs', [
      ['const seen = count;', azure], ['await Promise.resolve();', metal], ['count = seen + 1;', gold],
    ]) +
    lane(129, 'A', azure) + lane(351, 'B', gold) +
    cue('readA', read(129, 0)) + cue('yieldA', text(129, 439, 'await', 19, metal)) +
    cue('writeA', write(129, 1)) + cue('readB', read(351, locked ? 1 : 0)) +
    cue('yieldB', text(351, 439, 'await', 19, metal)) + cue('writeB', write(351, locked ? 2 : 1)) +
    (locked ? cue('wait', text(351, 416, 'Waiting for A', 20, orange)) +
      cue('owner', panel(60, 290, 138, 11, mint)) : '') +
    cue('zero', chip(240, 559, 253, 'count = 0', metal)) +
    cue('one', chip(240, 559, 253, 'count = 1', gold)) +
    cue('final', chip(240, 559, 253, locked ? 'count = 2' : 'count = 1', locked ? mint : orange)) +
    footer(locked ? 'Mutex' : 'Lost update');
}

function updateCounter(locked) {
  return ({ timeline, find, enter }) => {
    enter('readA', .06);
    enter('yieldA', .16);
    if (locked) {
      enter('wait', .18);
      timeline.to(find('owner'), { x: 222, duration: .12 }, .39)
        .to(find('wait'), { opacity: 0, duration: .05 }, .39)
        .to(find('owner'), { opacity: 0, duration: .06 }, .78);
    }
    enter('readB', locked ? .50 : .26);
    enter('yieldB', locked ? .59 : .36);
    const writeA = locked ? .29 : .48;
    enter('writeA', writeA);
    timeline.set(find('zero'), { opacity: 0 }, writeA);
    enter('one', writeA, { y: -8 });
    enter('writeB', .70);
    timeline.set(find('one'), { opacity: 0 }, .70);
    enter('final', .70, { y: -8 });
    enter('answer', .84);
  };
}

function locking(ordered) {
  const lock = (x, name) => group(x, 371,
    stroke('M-29 5V-15A29 29 0 0 1 29 -15V5', ink, 6) +
    panel(-50, 0, 100, 64, metal) + text(0, 40, 'Lock '+name, 21));
  const up = x => group(x, 190, stroke('M-10 12L0 0L10 12', ink, 4));
  const down = x => group(x, 365, stroke('M-10 -12L0 0L10 -12', orange, 4));
  return chip(126, 164, 182, 'Handler A', azure) + chip(354, 164, 182, 'Handler B', gold) +
    lock(126, 'X') + lock(354, 'Y') +
    route('ax', 'M126 320V190', azure) +
    route('by', ordered ? 'M354 189V232H166V365' : 'M354 320V190', gold) +
    cue('holds', up(126) + label(78, 267, 'holds', 19) +
      (ordered ? down(166) + label(211, 288, 'waits', 19) :
        up(354) + label(401, 267, 'holds', 19))) +
    route('ay', ordered ? 'M314 365V209H190V190' : 'M163 188L314 325V365', ordered ? azure : orange) +
    (ordered ? '' : route('bx', 'M317 188L166 325V365', orange)) +
    cue('waiting', (ordered ? up(190) : down(314) + down(166)) +
      label(240, 492, ordered ? 'A holds X and acquires Y' : 'A needs Y    ·    B needs X', 22)) +
    cue('result', chip(240, 555, 364, ordered ? 'A releases both, then B runs' : 'Neither can proceed', ordered ? mint : orange)) +
    footer(ordered ? 'Release both locks in finally' : 'Deadlock');
}

function acquire(ordered) {
  return ctx => {
    travel(ctx, 'ax', .05, .17);
    travel(ctx, 'by', .12, .19);
    ctx.enter('holds', .29);
    travel(ctx, 'ay', .38, .19);
    if (!ordered) travel(ctx, 'bx', .43, .19);
    ctx.enter('waiting', .6);
    ctx.enter('result', .73);
    ctx.enter('answer', .84);
  };
}

export const concurrencyShots = {
  'conc-incident': [() => requests(false), traceRequests(false)],
  'conc-process': [() => memory(false), reveal(['memory', .17], ['sockets', .52])],
  'conc-threads': [() => memory(true), reveal(['a', .07], ['b', .23], ['heap', .5])],
  'conc-core': [core, ctx => {
    travel(ctx, 'pick', .13, .25);
    ctx.enter('work', .42);
  }],
  'conc-blocking': [blocking, ctx => {
    travel(ctx, 'read', .08, .2);
    ctx.enter('sleep', .29);
    ctx.enter('health', .52);
    ctx.enter('cpu', .61);
  }],
  'conc-switch': [switching, ctx => {
    travel(ctx, 'save', .05, .22);
    ctx.enter('state', .24);
    ctx.timeline.to(ctx.find('first'), { opacity: 0, duration: .06 }, .31);
    travel(ctx, 'load', .37, .22);
    ctx.enter('next', .56);
    ctx.enter('labels', .64);
    ctx.enter('answer', .79);
  }],
  'conc-interleave': [() => scheduling(false), schedule(false)],
  'conc-parallel': [() => scheduling(true), schedule(true)],
  'conc-sync': [sync, reveal(['wait', .16], ['async', .36], ['later', .55])],
  'conc-loop': [() => loop(false), eventLoop(false)],
  'conc-resume': [() => loop(true), eventLoop(true)],
  'conc-pool': [pool, ctx => {
    travel(ctx, 'socket', .07, .17);
    ctx.enter('net', .21);
    travel(ctx, 'file', .34, .17);
    ctx.enter('pool', .47);
    ctx.enter('waiting', .64);
    ctx.enter('answer', .8);
  }],
  'conc-cpu': [cpu, ctx => {
    typeLine(ctx, 'work', .06, .15);
    ctx.enter('busy', .25);
    ctx.enter('offload', .47);
  }],
  'conc-serial': [() => dashboard(false), calls(false)],
  'conc-sum': [() => waterfall(false), measure(false)],
  'conc-start': [() => dashboard(true), calls(true)],
  'conc-max': [() => waterfall(true), measure(true)],
  'conc-order': [order, ctx => {
    travel(ctx, 'slow', .04, .39);
    travel(ctx, 'fast', .04, .26);
    ctx.enter('usage', .31);
    ctx.enter('profile', .44);
    ctx.enter('result', .56);
    ctx.enter('answer', .76);
  }],
  'conc-limits': [limits, ctx => {
    travel(ctx, 'id', .04, .12);
    ctx.enter('dep', .16);
    ctx.enter('reason', .24);
    ctx.enter('slots', .36);
    ctx.enter('active', .44);
    ctx.enter('other', .49);
    ctx.enter('queued', .56);
    ctx.enter('wait', .56);
    ctx.timeline.to(ctx.find('active'), { opacity: 0, y: -26, duration: .08 }, .7)
      .to(ctx.find('wait'), { opacity: 0, duration: .05 }, .74)
      .to(ctx.find('queued'), { y: -124, duration: .11 }, .76);
  }],
  'conc-race': [() => counter(false), updateCounter(false)],
  'conc-mutex': [() => counter(true), updateCounter(true)],
  'conc-deadlock': [() => locking(false), acquire(false)],
  'conc-ordered': [() => locking(true), acquire(true)],
  'conc-trace': [() => requests(true), traceRequests(true)],
};
