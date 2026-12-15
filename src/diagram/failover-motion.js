import { buildPrismGeo, renderFloorShadow, renderPrismFaces } from './shapes.js';
import { ink, blue, cream, violet, amber, coral, green, mint, shade,
  box, database, dot, path, group, label, repeat } from './illustration-kit.js';
import { cue, heading, strip, result, codeLine } from './short-motion.js';

// These shots use the same projected geometry, shadow filters and gradient
// ramps as the technical diagrams. Only their moving parts get tweened.
function slab(width, depth, height, color) {
  const geo = buildPrismGeo({x0:-width/2, x1:width/2, y0:-depth/2, y1:depth/2, h:height});
  return '<g stroke="none">'+renderFloorShadow(geo,height)+renderPrismFaces(geo,color)+'</g>';
}

function pitch() {
  const field = `<g transform="matrix(1 -.5 1 .5 0 -21)" stroke="#54875c">
    <path d="M-134-69H134V69H-134Z M0-69V69 M-134-37H-98V37H-134 M134-37H98V37H134" fill="none"/>
    <circle r="24" fill="none"/>
    ${repeat(5,i=>box(-131+i*53,-66,24,132,'#589a6024',0,'none'))}
  </g>`;
  const player=(x,y,team)=>group(x,y,
    '<ellipse rx="12" ry="5" fill="#665746" opacity=".23" stroke="none"/>'+
    path('M-10-5q1-14 10-14t10 14Q0 2-10-5Z',team)+dot(0,-22,7,'#ffd1a9'));
  const net=path('M114-78v-33l40 20v33 M114-111l10-5 40 20-10 5 M164-96v33l-10 5',cream)+
    path('M124-104v26m10-21v26m10-21v26M115-103l37 19m-37-10 37 19','none','#9b988e',1);
  return group(240,336,slab(11,21,21,'green')+field+net+
    player(-147,33,blue)+player(-79,-16,blue)+player(-16,-55,coral)+
    cue('defender',player(78,-43,coral))+cue('runner',player(-49,34,blue))+
    player(98,8,coral)+player(30,61,blue)+
    cue('ball',dot(-26,23,8,'#fffaf1')+dot(-26,23,3,'#292922')))+
    group(65,42,box(3,5,350,106,violet,16)+box(0,0,350,106,cream,16)+
      label(175,30,'89′   ·   LIVE',17)+label(60,78,'North',22)+label(288,78,'South',22)+label(175,82,'1 – 1',38))+
    label(240,509,'One minute to go',21);
}

// One rack, seen at different scales as we move from the whole service
// to a request, its deadline and the individual readiness checks.
function rack(x, y, name, scale = 1, down = false) {
  const panels = repeat(3, i => group(0, -i*27,
    slab(5,5,25,down ? 'coral' : 'green') +
    `<g transform="matrix(1 .5 0 1 -61 -18)">
      ${box(1,0,50,13,'#324445',3,'#262c31')}
      ${repeat(5,j => path('M'+(7+j*6)+' 4v5','none','#a7b9b9',2))}
      ${dot(44,6.5,3,down?'#ff9575':'#c5f997','none')}
    </g>`));
  return group(x, y, panels + group(0,-80,
    dot(0,0,24,down ? coral : cream) + label(0,9,name,26,'middle',800)), scale);
}

function address() {
  return heading('One website, three servers') +
    group(34,116, box(4,6,412,157,shade,18,'none') + box(0,0,412,157,cream,18) +
      box(14,14,384,46,blue,13,'none') +
      path('M35 35a10 10 0 1 0 4-7l-5 5m0-8v8h8','none',ink,2.3) +
      codeLine(84,45,'scores.example/live',21) +
      label(79,121,'North',24) + label(206,125,'1 – 1',43) + label(334,121,'South',24)) +
    cue('pool', label(240,343,'Three copies of the score app',21)) +
    repeat(3,i => cue('rack'+i, rack(90+i*150,466,'ABC'[i],.93) +
      label(90+i*150,540,'Server '+'ABC'[i],20))) +
    result('Any one can answer a refresh.', blue);
}

function flight() {
  return heading('Where did the reply go?', 'A single request   ·   GET /score') +
    strip(123, 165, 186, 'Balancer', amber, 21) + rack(366,190,'B',.64,true) +
    path('M123 190V535 M366 215V535','none',shade,2.5) +
    cue('request', path('M123 247L366 294','none',ink,3)) +
    cue('packet', dot(0,0,10,blue)) +
    cue('lost', dot(366,294,20,coral) + path('M358 286l16 16m-16 0 16-16','none',ink,3) +
      label(336,343,'No reply',19)) +
    cue('deadline',group(123,382, dot(0,0,66,cream) + dot(0,0,54,amber,shade) +
      repeat(12,i=>`<g transform="rotate(${i*30})">${path('M0-60v5')}</g>`) +
      cue('hand',path('M0 0V-42','none',ink,4))+dot(0,0,5,ink)) +
      label(123,482,'2-second limit',19)) +
    cue('timeout',strip(246,531,310,'504  ·  Gateway Timeout',coral)) +
    result('A retry needs a new request.',blue);
}

function probe() {
  return heading('Is the app ready?', 'The balancer tests the app directly.') +
    box(54,131,372,73,amber,14) + codeLine(95,177,'GET /ready',26) +
    cue('clock', label(355,175,'1s limit',18)) +
    [122,358].map((x,i) =>
      cue('ask'+i,path('M'+(x-15)+' 205v107l-9-9m9 9 9-9','none',ink,2.6)) +
      cue('probe'+i,dot(0,0,8,amber)) +
      rack(x,415,'AB'[i],.85,!!i) +
      cue('status'+i,strip(x,506,192,i?'Timeout':'200 OK',i?coral:mint,23))
    ).join('') +
    cue('reply',path('M139 312V212l-8 9m8-9 8 9','none',green,3)) +
    cue('back',dot(0,0,8,mint)) +
    cue('silent',path('M368 280l18 18m0-18-18 18','none','var(--iso-coral-stroke)',4)) +
    result('One miss starts the count.',amber);
}

// Probes start on a fixed interval. Only their deadlines count as misses.
function gap() {
  return heading('How long is B still listed?', 'B crashes just before the first check.') +
    box(51,137,378,67,cream,15) +
    label(240,179,'Every 5s    ·    1s to answer',22) +
    path('M86 238V530l-6-9m6 9 6-9','none',shade,3) +
    repeat(3,i=>group(86,250+i*108,
      cue('send'+i, dot(0,0,9,amber) + label(118,6,'Probe at '+i*5+'s',19)) +
      cue('tick'+i,path('M0 0v22','none',ink,4)) +
      cue('miss'+i,dot(0,22,8,coral) + label(-22,29,(i*5+1)+'s',19,'end') +
        strip(264,22,154,'Miss '+(i+1),coral,20)))) +
    cue('window', path('M103 273v192','none','var(--iso-amber-stroke)',3) +
      label(215,317,'Still listed',17) + label(215,425,'Still listed',17)) +
    result('11 seconds until B is excluded.',amber);
}

function goal() {
  return heading('North scores!', 'The official updates one record.') +
    group(240,210, box(-196,-69,392,138,cream,18) +
      label(-124,9,'North',23) + label(124,9,'South',23) +
      box(-66,-45,132,90,blue,11) + label(0,17,'1 – 1',43) +
      cue('flip',box(-66,-45,132,90,mint,11)+label(0,17,'2 – 1',43))) +
    cue('save',path('M240 281v86','none',green,4)) +
    cue('ball',dot(0,0,12,'#fffaf1','#31352f') + dot(0,0,5,'#31352f')) +
    database(240,454,.85) +
    cue('row', strip(240,530,366,'Match 81    ·    North  2 – 1  South',violet,19)) +
    result('A and C can read the new score.');
}

function retries() {
  // Same five clients, first synchronized and then independently delayed.
  const waits = [62,235,123,318,179];
  return heading('What if everyone retries?', 'Five phones   ·   One retry each') +
    [false, true].map((spread,j) => group(0,135+j*222,
      label(240,0,spread?'Small random delays':'All at once',22) +
      box(42,17,396,166,cream,12) +
      repeat(5,i => {
        const end = 78+(spread ? waits[i] : 122);
        const y = 43+28*i;
        return box(57,y-11,15,22,blue,3) + path('M62 '+(y+7)+'h5') +
          path('M78 '+y+'H410','none',shade) +
          cue('wait'+j+i,path('M78 '+y+'H'+end,'none',spread?green:'var(--iso-coral-stroke)',3)) +
          cue('attempt'+j+i,dot(0,0,9,spread?mint:coral));
      }) +
      label(240,205,'Time →',16))) +
    result('Random delays spread the load.');
}

function scarf() {
  const fringe = repeat(8,i => path('M'+(-74+8*i)+' 56v11 M'+(21+8*i)+' 56v11','none',ink,2));
  return group(240,207,
    path('M-81 56V-30Q-81-78 0-78T81-30V56H15V-18Q0-45-15-18V56Z',blue) +
    path('M-81 16h66v17h-66z M15 16h66v17H15z M-78-44q26-6 55 14l12-14q-20-17-55-16z M78-44q-26-6-55 14L11-44q20-17 55-16z',cream) +
    fringe + label(-48,5,'N',23) + label(48,5,'N',23));
}

function order() {
  return heading('Did my order go through?', 'One North scarf') + scarf() +
    cue('saved',rack(96,393,'B',.68) +
      box(180,322,266,100,cream,13) + label(313,359,'Order 81',23) +
      label(313,396,'Saved',21)) +
    cue('reply', path('M312 425v36q0 35-35 35h-49','none',ink,3)) +
    cue('packet',dot(0,0,10,blue)) +
    cue('lost',dot(228,496,21,coral) + path('M220 488l16 16m-16 0 16-16','none',ink,3) +
      label(123,504,'No reply',21)) +
    result('Buy again and risk two orders?',amber);
}

function orderKey() {
  return heading('Give the purchase a key', 'An idempotency key identifies a retry.') +
    group(0,155, label(119,0,'First attempt',20)+label(361,0,'Retry',20)) +
    [119,361].map((x,i) => cue('key'+i, strip(x,204,183,'Key  K7',blue,22) +
        rack(x,326,i?'C':'B',.62)) +
      cue('send'+i, path('M'+x+' 365v24q0 21 '+(240-x)+' 21v30', 'none',ink,2.7)) +
      cue('token'+i,dot(0,0,10,blue))).join('') +
    cue('record', box(42,439,396,100,violet,12) +
      label(113,474,'Unique key',18) + label(240,474,'Order',18) + label(361,474,'Item',18) +
      label(113,518,'K7',25) + label(240,518,'81',25) + label(361,518,'Scarf',23)) +
    result('C returns order 81. No duplicate.');
}

function overflow() {
  const request = (i, color) => group(67+i*69, 360,
    box(-29,-27,58,54,color,12) + path('M-14-10h28m-28 10h28m-28 10h17','none',ink,2.5));
  return heading('What if the queue fills?', 'Example limit    ·    Six waiting requests') +
    rack(123,215,'A',.76) + rack(357,215,'C',.76) +
    path('M123 253v33h234v-33M240 286v29','none',ink,2.7) +
    box(27,315,426,90,cream,13) +
    repeat(6,i=>cue('place'+i, request(i, blue))) +
    cue('full', label(240,447,'Queue full   ·   6 / 6',22)) +
    cue('reject', strip(240,517,379,'Next request   →   503 Busy',coral,21)) +
    result('Ask the next fan to try later.', amber);
}

function cross(x,y) {
  return group(x,y, dot(0,0,23,coral) + path('M-10-10l20 20m-20 0 20-20','none',ink,4));
}

function single() {
  return heading('Can A or C still answer?', 'Both depend on one database.') +
    strip(240,158,247,'Load balancer',amber,22) +
    path('M240 182v25H116v31M240 207h124v31','none',ink,2.6) +
    rack(116,329,'A',.76) + rack(364,329,'C',.76) +
    [116,364].map((x,i)=>
      cue('read'+i,path('M'+x+' 370v39H240v32','none',ink,3)) +
      cue('query'+i,dot(0,0,9,blue))).join('') +
    database(240,526,.85) + cue('lost',cross(270,503)) +
    result('One database outage stops both.', coral);
}

function standby() {
  return heading('What else needs a backup?', 'Two ways in. A second copy of the data.') +
    cue('balancers', strip(124,162,188,'Balancer 1',amber,20) + strip(356,162,188,'Balancer 2',amber,20) +
      path('M124 186v19h232v-19M124 205v26M356 205v26','none',ink,2.4)) +
    rack(124,305,'A',.68) + rack(356,305,'C',.68) +
    path('M124 341v46 M356 341v14H124','none',ink,2.4) +
    database(124,458,.7) + label(124,504,'Primary',20) +
    strip(124,540,138,'2 – 1',mint,22) +
    cue('copy', database(356,458,.7) + label(356,504,'Standby',20) +
      strip(356,540,138,'1 – 1',amber,22)) +
    cue('sync', path('M175 427H305l-8-7m8 7-8 7','none',green,3)) +
    cue('pending', path('M179 427H239','none',green,4)) +
    cue('goal',dot(0,0,15,blue) + label(0,6,'+1',15)) +
    result('A delayed copy can miss a goal.',amber);
}

function recovery() {
  return heading('Is B ready to come back?', 'Example rule    ·    Two good checks') +
    rack(240,251,'B',1.04) +
    [125,355].map((x,i)=>cue('check'+i,
      strip(x,348,189,'Check '+(i+1)+'   ·   OK',mint))).join('') +
    path('M62 421v116h366','none',ink,2.4) +
    repeat(6,i => cue('step'+i,box(82+57*i,530-i*18,39,7+i*18,mint,3))) +
    label(240,408,'Share of traffic sent to B',19) +
    result('Bring B back gradually.');
}

function finale() {
  return heading('Who sent you the goal?') +
    cue('answer', rack(240,232,'C',1.08)) +
    cue('route', strip(240,328,326,'Chosen by the balancer',amber)) +
    cue('score', box(56,378,368,108,cream,17) +
      label(123,440,'North',23) + label(240,449,'2 – 1',46) + label(357,440,'South',23)) +
    cue('room', label(240,537,'Room to serve one more fan',21)) +
    result('Server C answered your refresh.');
}

export const failoverShots = {
  pitch: [pitch, ({timeline, find}) => {
    timeline.to(find('runner'),{x:88,y:-44,duration:.63,ease:'power1.inOut'},.06)
      .to(find('defender'),{x:-23,y:14,duration:.43},.22)
      .to(find('ball'),{x:88,y:-44,duration:.63,ease:'power1.inOut'},.06)
      .to(find('ball'),{x:161,y:-103,duration:.23,ease:'power2.out'},.7)
      .to(find('ball'),{y:-94,duration:.07,ease:'bounce.out'},.93);
  }, 545],
  'score-address': [address, ({enter}) => {
    enter('pool', .13);
    for (let i=0; i<3; i++) enter('rack'+i, .22+.13*i, {y:-35}, .14);
    enter('result', .75);
  }],
  'score-flight': [flight, ({enter, trace, timeline, find}) => {
    trace('request', .05, .19, 'packet');
    enter('lost', .23);
    enter('deadline', .35);
    timeline.to(find('hand'), {rotation:360,transformOrigin:'50% 100%',duration:.26,ease:'none'},.41);
    enter('timeout', .69);
    enter('result', .81);
  }],
  'score-probe': [probe, ({enter, trace}) => {
    enter('clock', .12);
    trace('ask0', .29, .14, 'probe0', true);
    trace('ask1', .29, .14, 'probe1', true);
    trace('reply', .49, .14, 'back', true);
    enter('status0', .56);
    enter('silent', .68);
    enter('status1', .72);
    enter('result', .84);
  }],
  'score-gap': [gap, ({enter, trace}) => {
    for (let i=0; i<3; i++) {
      const time = .07 + i*.26;
      enter('send'+i, time, {x:-12}, .05);
      trace('tick'+i, time, .052);
      enter('miss'+i, time+.052, {x:14});
    }
    enter('window', .68, {x:0});
    enter('result', .79);
  }],
  'score-goal': [goal, ({enter, trace}) => {
    enter('flip', .12, {scaleY:0,transformOrigin:'50% 50%'}, .13);
    trace('save', .32, .18, 'ball', true);
    enter('row', .54);
    enter('result', .75);
  }],
  'score-retry': [retries, ({trace, enter}) => {
    const delays = [.09,.24,.13,.33,.19];
    delays.forEach((delay,i) => {
      trace('wait0'+i, .13, .17, 'attempt0'+i);
      trace('wait1'+i, .46, delay, 'attempt1'+i);
    });
    enter('result', .83);
  }],
  'score-order': [order, ({trace, enter}) => {
    enter('saved', .26);
    trace('reply', .42, .15, 'packet');
    enter('lost', .56);
    enter('result', .73);
  }],
  'score-id': [orderKey, ({trace, enter}) => {
    enter('key0', .02, {x:-30});
    trace('send0', .15, .18, 'token0', true);
    enter('record', .34);
    enter('key1', .53, {x:30});
    trace('send1', .63, .16, 'token1', true);
    enter('result', .81);
  }],
  'score-overload': [overflow, ({enter}) => {
    for (let i=0; i<6; i++) enter('place'+i, i*.05, {y:54}, .11);
    enter('full', .33);
    enter('reject', .48, {x:55});
    enter('result', .7);
  }],
  'score-single': [single, ({trace, enter}) => {
    trace('read0', .08, .26, 'query0', true);
    trace('read1', .14, .26, 'query1', true);
    enter('lost', .36, {scale:0,transformOrigin:'50% 50%'});
    enter('result', .68);
  }],
  'score-standby': [standby, ({enter, trace}) => {
    enter('balancers', .02);
    enter('copy', .22, {x:42}, .15);
    trace('sync', .36, .16);
    trace('pending', .54, .25, 'goal');
    enter('result', .76);
  }],
  'score-recovery': [recovery, ({enter}) => {
    enter('check0', .23);
    enter('check1', .42);
    for (let i=0; i<6; i++) enter('step'+i, .55+i*.047, {scaleY:0,transformOrigin:'50% 100%'}, .12);
    enter('result', .84);
  }],
  'score-finale': [finale, ({enter}) => {
    enter('answer', .16, {y:-30});
    enter('route', .38);
    enter('score', .54);
    enter('room', .71);
    enter('result', .83);
  }],
};
