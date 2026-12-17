import { ink, shade, box, dot, path, group, label, repeat } from './illustration-kit.js';
import { cue } from './short-motion.js';

// The branch colours follow the files from editor to folder, index and commit.
// Fixed ink on these physical props keeps the vinyl and IDE legible in both themes.
const navy = '#20283e', panel = '#344260', ivory = '#fff9e8';
const purple = '#b7a1ff', teal = '#61dfbf', yellow = '#ffd465', red = '#ff816d';
const wire = (d, color = navy, weight = 3) => path(d, 'none', color, weight);
const rect = (x, y, width, height, fill, r = 12) => box(x, y, width, height, fill, r, navy);
const type = (x, y, text, size = 21, color = ivory, align = 'start', font = 'var(--font-mono)') =>
  `<text x="${x}" y="${y}" fill="${color}" stroke="none" font-family="${font}" font-weight="700" text-anchor="${align}" font-size="${size}" xml:space="preserve">${text}</text>`;
const center = (x, y, text, size = 22, color = navy) => type(x, y, text, size, color, 'middle', 'Inter, sans-serif');
const title = (text, sub) => label(240, 45, text, 31, 'middle', 800) + label(240, 83, sub, 20, 'middle', 550);
const note = (text, y = 632) => cue('note', label(240, y, text, 23, 'middle', 750));
const branch = (x, y, text, color, w = 142) => group(x, y,
  rect(-w/2, -21, w, 42, color, 20) +
  group(-w/2 + 24, 0, wire('M-6-8V9M-6 4Q-6-2 6-2V-7', navy, 2) +
    dot(-6, -8, 3, ivory, navy) + dot(6, -8, 3, ivory, navy) + dot(-6, 9, 3, ivory, navy)) +
  type(12, 7, text, 21, navy, 'middle'));
const moving = (name, x, y, content) => group(x, y, cue(name, content));
const origin = { transformOrigin: '50% 50%' };

function typeIn({ find, timeline }, name, start, duration) {
  const text = find(name).querySelector('text');
  const value = text.textContent;
  const state = { chars: 0 };
  text.textContent = '';
  timeline.to(state, { chars: value.length, duration, ease: 'none',
    onUpdate() { text.textContent = value.slice(0, Math.round(state.chars)); },
  }, start);
}

function terminal(y, location, command, name = 'cmd', size = 21) {
  return group(240, y, rect(-220, 0, 440, 99, navy, 15) +
    repeat(3, i => dot(-195 + 16*i, 21, 5, [red, yellow, teal][i], 'none')) +
    type(0, 28, location, 19, ivory, 'middle') + wire('M-219 42H219', panel, 2) +
    cue(name, type(-204, 79, command, size)));
}

// A turntable doubles as a regression test. Both shots start on the last
// track and use the same tap. The failed skip cuts the waveform and platter.
function record(color) {
  return dot(0, 0, 103, navy, navy) +
    repeat(8, i => dot(0, 0, 50 + 6*i, 'none', panel)) +
    path('M-92-33A98 98 0 0 1-58-79L-25-36A44 44 0 0 0-41-14Z M92 33A98 98 0 0 1 58 79L25 36A44 44 0 0 0 41 14Z', '#53607a', 'none') +
    dot(0, 0, 43, color, navy) + wire('M-31-6Q0-44 31-6', navy, 4) +
    repeat(3, i => wire(`M${-19 + 6*i} ${15 + 5*i}h${38-12*i}`, navy, 2)) +
    dot(0, 0, 6, ivory, navy);
}

function player(fixed) {
  const tint = fixed ? teal : red;
  const display = (text, color) => type(0, 111, text, 26, color, 'middle');
  const bars = repeat(29, i => {
    const h = 6 + Math.abs(Math.sin(i * 1.24) * Math.cos(i * .25)) * 38;
    return box(-143 + i*10, 158-h/2, 6, h, i%3 ? teal : yellow, 3, 'none');
  });
  return title(fixed ? 'Replay on main' : 'The last track', fixed ? 'Same playlist. Same tap.' : 'Bug report  /  Next stops playback') +
    cue('deck', group(240, 113,
      rect(-203, 11, 406, 431, panel, 30) + rect(-203, 0, 406, 431, yellow, 30) +
      repeat(4, i => group(i%2 ? 179 : -179, i < 2 ? 23 : 408,
        dot(0, 0, 6, ivory, navy) + wire('M-3 2L3-2', navy, 1.8))) +
      group(-40, 125, dot(0, 4, 113, '#c28348', 'none') + dot(0, 0, 110, ivory, navy) +
        cue('disc', record(purple)) + (fixed ? cue('first', record(teal)) : '')) +
      group(131, 52, dot(0, 0, 29, ivory, navy) + dot(0, 0, 21, panel, navy) +
        cue('arm', wire('M0 0V71L-106 118', navy, 15) + wire('M0 0V71L-106 118', ivory, 9) +
          path('M-122 113L-89 99L-79 120L-113 135Z', red, navy, 3)) +
        dot(0, 0, 8, ivory, navy)) +
      group(0, 158, rect(-167, 78, 334, 118, navy, 12) +
        cue('track', display('TRACK 03 / 03', ivory)) +
        cue('after', display(fixed ? 'TRACK 01 / 03' : 'NO TRACK', tint)) +
        cue('wave', bars) + (fixed ? '' : cue('flat', wire('M-143 158H143', red, 4)))) +
      group(-98, 390, path('M-10-12L10 0L-10 12Z', navy, navy) +
        repeat(4, i => dot(36+i*16, 0, 4, ivory, navy))) +
      group(94, 390, rect(-70, -21, 140, 48, navy, 12) +
        cue('key', rect(-70, -26, 140, 46, ivory, 12) +
          center(-14, 5, 'Next', 23) + path('M28-13L43-3L28 7Z', navy, navy) + wire('M46-13V7')) +
        cue('tap', dot(15, 0, 36, 'none', navy)) +
        cue('cursor', path('M11 1L14 42L24 30L36 47L45 40L33 24L49 21Z', ivory, navy, 3))))) +
    (fixed ? cue('note', rect(32, 470, 416, 176, navy, 16) +
      type(54, 512, 'app/', 24) + branch(345, 504, 'queue', purple) +
      wire('M52 538H428', panel, 2) +
      type(54, 578, 'A  queue.js', 22) + center(351, 578, 'Staged', 21, purple) +
      type(54, 618, ' M player.js', 22) + center(351, 618, 'Editing', 21, purple)) :
      note('Expected track 1. Got silence.', 615));
}

function skip(fixed) {
  return ({ timeline, find, enter, pulse }) => {
    const hit = fixed ? .29 : .43;
    timeline.to(find('disc'), { ...origin, rotation: 320, duration: hit, ease: 'none' }, 0)
      .from(find('cursor'), { x: 54, y: 62, opacity: 0, duration: .14 }, hit-.15)
      .to(find('key'), { y: 6, duration: .025, yoyo: true, repeat: 1 }, hit-.025)
      .to(find('cursor'), { y: 32, opacity: 0, duration: .06 }, hit+.02)
      .to(find('arm'), { rotation: -31, transformOrigin: '100% 0%', duration: .12, yoyo: fixed, repeat: fixed ? 1 : 0 }, hit)
      .to(find('track'), { opacity: 0, duration: .03 }, hit)
      .to(find('wave').children, { ...origin, scaleY: .23, duration: .052, stagger: .001, repeat: fixed ? 11 : 4, yoyo: true }, 0);
    pulse('tap', hit);
    enter('after', hit+.046, { y: -9 });
    if (fixed) {
      enter('first', hit+.06, { scale: .92, ...origin });
      timeline.to(find('first'), { rotation: 520, ...origin, duration: .62, ease: 'none' }, hit+.08)
        .to(find('deck'), { scale: .74, transformOrigin: '50% 0%', duration: .18, ease: 'power2.inOut' }, .5);
    } else {
      timeline.to(find('wave'), { opacity: 0, duration: .04 }, hit);
      enter('flat', hit+.035, { scaleX: .15, ...origin });
    }
    enter('note', .71);
  };
}

// Isometric folder with a separate back, file stack and lip. Moving just
// the paper makes it clear which copy of the code a command is changing.
function sheet(color) {
  return path('M-55-63H29L55-37V63H-55Z', ivory, navy, 3) +
    path('M29-63V-37H55Z', color, navy) +
    wire('M-33-22L-45-12L-33-2M-5-22L7-12L-5-2M-15-26L-23 1', navy, 3) +
    rect(-43, 15, 68, 8, color, 3) + rect(-43, 32, 84, 8, color, 3);
}

function folder(x, y, name, color, fileCue) {
  const leaf = '<g transform="matrix(.96 .22 -.15 .96 -1 -54)">' + sheet(color) + '</g>';
  return group(x, y,
    path('M-95 13L-61-8L88 32L58 54Z', shade, 'none') +
    path('M-71-103L-22-91L-12-73L87-50V32L-71-5Z', color, navy, 3) +
    path('M-71-5L87 32L62 47L-94 9Z', panel, navy) +
    path('M-56-92L68-64L66 22L-62-7Z', ivory, navy) +
    (fileCue ? cue(fileCue, leaf) : leaf) +
    path('M-98-66L56-30L63 48L-91 12Z', color, navy, 3) +
    path('M56-30L87-50V32L63 48Z', panel, navy) +
    wire('M-87-53L45-22', ivory, 3) +
    '<g transform="matrix(1 .23 .08 1 -17 -1)">' + center(0, 6, name, 27) + '</g>');
}

function editor(x, y, name, color, content, width = 200, height = 156) {
  return group(x, y, rect(-width/2 + 4, 7, width, height, panel, 13) +
    rect(-width/2, 0, width, height, navy, 13) +
    rect(-width/2, 0, width, 44, color, 11) +
    dot(-width/2 + 20, 22, 6, ivory, navy) + type(6, 29, name, 20, navy, 'middle') + content);
}

function interrupted() {
  return title('Halfway through a feature', 'app/  ·  branch queue') +
    editor(238, 120, 'player.js', purple,
      type(-184, 87, 'function play(track) {', 23, ivory) +
      cue('line', type(-155, 128, 'queue.push(track)', 23, purple)) +
      type(-184, 166, '}', 23) +
      cue('bug', rect(-187, 192, 374, 49, red) + center(0, 224, 'Bug reported in this file', 22)),
    422, 263) +
    cue('status', type(29, 450, 'git status -sb', 23, ink) +
      wire('M29 467H452', shade, 2) + type(29, 509, 'A  queue.js', 23, ink) +
      center(362, 509, 'Staged', 21, ink)) +
    cue('modified', type(29, 565, ' M player.js', 23, ink) + center(362, 565, 'Editing', 21, ink)) +
    note('How do I isolate the fix?');
}

function windows() {
  const pane = (x, id) => editor(x, 161, 'player.js', purple,
    type(-80, 90, 'play()', 22) + cue(id, type(-80, 130, '+ queue', 23, purple)));
  const route = (id, d) => cue(id, wire(d, ink, 3)) + cue(id+'File', group(0, 0, sheet(purple), .25));
  return title('Open another window?', 'Both editors opened app/') +
    label(125, 135, 'Editor 1', 20) + pane(125, 'local') +
    cue('right', label(352, 135, 'Editor 2', 20) + pane(352, 'reload')) +
    route('save', 'M125 328V370Q125 399 153 399H214Q240 399 240 429') +
    route('read', 'M240 429Q240 399 266 399H324Q352 399 352 370V328') +
    cue('disk', group(240, 493, sheet(purple), .9)) +
    type(240, 590, 'app/player.js', 24, ink, 'middle') +
    note('Still one file on disk', 647);
}

function snapshot(x, y, name, color) {
  return group(x, y, dot(0, 5, 36, panel, navy) + dot(0, 0, 36, color, navy) +
    dot(0, 0, 27, ivory, navy) + center(0, 10, name, 28));
}

function switching() {
  return title('What if I switch?', 'Both branches start at commit A') +
    wire('M120 169V197H360V169M240 197V220', ink) +
    branch(120, 146, 'queue', purple) + branch(360, 146, 'main', yellow) +
    snapshot(240, 249, 'A', yellow) +
    cue('link', wire('M240 291V351', ink)) +
    folder(240, 461, 'app/', purple, 'edits') +
    cue('before', branch(240, 553, 'queue', purple)) + cue('after', branch(240, 553, 'main', yellow)) +
    note('Same folder. Edits still here.');
}

function split() {
  return title('Two worktrees', 'One repository  ·  two folders') +
    branch(240, 143, 'main', yellow) + wire('M240 166V178', ink) +
    snapshot(240, 211, 'A', yellow) +
    cue('leftLink', wire('M240 254V275H125V352', ink)) +
    cue('rightLink', wire('M240 275H355V352', ink)) +
    cue('packet', group(0, 0, sheet(teal), .32)) +
    cue('left', folder(125, 443, 'app/', purple) + branch(125, 535, 'queue', purple)) +
    cue('right', folder(355, 443, 'fix/', teal, 'copy') + branch(355, 535, 'loop', teal)) +
    cue('state', label(125, 598, 'My edits', 23) + label(355, 598, 'Clean copy', 23));
}

function add() {
  const part = (name, y, value, color, meaning) => cue(name,
    rect(22, y-30, 137, 46, color) + type(90, y, value, 22, navy, 'middle') +
    label(178, y, meaning, 21, 'start'));
  return title('Create the worktree', 'Stay on queue in app/') +
    terminal(113, 'app/', 'git worktree add -b loop ../fix main', 'cmd', 18) +
    part('branch', 270, '-b loop', teal, 'New branch') +
    part('path', 334, '../fix', ivory, 'Folder beside app/') +
    part('base', 398, 'main', yellow, 'Starting commit') +
    cue('tree', wire('M240 445V472H119V494M240 472H355V494', ink, 3) +
      label(240, 441, 'Parent folder', 18) +
      group(119, 560, folder(0, 0, 'app/', purple), .65)) +
    moving('newFolder', 355, 560, group(0, 0, folder(0, 0, 'fix/', teal), .65));
}

function listing() {
  const row = (x, y, color, name, id, ref) => cue(name,
    type(46, y, '/dev/' + name, 21, color) + type(215, y, id, 20) + type(333, y, '[' + ref + ']', 20, color) +
    wire(`M${x} 321V370`, ink, 3) + folder(x, 472, name+'/', color) + branch(x, 565, ref, color));
  return title('Open the right folder', 'Path  /  commit  /  branch') +
    terminal(116, 'app/', 'git worktree list') +
    rect(20, 205, 440, 114, navy) +
    row(125, 249, purple, 'app', '34ace19', 'queue') +
    row(355, 292, teal, 'fix', '34ace19', 'loop') +
    cue('pointer', path('M385 473L390 521L401 506L417 527L427 520L411 499L432 497Z', ivory, navy, 3)) +
    note('Open ../fix in editor 2', 645);
}

function trackArray(pass) {
  const route = pass ? 'M295 359C295 274 75 274 75 359' : 'M295 359C295 270 405 270 405 359';
  const slot = (x, i) => group(x, 413,
    i === 3 ? '<rect x="-45" y="-50" width="90" height="100" rx="11" fill="none" stroke="'+ink+'" stroke-dasharray="6 6"/>' :
      rect(-45, -50, 90, 100, [teal, yellow, purple][i]) + group(0, -9, record(ivory), .285)
    ) + (i === 3 ? label(x, 425, '∅', 36) : center(x, 449, 'Track '+(i+1), 17)) +
    type(x, 497, '['+i+']', 23, ink, 'middle');
  return title(pass ? 'Wrap back to zero' : 'Where did Next land?', pass ? 'player.js  ·  n = 3 tracks' : 'cd ../fix  ·  branch loop') +
    editor(238, 108, 'player.js', teal, type(-184, 83, 'function next(i, n) {', 21) +
      cue('old', type(-156, 120, 'return i + 1', 23, red)) +
      (pass ? cue('new', type(-156, 120, 'return (i + 1) % n', 23, teal)) : '') + type(-184, 149, '}', 20), 420, 162) +
    repeat(4, i => slot(75 + 110*i, i)) +
    cue('arc', wire(route, ink, 3)) + cue('cursor', dot(0, 0, 11, pass ? teal : red, navy)) +
    cue('selected', box((pass ? 75 : 405)-50, 357, 100, 112, 'none', 14, pass ? '#21917a' : '#da564e')) +
    cue('math', type(240, 544, pass ? '(2 + 1) % 3 = 0' : '2 + 1 = 3', 25, ink, 'middle')) +
    cue('test', rect(24, 569, 432, 78, navy, 13) + type(45, 617, 'node --test', 22) +
      cue('verdict', rect(308, 585, 126, 46, pass ? teal : red) + center(371, 616, pass ? 'PASS' : 'FAIL', 23)));
}

function runTest(pass) {
  return ctx => {
    const { timeline, find, enter, trace } = ctx;
    if (pass) {
      timeline.to(find('old'), { x: -28, opacity: 0, duration: .06 }, .055);
      typeIn(ctx, 'new', .12, .20);
    }
    const jump = pass ? .36 : .44;
    enter('test', pass ? .72 : .08);
    trace('arc', jump, .21, 'cursor');
    enter('math', jump+.07);
    enter('selected', jump+.21, { scale: 1.14, ...origin });
    enter('verdict', .82, { scale: .7, ...origin });
  };
}

function stage() {
  const tray = (x, name, color) => group(x, 486,
    rect(-95, -66, 190, 125, panel, 13) + wire('M-79-49H79', ivory, 2) +
    rect(-99, 5, 198, 62, color, 11) + name);
  return title('Two staging areas', 'What would each commit contain?') +
    terminal(114, 'fix/  ·  loop', 'git add player.js') +
    branch(124, 272, 'queue', purple) + branch(356, 272, 'loop', teal) +
    group(124, 402, sheet(purple), .92) +
    moving('file', 356, 402, group(0, 0, sheet(teal), .92)) +
    tray(124, type(0, 44, 'queue.js', 22, navy, 'middle'), purple) +
    tray(356, cue('empty', center(0, 44, 'Empty')) + cue('staged', type(0, 44, 'player.js', 22, navy, 'middle')), teal) +
    note('Only player.js is staged in fix/');
}

function graph(merge) {
  return title(merge ? 'Fast-forward main' : 'Commit the fix', 'fix/  ·  ' + (merge ? 'switch, then merge' : 'branch loop')) +
    (merge ? cue('switch', type(37, 138, 'git switch main', 22, ink)) : '') +
    terminal(merge ? 161 : 111, merge ? 'fix/  ·  main' : 'fix/  ·  loop',
      merge ? 'git merge --ff-only loop' : 'git commit -m "Loop playback"') +
    wire('M121 404V332', ink) +
    branch(121, 315, 'queue', purple) +
    cue('shaft', wire('M121 404H357', ink, 5)) +
    cue('loop', group(merge ? 357 : 121, 577, wire('M0-21V-173', ink) + branch(0, 0, 'loop', teal))) +
    cue('main', wire('M121 404V485', ink) + branch(121, 506, 'main', yellow)) +
    snapshot(121, 404, 'A', yellow) +
    cue('b', snapshot(357, 404, 'B', teal)) +
    note(merge ? 'queue still points to A' : 'B records only the playback change', 648);
}

function moveBranch(merge) {
  return ctx => {
    const { timeline, enter, find, trace } = ctx;
    if (merge) {
      typeIn(ctx, 'switch', .02, .16);
      typeIn(ctx, 'cmd', .27, .21);
    } else {
      typeIn(ctx, 'cmd', .03, .24);
      trace('shaft', .30, .16);
      enter('b', .44, { ...origin, scale: .18 });
    }
    timeline.to(find(merge ? 'main' : 'loop'), { x: 236, duration: .21, ease: 'power2.inOut' }, .51);
    enter('note', .77);
  };
}

function clean() {
  return title('Remove the worktree', 'From fix/ run cd ../app') +
    terminal(115, 'app/', 'git -C ../fix status --ignored') +
    cue('clear', center(240, 254, 'Clean. No ignored files here.', 21, ink)) +
    cue('remove', terminal(285, 'app/', 'git worktree remove ../fix', 'delete')) +
    group(122, 520, folder(0, 0, 'app/', purple), .85) +
    moving('folder', 355, 520, group(0, 0, folder(0, 0, 'fix/', teal), .85)) +
    cue('kept', snapshot(354, 457, 'B', teal) + wire('M354 498V515', ink) + branch(354, 537, 'loop', teal)) +
    note('Folder removed. Branch kept.');
}

export const worktreeShots = {
  'wt-skip': [() => player(false), skip(false)],
  'wt-wip': [interrupted, ctx => {
    typeIn(ctx, 'line', .025, .20);
    ctx.enter('status', .28);
    ctx.enter('modified', .54);
    ctx.enter('bug', .69, { x: 30 });
    ctx.enter('note', .83);
  }],
  'wt-windows': [windows, ({ enter, trace }) => {
    enter('right', .10, { x: -80 });
    enter('local', .27);
    trace('save', .34, .20, 'saveFile', true);
    enter('disk', .5, { scale: .8, ...origin });
    trace('read', .56, .18, 'readFile', true);
    enter('reload', .72);
    enter('note', .83);
  }],
  'wt-switch': [switching, ({ timeline, find, trace, enter }) => {
    trace('link', .15, .13);
    timeline.to(find('before'), { x: -55, opacity: 0, duration: .08 }, .35);
    enter('after', .43, { x: 55 });
    timeline.to(find('edits'), { y: -32, duration: .13, yoyo: true, repeat: 1 }, .51);
    enter('note', .72);
  }],
  'wt-split': [split, ({ timeline, find, trace, enter }) => {
    timeline.from(find('left'), { x: 115, duration: .22, ease: 'power2.inOut' }, .12);
    trace('leftLink', .17, .17);
    trace('rightLink', .38, .23, 'packet', true);
    enter('right', .49, { y: 42 });
    enter('copy', .59, { y: -52 }, .13);
    enter('state', .76);
  }],
  'wt-add': [add, ctx => {
    typeIn(ctx, 'cmd', .03, .24);
    ctx.enter('branch', .3, { x: -30 });
    ctx.enter('path', .47, { x: -30 });
    ctx.enter('tree', .51);
    ctx.enter('base', .68, { x: -30 });
    ctx.enter('newFolder', .77, { y: -51 }, .13);
  }],
  'wt-list': [listing, ctx => {
    typeIn(ctx, 'cmd', .025, .14);
    ctx.enter('app', .19);
    ctx.enter('fix', .36);
    ctx.enter('pointer', .58, { x: -135, y: 70 }, .19);
    ctx.enter('note', .78);
  }],
  'wt-fail': [() => trackArray(false), runTest(false)],
  'wt-pass': [() => trackArray(true), runTest(true)],
  'wt-stage': [stage, ctx => {
    typeIn(ctx, 'cmd', .02, .19);
    ctx.enter('file', .24, { x: -65, y: -37, rotation: -18, ...origin }, .22);
    ctx.timeline.to(ctx.find('empty'), { opacity: 0, duration: .04 }, .39);
    ctx.enter('staged', .43, { y: -8 });
    ctx.enter('note', .67);
  }],
  'wt-commit': [() => graph(false), moveBranch(false)],
  'wt-merge': [() => graph(true), moveBranch(true)],
  'wt-clean': [clean, ctx => {
    typeIn(ctx, 'cmd', .04, .20);
    ctx.enter('clear', .27);
    ctx.enter('remove', .41);
    typeIn(ctx, 'delete', .43, .17);
    ctx.timeline.to(ctx.find('folder'), { scale: .18, opacity: 0, ...origin, duration: .15 }, .61);
    ctx.enter('kept', .75);
    ctx.enter('note', .83);
  }],
  'wt-resume': [() => player(true), skip(true)],
};
