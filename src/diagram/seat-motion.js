import { cue, heading, strip, result, codeLine } from './short-motion.js';
import { amber, blue, coral, cream, green, ink, mint, paper, shade, violet,
  box, database, dot, group, label, path, repeat } from './illustration-kit.js';
import { auditorium, avatar, chair, dev, mira, phone, ticket } from './seat-props.js';

function cinema() {
  return auditorium() +
    cue('first', ticket(mira, 44, 337, -4)) +
    cue('second', ticket(dev, 46, 475, 4)) +
    cue('circle', path('M397 373C354 357 323 405 367 423C418 433 427 372 384 371 M401 533C357 519 327 564 366 584C419 604 432 534 391 530','none','var(--iso-coral-stroke)',4));
}

function taps() {
  const buyers = [mira, dev].map((person, i) => {
    const x = i ? 350 : 130;
    return avatar(person, x, 125) + label(x, 186, person.name, 22) +
      phone(person, x) + cue('touch'+i, dot(x, 453, 42, 'none', green)) +
      cue('time'+i, strip(x, 555, 184, i ? '+40 ms' : '0 ms', person.color, 23));
  }).join('');
  return heading('One seat left') + buyers + cue('unit', label(240, 620, '40 milliseconds apart', 20));
}

function personHeader(person, x, y) {
  return group(x, y, avatar(person, -38, 0, .76) + label(5, 7, person.name, 22, 'start', 750));
}

function checks(writes) {
  const sheet = group(32, 340,
    box(4, 6, 416, 208, shade, 12, 'none') + box(0, 0, 416, 208, cream, 12) +
    label(22, 38, 'Bookings', 24, 'start', 800) + label(394, 38, '7 PM', 20, 'end') +
    path('M0 58H416 M0 130H416 M104 58V208', 'none', shade) +
    (writes ? [mira,dev].map((person,i)=>cue('row'+i,
      group(0, i*73, label(52, 104, 'B7', 24) + label(136, 104, person.name, 24, 'start') +
        strip(324, 96, 146, 'Ticket sent', person.color, 18)))).join('')
      : label(208, 106, 'No booking for B7', 22)));
  return heading(writes ? 'Two new bookings' : 'Is B7 available?', writes ? 'Both clerks use the earlier answer.' : 'Before either clerk writes a name') +
    [mira,dev].map((person, i) => {
      const x = i ? 350 : 130;
      return personHeader(person,x,163) + cue('answer'+i, strip(x, 238, 184, 'B7 is free', person.color, 22)) +
        cue('arrow'+i, path(writes?`M${x} 277v41l-8-8m8 8 8-8`:`M${x} 318v-41l-8 8m8-8 8 8`,'none',ink,3));
    }).join('') + sheet +
    (writes ? result('One seat sold twice', coral) : result('Both saw an empty list.', blue));
}

function gap() {
  return heading('The race condition', 'Watch the order of events.') +
    personHeader(mira, 143, 157) + personHeader(dev, 354, 157) +
    path('M143 203V523M354 203V523', 'none', shade, 3) +
    cue('gap', box(46, 258, 408, 159, amber, 12, 'none') +
      label(143, 344, 'Still open', 20) + path('M75 275h-9v124h9', 'none', ink, 2)) +
    [mira,dev].map((person, i) => {
      const x=i ? 354 : 143;
      return cue('read'+i, strip(x, 220+i*97, 160, 'Read · free', person.color)) +
        cue('write'+i, strip(x, 447+i*75, 160, 'Write · B7', person.color));
    }).join('') + result('Dev checks before Mira writes.', amber);
}

function key() {
  return heading('Can we sell B7 twice?') +
    cue('early', chair(125, 270, .92) + strip(125, 364, 166, '7 PM', blue, 24)) +
    cue('late', chair(352, 270, .92) + strip(352, 364, 166, '10 PM', amber, 24)) +
    cue('pair', group(0, 0,
      label(240, 444, 'Two different shows', 23) +
      strip(125, 511, 192, '42   +   B7', blue, 23) +
      strip(352, 511, 192, '43   +   B7', amber, 23))) +
    result('Both bookings are valid.');
}

function unique() {
  return heading('One rule for every booking', 'Show 42 starts at 7 PM.') +
    database(240, 206, .84) +
    cue('key', box(31, 261, 418, 66, violet, 12) +
      codeLine(66, 302, 'UNIQUE (show_id, seat)', 24)) +
    [['42','B7','Dev',mint],['42','B7','Mira',coral],['43','B7','Mira',mint]].map(([show, seat, name, fill],i) =>
      cue('pair'+i, group(0, 386+69*i,
        strip(97, 0, 100, show, i===2 ? amber : blue, 22) + strip(215, 0, 100, seat, cream, 22) +
        label(298, 8, name, 22, 'start') + dot(411, 0, 18, fill) +
        path(i===1?'M404-7l14 14m-14 0 14-14':'M402 0l6 7 12-14','none',ink,3)))).join('') +
    result('The same pair can appear once.', violet);
}

function sprint() {
  const lanes = [mira,dev].map((person,i)=>{
    const x = i ? 354 : 125;
    const route = i ? 'M354 217V366Q354 396 323 396H296Q266 396 266 422V434'
      : 'M125 217V240Q125 264 98 264H73Q47 264 47 289V318Q47 347 74 347H183Q211 347 211 379V434';
    return personHeader(person,x,141) + label(x, 198, i ? 'Tap +40 ms' : 'Tap 0 ms', 18) +
      path(route,'none',shade,5) +
      cue('track'+i, path(route,'none',i?'var(--iso-amber-stroke)':'var(--iso-blue-stroke)',5)) +
      cue('packet'+i, dot(0, 0, 14, person.color) + label(0,5,person.name[0],15)) +
      cue('arrive'+i, strip(i?367:111, 469, 139, i?'80 ms':'120 ms', person.color, 21));
  }).join('');
  return heading('Same taps, different order', 'Example arrival times') + lanes +
    database(240, 544, .91) + result('Dev writes first. Mira waits.', amber);
}

function conflict() {
  return heading('What does Mira get?', 'PostgreSQL  ·  Bookings table') +
    cue('saved', strip(240, 159, 399, '42   ·   B7   ·   Dev committed', mint, 22)) +
    group(36, 222, box(0, 0, 408, 221, cream, 13) +
      codeLine(23,42,'INSERT INTO bookings') +
      codeLine(23,79,'(show_id, seat, buyer)') +
      codeLine(23,116,"VALUES (42, 'B7', 'Mira')") +
      cue('guard', box(13, 129, 373, 41, amber, 6, 'none') + codeLine(23,156,'ON CONFLICT DO NOTHING')) +
      codeLine(23,196,'RETURNING seat')) +
    cue('zero', personHeader(mira, 124, 509) + label(282,517,'0 rows',25,'start')) +
    result('Seat taken. No second ticket.', coral);
}


// The inventory example starts with one row for each (show_id, seat).
function inventory() {
  return heading('Start with the seating plan', 'Show 42    ·    7 PM') +
    group(28,148, box(0,0,424,340,cream,14) + label(60,43,'Show',19) +
      label(176,43,'Seat',19) + label(329,43,'Owner',19) +
      path('M0 66H424 M116 0V340 M235 0V340 M0 157H424 M0 249H424','none',shade) +
      ['Lea','Empty','Ali'].map((owner,i)=>cue('seat'+i,group(0,112+i*91,
        (i===1?box(6,-39,412,78,mint,9,'none'):'') +
        label(60, 9, '42', 24) + label(176,9,'B'+(6+i),25) + label(329,9,owner,24)))).join('')) +
    cue('mark', path('M299 380Q351 393 417 378','none',green,4)) +
    result('Primary key   ·   Show + Seat', blue);
}

function update() {
  return heading('Conditional update', 'One atomic statement') +
    group(36, 143,
      box(0, 0, 408, 242, cream, 14) +
      codeLine(28, 44, 'UPDATE seats', 23) +
      codeLine(28, 85, "SET owner = 'Dev'", 23) +
      codeLine(28, 126, 'WHERE show_id = 42', 23) +
      codeLine(28, 167, "  AND seat = 'B7'", 23) +
      cue('guard', box(18, 181, 369, 43, mint, 6, 'none')) +
      codeLine(28, 210, '  AND owner IS NULL', 23)) +
    group(53, 474, label(42, 7, 'B7', 29) + path('M97 0H180l-10-9m10 9-10 9','none',ink,3) +
      strip(283,0,164,'Empty',cream,23) +
      cue('fill',strip(283,0,164,'Dev',dev.color,23))) +
    result('NULL means the seat is free.', mint);
}

function recheck() {
  return heading('Two updates, one row', 'PostgreSQL   ·   Read Committed') +
    personHeader(dev, 130, 151) + personHeader(mira, 350, 151) +
    path('M130 190V338 M350 190V362', 'none', shade, 3) +
    cue('update', strip(130, 225, 180, 'Free → Dev', amber, 21)) +
    cue('wait', strip(350, 256, 180, 'Waiting', blue) +
      cue('elapsed', path('M276 271h148','none','var(--iso-blue-stroke)',4))) +
    cue('commit', strip(130, 320, 180, 'COMMIT', mint)) +
    cue('release', path('M130 345v36h102l-10-8m10 8-10 8', 'none', green, 3)) +
    cue('check', box(244, 342, 211, 90, cream, 12) +
      codeLine(265, 377, 'owner IS NULL?', 19) +
      label(350, 412, 'No. It’s Dev.', 20)) +
    cue('counts', strip(130, 502, 180, '1 row', mint, 22) + strip(350, 502, 180, '0 rows', coral, 22)) +
    result('Only Dev gets a ticket.');
}

function lockIcon(locked) {
  const shackle = locked ? 'M-18 0V-14a18 18 0 0 1 36 0V0' : 'M-18 0V-27a18 18 0 0 1 36 0V-19';
  return path(shackle,'none',ink,7) + box(-31,-6,62,50,locked?amber:mint,9) +
    dot(0,14,5,ink) + path('M0 13v14','none',ink,5);
}

// A copied version number follows each reader. Only the stored row changes
// when Dev commits, so Mira can see which value makes her write fail.
function versionRow(y, owner, version, color) {
  return group(32, y,
    box(0, 0, 416, 100, cream, 12) +
    path('M0 44H416 M99 0V100 M263 0V100', 'none', shade) +
    label(50, 29, 'Seat', 18) + label(181, 29, 'Owner', 18) + label(339, 29, 'Version', 18) +
    label(50, 81, 'B7', 24) + label(181, 81, owner, 22) +
    box(273, 51, 133, 42, color, 8, 'none') + label(339, 81, version, 25));
}

function snapshot() {
  return heading('What if the seat changes?', 'Show 42   ·   One stored row') +
    database(240, 189, .69) + versionRow(226, 'Free', 12, violet) +
    [mira, dev].map((person, i) => {
      const x = i ? 350 : 130;
      const line = `M240 327V349Q240 367 ${x} 367V415`;
      return cue('read'+i, path(line, 'none', ink, 2.5)) +
        cue('copy'+i, dot(0, 0, 19, person.color) + label(0, 6, '12', 17)) +
        personHeader(person, x, 466) +
        cue('saved'+i, strip(x, 531, 185, 'Read version 12', person.color, 19));
    }).join('') + cue('result', label(240, 614, 'Both can read before either writes.', 21));
}

function versionWrite() {
  return heading('Optimistic locking', 'Check the version when saving') +
    group(28, 128, box(0, 0, 424, 285, cream, 14) +
      cue('increment', box(12, 95, 400, 38, amber, 6, 'none')) +
      cue('expected', box(12, 197, 400, 76, violet, 6, 'none')) +
      codeLine(24, 41, 'UPDATE seats') +
      codeLine(24, 80, "SET owner = 'Dev',") +
      codeLine(71, 121, 'version = version + 1') +
      codeLine(24, 157, 'WHERE show_id = 42') +
      codeLine(49, 190, "AND seat = 'B7'") +
      codeLine(49, 227, 'AND owner IS NULL') +
      codeLine(49, 261, 'AND version = 12')) +
    versionRow(447, 'Free', 12, violet) +
    cue('committed', versionRow(447, 'Dev', 13, dev.color)) +
    result('1 row changed   ·   Dev commits');
}

function staleWrite() {
  return heading('Dev cancels. What changed?', 'Show 42   ·   B7') +
    personHeader(mira, 124, 176) + database(352, 196, .72) +
    label(124, 248, 'Mira read', 20) + label(352, 248, 'Stored now', 20) +
    strip(124, 300, 175, 'Version 12', blue, 22) +
    strip(352, 300, 175, 'Version 13', amber, 22) +
    cue('cancel', strip(352, 300, 175, 'Version 14', mint, 22)) +
    cue('compare', label(238, 310, '≠', 31, 'middle', 800)) +
    cue('miss', group(0, 0, path('M124 331v28h228v-28 M238 359v27','none',ink,2) +
      strip(240, 403, 342, 'UPDATE   ·   0 rows changed', coral, 21))) +
    cue('refresh', label(240, 473, 'Mira reads the row again', 19) +
      versionRow(498, 'Free', 14, mint)) +
    cue('result', label(240, 638, 'Recheck the offer before retrying.', 20));
}

function retry() {
  return heading('What can Mira do now?', 'Reload B7 after a version mismatch') +
    avatar(mira, 240, 163, 1.1) +
    [false, true].map((free, i) => {
      const x = free ? 349 : 131;
      return cue('route'+i, path('M240 207v14Q240 237 '+x+' 237v31l-8-8m8 8 8-8', 'none', ink, 2.5)) +
        cue('state'+i, strip(x, 303, 192, free ? 'Free · v14' : 'Taken · v13', free ? mint : coral) +
          chair(x, 439, .64) + (free ? '' : group(x+49, 442, lockIcon(true), .53))) +
        cue('action'+i, label(x, 513, free ? 'Recheck price' : 'Pick a new seat', 20) +
          label(x, 543, free ? 'Try with v14' : 'Stop retrying', 19, 'middle', 550));
    }).join('') + result('Limit the number of retries.', blue);
}

function lockRead() {
  return heading('Pessimistic locking', 'Dev starts a short transaction') +
    group(30, 124, box(0, 0, 420, 222, cream, 13) +
      codeLine(24, 39, 'BEGIN;') +
      codeLine(24, 83, 'SELECT owner FROM seats') +
      codeLine(24, 121, 'WHERE show_id = 42') +
      codeLine(49, 157, "AND seat = 'B7'") +
      cue('clause', box(12, 169, 395, 41, amber, 8, 'none') + codeLine(24, 198, 'FOR UPDATE;'))) +
    group(125, 456, chair(0, 0, .62)) + group(355, 456, chair(0, 0, .62, 'B8')) +
    cue('locked', group(179, 475, lockIcon(true), .62) + strip(125, 539, 187, 'B7 · Locked', amber, 19)) +
    cue('other', group(410, 475, lockIcon(false), .62) + strip(355, 539, 187, 'B8 · Unaffected', mint, 19)) +
    cue('result', label(240, 618, 'Dev checks the owner under the lock.', 20));
}

// Time runs down the diagram. The second locking SELECT is already
// executing while Dev holds B7. It returns only after Dev ends his transaction.
function lockTimeline(rollback) {
  const ending = rollback ? 'ROLLBACK' : 'COMMIT';
  return heading(rollback ? 'What if Dev rolls back?' : 'Who has the lock?',
    'PostgreSQL   ·   Read Committed') +
    personHeader(dev, 140, 144) + personHeader(mira, 355, 144) +
    path('M31 199V545l-6-10m6 10 6-10', 'none', shade, 2) +
    path('M140 179V360 M140 395V479 M355 179V516', 'none', shade, 2) +
    cue('acquire', strip(140, 215, 180, 'B7 locked', dev.color, 20)) +
    cue('ask', strip(355, 263, 180, 'FOR UPDATE', mira.color, 19)) +
    cue('wait', box(273, 304, 164, 120, cream, 16, shade) +
      group(355, 342, lockIcon(true), .62) + label(355, 398, 'Waiting', 20) +
      cue('elapsed', path('M291 411h128', 'none', 'var(--iso-amber-stroke)', 5))) +
    cue('write', strip(140, 330, 180, 'Free → Dev', dev.color, 19) +
      label(140, 382, 'Uncommitted', 17)) +
    cue('finish', strip(140, 454, 180, ending, rollback ? coral : mint, 19)) +
    cue('release', path('M140 479v37h112l-9-7m9 7-9 7','none',green,3)) +
    cue('granted', box(265, 474, 180, 84, mint, 14, green) +
      label(355, 504, 'Lock granted', 19)) +
    cue('resume', label(355, 537, rollback ? 'Sees free' : 'Sees Dev', 20)) +
    result(rollback ? 'Mira can claim B7 and commit.' : 'Mira rolls back. Dev keeps B7.', rollback ? mint : blue);
}

function deadlock() {
  return heading('Two seats together', 'Both buyers want C1 and C2') +
    personHeader(dev, 127, 147) + personHeader(mira, 352, 147) +
    [127,352].map((x,i)=>cue('lock'+i, chair(x, 293, .72, 'C'+(i+1)) +
      group(x+49,294,lockIcon(true),.56) +
      strip(x, 368, 164, i ? 'Holds C2' : 'Holds C1', i ? blue : amber))).join('') +
    cue('left', path('M87 402v63h214l-10-8m10 8-10 8', 'none', 'var(--iso-amber-stroke)', 3)) +
    cue('right', path('M393 402v112H180l10-8m-10 8 10 8', 'none', 'var(--iso-blue-stroke)', 3)) +
    cue('needs', label(196, 447, 'Dev needs C2', 19) + label(284, 500, 'Mira needs C1', 19)) +
    cue('abort', strip(240, 368, 410, 'Deadlock · One transaction aborts', coral, 20)) +
    result('Both should lock C1 before C2.');
}

function chooseStrategy() {
  const options = [
    {question:'One seat, one rule', choice:'Conditional update', note:'Check availability as you write.', icon:chair(0, 19, .43), color:mint},
    {question:'Rare conflicts, easy retries', choice:'Optimistic locking', note:'Compare versions when saving.', icon:database(0, 22, .62), color:blue},
    {question:'Frequent clashes, several steps', choice:'Pessimistic locking', note:'Lock briefly while deciding.', icon:group(0, -5, lockIcon(true), .85), color:amber},
  ];
  return heading('Which would you use?') +
    options.map(({question, choice, note, icon, color},i) =>
      cue('option'+i, group(30, 88+i*171,
        box(0, 0, 420, 155, cream, 17) + box(0, 0, 420, 43, color, 14) +
        label(210, 29, question, 20) + group(57, 102, icon) +
        label(109, 92, choice, 23, 'start', 800) + label(109, 125, note, 17, 'start', 550)))).join('') +
    label(240, 631, 'Always enforce a unique show and seat pair.', 18);
}

function hold() {
  return heading('Time to pay', 'Show 42    ·    Seat B7') +
    group(240,315, dot(0,0,163,cream) + dot(0,0,143,paper,shade) +
      repeat(60,i=>`<g transform="rotate(${i*6})">${path(i%5?'M0-135V-129':'M0-135V-121','none',i%5?shade:ink,2)}</g>`) +
      cue('ring','<circle r="154" fill="none" stroke="var(--iso-amber-stroke)" stroke-width="10" transform="rotate(-90)"/>') +
      avatar(dev,0,-62,.96) + '<text data-clock="" text-anchor="middle" y="40" stroke="none" font-family="var(--font-mono)" font-size="60" font-weight="750" fill="'+ink+'">05:00</text>' +
      label(0,85,'remaining',19)) +
    cue('pay',strip(240,538,304,'Pay for B7',amber,23)) +
    cue('question',label(240,620,'Is the row locked for five minutes?',21));
}

function expiry() {
  return heading('Hold the seat for Dev') +
    group(240,207,chair(0,0,.85)) +
    cue('saved',group(35,311,box(0,0,410,197,cream,13) +
      label(22,43,'Seat B7',23,'start') + strip(323,36,134,'Held',amber) +
      path('M0 73H410','none',shade) +
      label(22,118,'Hold ID',20,'start')+label(386,118,'D1  ·  Dev',22,'end') +
      label(22,168,'Expires',20,'start') + label(386,168,'6:05 PM',22,'end'))) +
    cue('unlock',group(96,584,lockIcon(false)) + label(160,581,'Lock released',23,'start') +
      label(160,614,'Hold saved at 6:00 PM',18,'start'));
}

function late() {
  return heading('A late payment reply', 'Fast-forward five minutes') +
    path('M61 155V507','none',shade,3) +
    [['6:05 PM',dev,'D1 expired',coral],['6:06 PM',mira,'M2 active',mint],['6:07 PM',dev,'D1 paid',amber]].map(([time,person,state,tone],i)=>
      cue('event'+i,group(61,168+129*i,avatar(person,0,0,.86) +
        label(57,-6,time,19,'start',550) + label(57,24,person.name,24,'start') +
        strip(296,0,168,state,tone,20)))).join('') +
    cue('mismatch',label(240,530,'D1  ≠  M2',32,'middle',800)) +
    result('D1 rejected  ·  Refund Dev',coral);
}

function duplicate() {
  const notice = group(0, 0, box(-81, -50, 162, 102, cream, 10) +
    path('M-78-45L0 9 78-45M-78 46l51-51M78 46L27-5', 'none', shade, 3) +
    strip(0, 9, 136, 'Paid · P9', blue, 20));
  return heading('Two payment messages', 'Mira pays before hold M2 expires') +
    [124,356].map((x,i) => cue('notice'+i, group(x, 186, notice)) +
      cue('line'+i, path('M'+x+' 248v20Q'+x+' 288 240 288v29', 'none', ink, 2.5))).join('') +
    database(240, 402, .79) +
    cue('row', box(37, 449, 406, 97, mint, 13) +
      label(110, 484, 'Payment', 18) + label(244, 484, 'Seat', 18) + label(369, 484, 'Owner', 18) +
      label(110, 524, 'P9', 24) + label(244, 524, 'B7', 24) + label(369, 524, 'Mira', 24)) +
    result('Same ID. Same booking.', blue);
}

function finale() {
  return auditorium() +
    cue('payment', strip(240, 358, 364, 'M2   ·   Paid before expiry', mint, 21)) +
    cue('ticket',ticket(mira,46,426,-3)) +
    cue('end',label(240,624,'One seat. One ticket.',27,'middle',800));
}


// Cue times are fractions of the spoken line. Each reveal starts from its
// own nested group, keeping the projection of the artwork intact.
export const seatShots = {
  'seat-cinema': [cinema, ({enter, trace}) => {
    enter('first', .12, {x:-62, y:24, rotation:-7}, .18);
    enter('second', .42, {x:74, y:35, rotation:8}, .16);
    trace('circle', .62, .19);
  }],
  'seat-taps': [taps, ({enter, pulse}) => {
    pulse('touch0', .38);
    enter('time0', .42);
    pulse('touch1', .57);
    enter('time1', .61);
    enter('unit', .76);
  }],
  'seat-reads': [() => checks(false), ({enter}) => {
    enter('arrow0', .12, {y:24});
    enter('answer0', .23);
    enter('arrow1', .51, {y:24});
    enter('answer1', .72);
    enter('result', .84);
  }],
  'seat-writes': [() => checks(true), ({enter}) => {
    for (let i=0; i<2; i++) {
      enter('arrow'+i, .04+.14*i, {y:-19});
      enter('row'+i, .14+.15*i, {x:-26});
    }
    enter('result', .52);
  }],
  'seat-gap': [gap, ({enter}) => {
    enter('read0', .01);
    enter('gap', .14, {scaleY:0,transformOrigin:'50% 0%'});
    enter('read1', .31);
    enter('write0', .47);
    enter('write1', .57);
    enter('result', .72);
  }],
  'seat-key': [key, ({enter}) => {
    enter('early', .02);
    enter('late', .39, {x:60}, .13);
    enter('pair', .63);
    enter('result', .81);
  }],
  'seat-unique': [unique, ({enter}) => {
    enter('key', .19);
    enter('pair0', .37, {x:-45});
    enter('pair1', .55, {x:-45});
    enter('pair2', .7, {x:-45});
    enter('result', .85);
  }],
  'seat-sprint': [sprint, ({enter, trace}) => {
    // Stretch the 120 ms race across the narration, preserving the 0, 40,
    // 80 and 120 ms ordering of taps and arrivals.
    trace('track0', .08, .69, 'packet0');
    trace('track1', .31, .23, 'packet1');
    enter('arrive1', .54);
    enter('arrive0', .77);
    enter('result', .85);
  }],
  'seat-conflict': [conflict, ({enter}) => {
    enter('saved', .04);
    enter('guard', .34, {x:-12});
    enter('zero', .59);
    enter('result', .77);
  }],
  'seat-inventory': [inventory, ({enter, trace}) => {
    for (let i=0;i<3;i++) enter('seat'+i, .08+.11*i, {x:-18});
    trace('mark', .53, .14);
    enter('result', .74);
  }],
  'seat-update': [update, ({enter}) => {
    enter('guard', .07, {scaleX:0,transformOrigin:'0% 50%'}, .16);
    enter('result', .29);
    enter('fill', .59, {y:-7});
  }],
  'seat-recheck': [recheck, ({enter, trace}) => {
    enter('update', .03);
    enter('wait', .21);
    trace('elapsed', .25, .27);
    enter('commit', .43);
    trace('release', .50, .11);
    enter('check', .60);
    enter('counts', .77);
    enter('result', .86);
  }],
  'seat-snapshot': [snapshot, ({enter, trace}) => {
    trace('read0', .10, .26, 'copy0');
    trace('read1', .17, .26, 'copy1');
    enter('saved0', .39);
    enter('saved1', .47);
    enter('result', .73);
  }],
  'seat-version': [versionWrite, ({enter}) => {
    enter('expected', .28, {scaleX:0, transformOrigin:'0% 50%'}, .15);
    enter('increment', .57, {scaleX:0, transformOrigin:'0% 50%'}, .12);
    enter('committed', .70, {y:0});
    enter('result', .84);
  }],
  'seat-stale': [staleWrite, ({enter}) => {
    enter('cancel', .18, {y:0});
    enter('compare', .40, {scale:0, transformOrigin:'50% 50%'});
    enter('miss', .51);
    enter('refresh', .65);
    enter('result', .82);
  }],
  'seat-retry': [retry, ({enter, trace}) => {
    [0,1].forEach(i => {
      const t = .09 + i*.34;
      trace('route'+i, t, .11);
      enter('state'+i, t+.1, {y:-20});
      enter('action'+i, t+.22);
    });
    enter('result', .82);
  }],
  'seat-for-update': [lockRead, ({enter}) => {
    enter('clause', .35, {x:-18});
    enter('locked', .54, {y:-28});
    enter('other', .69);
    enter('result', .82);
  }],
  'seat-wait': [() => lockTimeline(false), controls => animateLockTimeline(controls, false)],
  'seat-rollback': [() => lockTimeline(true), controls => animateLockTimeline(controls, true)],
  'seat-deadlock': [deadlock, ({enter, trace}) => {
    enter('lock0', .05, {x:-28});
    enter('lock1', .16, {x:28});
    trace('left', .29, .14);
    trace('right', .34, .14);
    enter('needs', .38);
    enter('abort', .58, {y:0});
    enter('result', .75);
  }],
  'seat-choice': [chooseStrategy, ({enter}) => {
    enter('option0', .01, {x:-30});
    enter('option1', .27, {x:-30});
    enter('option2', .58, {x:-30});
  }],
  'seat-hold': [hold, ({enter, timeline, find, layer}) => {
    const ring = find('ring').firstElementChild;
    const clock = layer.querySelector('[data-clock]');
    const time = { seconds:300 };
    timeline.to(time, { seconds:294, duration:.61, ease:'none', onUpdate() {
      const left=Math.ceil(time.seconds);
      clock.textContent = `0${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
      ring.setAttribute('stroke-dasharray', `${2*Math.PI*154*left/300} 970`);
    }}, .31);
    enter('pay', .12);
    enter('question', .53);
  }],
  'seat-expiry': [expiry, ({enter}) => {
    enter('saved', .12, {y:42}, .18);
    enter('unlock', .56);
  }],
  'seat-late': [late, ({enter}) => {
    [0,.16,.34].forEach((time,i)=>enter('event'+i,time,{x:-20}));
    enter('mismatch', .59);
    enter('result', .78);
  }],
  'seat-duplicate': [duplicate, ({enter, trace}) => {
    enter('notice0', .03, {x:-50, rotation:-9});
    enter('notice1', .22, {x:50, rotation:9});
    trace('line0', .21, .15);
    enter('row', .36);
    trace('line1', .43, .15);
    enter('result', .66);
  }],
  'seat-finale': [finale, ({enter}) => {
    enter('payment', .04);
    enter('ticket', .28, {y:82,rotation:7}, .22);
    enter('end', .65);
  }],
};

function animateLockTimeline({enter, trace}, rollback) {
  const finish = rollback ? .38 : .63;
  enter('acquire', 0);
  enter('ask', rollback ? .03 : .12);
  enter('wait', rollback ? .08 : .22);
  trace('elapsed', rollback ? .09 : .23, rollback ? .35 : .46);
  enter('write', rollback ? .15 : .42);
  enter('finish', finish);
  trace('release', finish + .06, .09);
  enter('granted', finish + .09, {y:0}, .05);
  enter('resume', finish + .14);
  enter('result', rollback ? .71 : .86);
}
