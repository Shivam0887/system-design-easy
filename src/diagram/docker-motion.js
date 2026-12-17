import { ink, dot, group, label, repeat } from './illustration-kit.js';
import { cue } from './short-motion.js';
import { navy, milk, azure, mint, gold, orange, metal, line, stroke, panel, text, mono,
  footer, chip, editor, typeLine, route, travel, reveal } from './systems.js';
import { chassis, deck, unit } from './compute-hardware.js';

const pair = (y, a, b, colors = [azure, mint]) =>
  unit(126, y, a, colors[0]) + unit(354, y, b, colors[1]);

function rack() {
  return editor(39, 'linux-01   02:00', [
    ['$ /usr/bin/node export.mjs', milk],
    ['248 records exported', mint, 'output'],
  ]) +
    chassis(240, 609, 1.13) +
    cue('exporter', stroke('M240 345V424', ink, 2) +
      unit(240, 375, 'Node 22', azure) + label(240, 216, 'Exporter', 22)) +
    cue('api', unit(354, 375, 'Node 24', mint) + label(354, 216, 'Audit API', 22)) +
    cue('lights', repeat(3, i => dot(146+i*12, 470+i*6, 4, mint, navy)));
}

function paths(separate) {
  const first = separate ? '/opt/v22/bin/node' : '/usr/bin/node';
  const second = separate ? '/opt/v24/bin/node' : '/usr/bin/node';
  return editor(77, 'linux-01   startup scripts', [
    [first+' export.mjs', azure],
    [second+' server.mjs', mint, 'second'],
  ], 21) +
    route('export', separate ? 'M126 226V333' : 'M126 226V274H240V333', azure) +
    route('api', separate ? 'M354 226V333' : 'M354 226V274H240V333', mint) +
    (separate ? cue('runtimes', chip(126, 361, 174, 'Node 22', azure) + chip(354, 361, 174, 'Node 24', mint)) :
      cue('old', chip(240, 361, 222, 'Node 22', azure)) + cue('new', chip(240, 361, 222, 'Node 24', orange))) +
    cue('effect', editor(429, separate ? 'Version checks' : 'export.mjs   restart', [
      [separate ? 'Exporter  ·  22.x  OK' : 'Required  ·  Node 22.x', separate ? mint : milk],
      [separate ? 'Audit API ·  24.x  OK' : 'Found     ·  Node 24.x', separate ? mint : orange],
    ])) +
    footer(separate ? 'Exit code 0' : 'Exit code 1');
}

function resolve(separate) {
  return ctx => {
    travel(ctx, 'export', .02, .15);
    ctx.enter('second', .09, { x: -12 });
    travel(ctx, 'api', .16, .15);
    if (separate) ctx.enter('runtimes', .22);
    else {
      ctx.timeline.to(ctx.find('old'), { opacity: 0, duration: .05 }, .38);
      ctx.enter('new', .43);
    }
    ctx.enter('effect', separate ? .39 : .6);
    ctx.enter('answer', .77);
  };
}

// Reuse the same front corners across the VM and container shots so the
// viewer can follow the application plates as the isolation boundary changes.
function stack(mode) {
  const vm = mode === 'vm', host = mode === 'containers';
  return cue('hardware', chassis(240, 590, 1.08)) +
    cue('platform', deck(535, host ? 'Linux kernel' : vm ? '' : 'Hypervisor', host ? gold : metal, 61)) +
    (!host ? cue('guests', pair(401, vm ? 'vCPU + RAM' : 'Kernel A', vm ? 'vCPU + RAM' : 'Kernel B', [gold, gold])) : '') +
    cue('files', pair(host ? 389 : 334, vm ? 'Guest OS' : 'Node 22', vm ? 'Guest OS' : 'Node 24')) +
    cue('apps', pair(host ? 318 : 267, 'Exporter', 'Audit API')) +
    cue('answer', label(126, 85, host ? 'Container 1' : 'VM 01', 22) +
      label(354, 85, host ? 'Container 2' : 'VM 02', 22));
}

function expand(host) {
  return ({ find, timeline, enter }) => {
    const levels = host ? ['platform','files','apps'] : ['platform','guests','files','apps'];
    levels.forEach((id, i) => {
      timeline.from(find(id), { opacity: 0, y: 56+i*11, duration: .17, ease: 'power2.out' }, .04+i*.15);
    });
    enter('answer', .71);
  };
}

function hypervisor() {
  return pair(279, 'VM 01', 'VM 02') +
    route('cpu', 'M125 292V358H152V471', azure) +
    route('ram', 'M355 292V358H328V471', mint) +
    cue('layer', chip(240, 363, 397, 'Hypervisor', metal)) +
    cue('physical', group(28, 466, panel(0, 0, 424, 93, navy) +
      repeat(4, i => panel(13+i*47, 14, 38, 39, azure, 2)) +
      repeat(8, i => panel(225+i*24, 14, 17, 39, mint, 2)) +
      text(102, 80, 'CPU cores', 20, milk) + text(312, 80, 'RAM', 20, milk)));
}

function boot() {
  return label(32, 154, 'Fresh virtual machine', 23, 'start') +
    cue('vm', chip(130, 216, 194, 'Boot kernel', gold)) +
    cue('system', stroke('M228 216H252', ink) + chip(349, 216, 194, 'OS services', metal)) +
    cue('app', stroke('M349 240V281', ink) + chip(349, 306, 194, 'Start API', mint)) +
    cue('memory', label(35, 395, 'Memory in use', 23, 'start') +
      panel(35, 430, 410, 68, navy) +
      chip(138, 464, 183, 'Guest OS', gold) + chip(341, 464, 183, 'Application', mint));
}

function compare() {
  const side = (x, vm) => group(x, 0,
    label(0, 149, vm ? 'Two VMs' : 'Two containers', 21) +
    panel(-106, 176, 212, 331, navy, 7) +
    repeat(2, i => group(i ? 50 : -50, 195,
      panel(-44, 0, 88, vm ? 157 : 100, i ? mint : azure) +
      text(0, 35, i ? 'API' : 'Job', 21) + text(0, 69, i ? 'v24' : 'v22', 20) +
      (vm ? chip(0, 125, 80, 'Kernel', gold) : ''))) +
    (vm ? chip(0, 389, 186, 'Hypervisor', metal) :
      panel(-93, 314, 186, 95, gold) + text(0, 352, 'One Linux', 20) + text(0, 381, 'kernel', 21)) +
    chip(0, 464, 186, 'Hardware', milk) +
    label(0, 553, vm ? 'Guest OS boot' : 'Process start', 20));
  return side(125, true) + cue('right', side(355, false));
}

function namespaces() {
  return cue('a', unit(126, 289, 'PID 1', azure) + label(126, 132, 'Exporter', 21)) +
    cue('b', unit(354, 289, 'PID 1', mint) + label(354, 132, 'Audit API', 21)) +
    route('mapA', 'M126 294V394', azure) + route('mapB', 'M354 294V394', mint) +
    cue('host', editor(396, 'Host process table', [
      ['4120   node export.mjs', azure], ['5308   node server.mjs', mint],
    ])) + footer('PID namespaces');
}

function limits() {
  return editor(118, 'Exporter   CPU limit', [['--cpus=0.5', gold, 'limit']], 25) +
    label(240, 296, 'One 100 ms period', 22) +
    panel(39, 341, 402, 91, navy) +
    cue('used', panel(39, 341, 201, 91, azure)) +
    cue('pause', panel(240, 341, 201, 91, metal)) +
    cue('run', text(139, 394, 'Running', 21)) +
    cue('throttle', text(342, 394, 'Throttled', 21)) +
    cue('time', stroke('M39 325V450', ink) + dot(39, 325, 6, gold, navy)) +
    ['0','50','100'].map((v,i) => label(39+i*201, 481, v, 19)).join('') +
    cue('budget', label(240, 549, '50 ms of CPU time per period', 22)) + footer('cgroup   ·   0.5 CPU');
}

function boundary() {
  return panel(31, 128, 418, 438, navy) +
    mono(57, 172, 'LINUX VM', 21, milk) +
    cue('services', pair(352, 'Exporter', 'Audit API')) +
    chip(240, 397, 366, 'Guest Linux kernel', gold) +
    chip(240, 474, 366, 'Virtual CPU and RAM', metal) +
    cue('under', text(240, 541, 'Hypervisor below the VM', 20, milk));
}
function api() {
  return editor(119, 'server.mjs · excerpt', [
      ['const event = {', milk],
      ['  id: randomUUID(),', mint, 'id'],
      ['  created: new Date().toISOString()', milk],
      ['};', milk],
      ["const record = JSON.stringify(", milk],
      ["  event) + '\\n';", milk],
      ['await appendFile(log, record);', gold, 'append'],
    ], 18) +
    cue('post', chip(240, 494, 402, 'POST /events   →   201 Created', mint)) +
    cue('get', chip(240, 564, 402, 'GET /events   →   200 OK', azure));
}

function recipe() {
  const steps = [
    ['FROM node:24-alpine', 'Runtime and Linux files', azure],
    ['WORKDIR /app', 'Resolve paths inside /app', milk],
    ['RUN mkdir data && chown node data', 'Give the node user write access', gold],
    ['COPY server.mjs .', 'Copy in the API', mint],
    ['USER node', 'Use a non-root account', milk],
    ['CMD ["node", "server.mjs"]', 'Default startup command', mint],
  ];
  return panel(18, 112, 444, 529, navy, 8) +
    steps.map(([code, detail, color], i) => cue('line'+i,
      group(0, 150+i*87, mono(35, 0, code, 19, color) +
        text(35, 32, detail, 18, milk, 'start') +
        (i < 5 ? stroke('M35 51H445', line, 1) : '')))).join('');
}

function build() {
  return editor(126, 'Terminal', [['docker build -t audit:v1 .', mint, 'command']], 23) +
    cue('tag', chip(124, 298, 196, 'Tag · v1', mint)) +
    cue('context', chip(347, 298, 214, 'Context · folder', gold)) +
    cue('files', pair(510, 'Dockerfile', 'server.mjs')) +
    cue('image', deck(556, 'audit:v1', mint, 63)) + footer('Image created  ·  0 containers');
}

function layers() {
  return cue('guide', '<g stroke-dasharray="4 6">'+stroke('M71 390V179M310 493V320M410 443V269', ink, 2)+'</g>') +
    cue('base', deck(567, 'Alpine + Node 24', azure)) +
    cue('data', deck(446, 'data directory', metal)) +
    cue('app', deck(328, 'server.mjs', mint)) +
    cue('settings', panel(34, 594, 412, 51, navy) + mono(240, 627, 'CMD  →  node server.mjs', 21, milk, 'middle'));
}

function runCommand(volume) {
  return editor(117, 'Terminal · Bash', [
    ['docker run --rm \\', milk, 'run'],
    ['  -p 127.0.0.1:8080:3000 \\', azure, 'publish'],
    ...(volume ? [['  -v audit-data:/app/data \\', gold, 'mount']] : []),
    ['  audit:v1', mint, 'image'],
  ]);
}

function run() {
  return runCommand(false) +
    cue('base', unit(125, 540, 'audit:v1', azure)) +
    route('launch', 'M228 469H257', gold) +
    cue('process', unit(355, 540, 'Image files', azure) + unit(355, 485, 'Writes', gold) +
      chip(354, 333, 170, 'Node PID 1', mint) + label(355, 581, 'Container', 22)) +
    label(125, 581, 'Image', 22) +
    footer('--rm removes it on exit');
}

function ports() {
  return panel(25, 118, 430, 77, navy) +
    mono(240, 166, '127.0.0.1:8080:3000', 27, milk, 'middle') +
    cue('host', stroke('M252 178h61', gold, 4) +
      panel(37, 243, 406, 317, metal, 9) + text(240, 284, 'Host loopback', 25) +
      chip(240, 334, 329, '127.0.0.1:8080', gold)) +
    cue('inside', stroke('M332 178h62', mint, 4) +
      panel(70, 419, 340, 114, navy, 9) + text(240, 461, 'Container', 22, milk) + mono(240, 503, '0.0.0.0:3000', 24, mint, 'middle')) +
    cue('link', stroke('M240 356V414M231 403L240 414L249 403', navy, 4)) +
    cue('point', dot(240, 359, 9, gold, navy));
}

function replacement(persistent) {
  return editor(112, 'Example · shortened IDs', [
      ['POST /events', milk], [persistent ? '201   id = 5afd…' : '201   id = 7b19…', mint, 'post'],
    ]) +
    cue('first', unit(125, 440, 'Instance 1', metal)) +
    cue('next', unit(355, 440, 'Instance 2', mint)) +
    (persistent ? cue('disk', chip(240, 507, 362, 'audit-data  /  5afd…', gold)) :
      cue('disk', chip(125, 506, 189, 'Local · 7b19…', orange))) +
    cue('write', stroke('M125 444V480', ink, 3)) +
    cue('read', persistent ? stroke('M355 444V480', ink, 3) : chip(355, 506, 188, 'Empty log', metal)) +
    cue('removed', label(125, 373, 'Removed', 22)) +
    footer(persistent ? 'GET /events  →  ID 5afd… found' : 'GET /events  →  0 records');
}

function volume() {
  return runCommand(true) +
    cue('app', chip(240, 384, 328, 'Container  ·  /app/data', mint)) +
    route('write', 'M240 409V504', gold) +
    cue('disk', panel(66, 506, 348, 63, navy) + dot(92, 537, 6, mint, navy) +
      mono(240, 544, 'audit-data', 23, gold, 'middle'));
}

function deploy() {
  return chip(107, 163, 150, 'CI build', metal) +
    route('push', 'M184 163H275', mint) +
    chip(365, 163, 175, 'Registry', azure) +
    route('pull', 'M365 189V309', azure) +
    cue('api', unit(355, 432, 'Audit API', mint) + label(355, 475, 'Node 24', 21)) +
    unit(125, 432, 'Exporter', azure) + label(125, 475, 'Node 22', 21) +
    cue('host', chip(240, 541, 412, 'Linux host  /  local audit-data', metal)) +
    footer('export.mjs   ✓      server.mjs   ✓');
}

function replace(persistent) {
  return ctx => {
    typeLine(ctx, 'post', .06, .12);
    ctx.enter('write', .15);
    ctx.enter('disk', .20);
    const remove = ['first','write', ...(persistent ? [] : ['disk'])];
    ctx.timeline.to(remove.map(ctx.find), { opacity: 0, y: -14, duration: .13 }, .32);
    ctx.enter('removed', .46);
    ctx.enter('next', .53);
    ctx.enter('read', .64);
    ctx.enter('answer', .76);
  };
}

export const dockerShots = {
  'docker-rack': [rack, ctx => {
    typeLine(ctx, 'output', .11, .11);
    ctx.timeline.to(ctx.find('lights'), { opacity: .15, duration: .11, repeat: 7, yoyo: true }, .02)
      .to(ctx.find('exporter'), { x: -114, duration: .16, ease: 'power2.inOut' }, .4);
    ctx.enter('api', .56, { x: 31 }, .15);
  }],
  'docker-conflict': [() => paths(false), resolve(false)],
  'docker-paths': [() => paths(true), resolve(true)],
  'docker-vm': [() => stack('vm'), expand(false)],
  'docker-hypervisor': [hypervisor, ctx => {
    ctx.enter('physical', .19);
    ctx.enter('layer', .38);
    travel(ctx, 'cpu', .19, .33);
    travel(ctx, 'ram', .43, .33);
  }],
  'docker-guests': [() => stack('guest'), ({ timeline, find, enter }) => {
    const firstVM = ['guests', 'files', 'apps'].map(id => find(id).firstElementChild);
    timeline.from(find('guests'), { y: 50, opacity: 0, duration: .15 }, .06)
      .to(firstVM, { y: '-=14', duration: .14, repeat: 1, yoyo: true }, .42);
    enter('answer', .05);
  }],
  'docker-boot': [boot, reveal(['vm', .06], ['system', .24], ['app', .40], ['memory', .54])],
  'docker-containers': [() => stack('containers'), expand(true)],
  'docker-compare': [compare, reveal(['right', .3])],
  'docker-namespace': [namespaces, ctx => {
    ctx.enter('b', .16);
    travel(ctx, 'mapA', .3, .2);
    travel(ctx, 'mapB', .35, .2);
    ctx.enter('host', .5);
    ctx.enter('answer', .73);
  }],
  'docker-limits': [limits, ctx => {
    typeLine(ctx, 'limit', .04, .14);
    ctx.timeline.to(ctx.find('time'), { x: 402, duration: .5, ease: 'none' }, .24);
    ctx.enter('used', .24, { scaleX: 0, transformOrigin: '0% 50%' }, .25);
    ctx.enter('run', .35);
    ctx.enter('pause', .49, { scaleX: 0, transformOrigin: '0% 50%' }, .25);
    ctx.enter('throttle', .60);
    ctx.enter('budget', .73);
    ctx.enter('answer', .82);
  }],
  'docker-boundary': [boundary, reveal(['services', .22], ['under', .38])],
  'docker-api': [api, ctx => {
    typeLine(ctx, 'id', .06, .16);
    typeLine(ctx, 'append', .24, .18);
    ctx.enter('post', .42);
    ctx.enter('get', .61);
  }],
  'docker-file': [recipe, ({ enter }) => [0, .16, .3, .48, .64, .78].forEach((start, i) => enter('line'+i, start, { x: -12 }))],
  'docker-build': [build, ctx => {
    typeLine(ctx, 'command', .025, .18);
    ctx.enter('tag', .28);
    ctx.enter('context', .49);
    ctx.timeline.to(ctx.find('files'), { opacity: 0, scale: .55, transformOrigin: '50% 50%', duration: .14 }, .56);
    ctx.enter('image', .68);
    ctx.enter('answer', .83);
  }],
  'docker-layers': [layers, ({ timeline, find, enter }) => {
    enter('guide', .16);
    timeline.from(find('data'), { opacity: 0, y: 82, duration: .2, ease: 'power2.out' }, .21)
      .from(find('app'), { opacity: 0, y: 110, duration: .19, ease: 'power2.out' }, .36);
    enter('settings', .65);
  }],
  'docker-run': [run, ctx => {
    typeLine(ctx, 'run', .01, .09);
    typeLine(ctx, 'publish', .1, .13);
    typeLine(ctx, 'image', .23, .07);
    travel(ctx, 'launch', .31, .12);
    ctx.enter('process', .41, { x: -55 }, .17);
    ctx.enter('answer', .72);
  }],
  'docker-ports': [ports, ({ enter, timeline, find }) => {
    enter('host', .09);
    enter('inside', .36);
    enter('link', .5);
    enter('point', .58);
    timeline.to(find('point'), { y: 51, duration: .13, repeat: 1, yoyo: true }, .64);
  }],
  'docker-replace': [() => replacement(false), replace(false)],
  'docker-volume': [volume, ctx => {
    typeLine(ctx, 'mount', .06, .2);
    ctx.enter('image', .22);
    ctx.enter('app', .34);
    ctx.enter('disk', .45);
    travel(ctx, 'write', .46, .23);
  }],
  'docker-verify': [() => replacement(true), replace(true)],
  'docker-deploy': [deploy, ctx => {
    travel(ctx, 'push', .06, .2);
    travel(ctx, 'pull', .28, .18);
    ctx.enter('api', .46);
    ctx.enter('host', .59);
    ctx.enter('answer', .77);
  }],
};
