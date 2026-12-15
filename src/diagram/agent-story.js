import { ink, cream, mint, amber, blue, violet, coral, shade,
  box, dot, path, group, label, repeat } from './illustration-kit.js';
import { cue, heading, result, codeLine } from './short-motion.js';

// The same physical model appears in the store, on the desk and in the lab.
const outline = '#353338';
export function boat(x,y,s=1,printing=false) {
  const part = (key,art) => printing ? cue(key,art) : art;
  return group(x,y,
    part('hull',path('M-68-38L-42-29H35L68-43L48-8Q41 0 30 0H-35Q-43 0-47-7Z','#ee8b56',outline,3) +
      path('M-52-15Q0-6 52-15','none','#ffe4a7',5) + dot(31,-24,5,'#715759',outline)) +
    part('cabin',path('M-36-30V-68H23L33-30Z','#ffcf78',outline,3) +
      box(-26,-60,18,22,'#9cd4e1',3,outline) + box(0,-60,17,22,'#9cd4e1',3,outline) +
      box(-44,-75,77,9,'#e88656',4,outline)) +
    part('stack',box(-21,-94,17,19,'#d66c53',3,outline)+box(-24,-98,23,7,'#f0ae5e',2,outline)),s);
}

const dark = '#32343d';
const snow = '#fff8df';
const orange = '#e98854';
const sea = '#70b8bf';
const line = (d,fill='none',w=2.4) => path(d,fill,dark,w);
const oval = (x,y,rx,ry,fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="none"/>`;
const bold = (x,y,value,size=26) => label(x,y,value,size,'middle',800);
const cloud = (x,y,s) => group(x,y,
  path('M-40 0q-6-14 12-17 8-23 32-11 17-10 26 10 22-2 19 18Z',snow,'none'),s);

function harbour() {
  const gull = line('M-10 0q5-6 10 0q5-6 10 0','none',2);
  return box(0,0,400,246,'#add6e5',12,dark) +
    dot(311,64,42,'#ffda82','none') + cloud(77,55,.88) + cloud(341,96,.74) +
    cue('gulls',group(168,35,gull)+group(202,56,gull,.7)) +
    path('M1 160L42 119L75 128L110 99L201 166L312 147L383 117L399 130V188H1Z','#85b9a8','none') +
    path('M1 160H399V233Q399 245 387 245H13Q1 245 1 233Z',sea,'none') +
    group(54,161,line('M-12 0l4-51H8l4 51Z',snow) +
      path('M-9-32l18-6 1 13-20 6Z','#e27552','none') +
      box(-8,-66,16,14,'#f6c266',2,dark) + line('M-13-66L0-78L13-66Z',orange) +
      line('M-12-52h24M0-78v-7')+line('M-36 5l16-11 23-3 28 4 14 10Z','#7d8d85')) +
    repeat(4,i=>path(`M${12+i*96} 175h42m11 0h7`,'none','#4595a6',3)) +
    cue('toy',group(204,201,oval(1,1,104,8,'#50949e') + boat(0,0,1.37))) +
    cue('foam',repeat(4,i=>path(`M${19+i*87} ${207+13*(i%2)}q9-6 20 0t20 0m14 0h13`,'none',snow,3.6))) +
    cue('ripples',oval(205,193,73,5,'#eaf4e7')+oval(205,193,65,3,sea));
}

// A single checkout is replayed verbatim after the fix. Only the total and
// the test result change, so the viewer can verify the fix by watching it.
function checkout(fixed) {
  const shadeStripes = repeat(10,i=>group(32+41.6*i,68,
    line('M0 0h41.6v21q-21 24-41.6 0Z',i%2?snow:orange,1.9)));
  const cart = line('M-25-16h7l6 22h24l6-15h-33M-12 6l-4 6h29','none',3) +
    dot(-10,18,3.2,dark,dark)+dot(10,18,3.2,dark,dark);
  const count = (n,fill) => group(405,30,dot(0,0,15,fill,dark) + bold(0,7,n,18));
  return box(31,80,428,570,shade,22,'none') + box(26,74,428,568,cream,21) +
    group(71,42,dot(0,0,21,blue)+path('M-13 2h26l-7 8H-7Z',amber)+path('M-1-13V2h-10Z',cream)) +
    bold(225,51,'Little Harbour',29) +
    group(375,39,box(-34,-26,69,52,'#fff4d7',14,dark)+cart) +
    cue('one',count(1,amber)) + cue('none',count(0,blue)) +
    group(40,103,harbour()) + shadeStripes +
    cue('item',label(55,398,'Toy tugboat',25,'start',800) + label(55,435,'1 item  ·  ₹12',22,'start') +
      cue('remove',box(287,380,139,53,coral,15) + bold(357,415,'Remove',22))) +
    cue('empty',bold(240,417,'Your cart is empty',27)) +
    `<path d="M46 469H434" stroke="${shade}" stroke-dasharray="6 8" stroke-width="3"/>` +
    label(55,542,'Total',30,'start',800) +
    cue('amount',label(417,546,'₹12',46,'end',830)) +
    (fixed ? cue('zero',label(417,546,'₹0',46,'end',830)) : '') +
    cue('circle',path('M323 511C352 478 445 486 436 527C430 566 319 573 319 531Q319 509 341 503','none',fixed?'#449975':'#d36540',4)) +
    cue('reaction',box(50,573,380,48,fixed?mint:amber,14)+bold(240,605,fixed?'Empty cart test passed':'Why am I still paying?',22)) +
    cue('tap',dot(375,414,29,'none')) +
    cue('pointer',group(375,414,line('M0 0l4 41 10-10 10 17 9-5-10-17 13-2Z',snow,2.8))) +
    (fixed ? cue('burst',repeat(10,i=>group(240,408,
      `<g transform="rotate(${i*36})">${path('M0-19v-20','none',[orange,sea,'#e6ad39'][i%3],6)}</g>`))) : '');
}
function removeBoat(fixed) {
  return ({timeline,find,enter,trace,pulse})=>{
    const click=fixed ? .49 : .40;
    timeline.to(find('toy'),{y:-5,rotation:-2,transformOrigin:'50% 85%',duration:.115,repeat:2,yoyo:true,ease:'sine.inOut'},0)
      .to(find('foam'),{x:12,duration:.24,repeat:3,yoyo:true,ease:'sine.inOut'},0)
      .to(find('gulls'),{x:38,y:-10,duration:.97,ease:'none'},0)
      .from(find('pointer'),{x:20,y:128,opacity:0,duration:.18},click-.2)
      .to(find('remove'),{scale:.92,transformOrigin:'50% 50%',duration:.035,yoyo:true,repeat:1},click-.02)
      .to(find('pointer'),{opacity:0,duration:.045},click+.035)
      .to(find('toy'),{scale:.02,transformOrigin:'50% 100%',opacity:0,duration:.1,ease:'back.in(1)'},click)
      .to([find('item'),find('one')],{opacity:0,duration:.04},click+.044);
    pulse('tap',click);
    enter('ripples',click+.085,{scaleX:.3,transformOrigin:'50% 50%'});
    enter('none',click+.09,{y:2},.04);
    enter('empty',click+.11,{y:8},.063);
    if (fixed) {
      timeline.to(find('amount'),{opacity:0,y:9,duration:.045},click+.065);
      enter('zero',click+.11,{y:-10},.056);
      pulse('burst',.68);
    }
    trace('circle',.69,.115);
    enter('reaction',.805);
  };
}

function lamp() {
  return group(103,94,
    line('M-55-57V-35L-25-15','none',5) +
    dot(-55,-37,7,'#f6ca8f',dark) +
    dot(6,2,22,'#ffd481',dark) +
    line('M-42 21q-2-52 34-53Q14-35 34-9Z','#7dabb0') +
    line('M18 16l8 9m-23-3v12m30-31 12 4','none',2));
}
function accessories() {
  const leaves = repeat(5,i=>`<g transform="rotate(${-60+i*29})">
    ${line('M0 0Q-26-44 1-72Q22-33 0 0Z',i%2?'#5f9c76':'#a6c985')}
    ${line('M0 0V-46','none',1.4)}</g>`);
  return group(0,536,
    path('M0-52H480V83H0','#cf966b',dark) +
    path('M0-52L43-97H433L480-52Z','#e8bd91',dark) +
    repeat(3,i=>line(`M${24+i*141} ${58-i*5}h74m12 0h16`,'none',1)) +
    group(59,-17,oval(-6,38,39,7,'#b38057')+leaves + line('M-27-5h54l-7 40h-40Z','#dd8964') + box(-30,-10,60,11,snow,3,dark)) +
    group(408,-1,oval(0,34,44,8,'#bb865a') + line('M27-10q46-11 7 30h-8',snow) +
      line('M-31-22q1 56 14 56h34q13 0 14-56Z','#bad7e4') +
      oval(0,-23,31,8,snow) + oval(0,-22,26,5,'#814a35') +
      cue('steam',line('M-10-39c12-10-9-18 1-32M8-47c14-13-10-19 4-33','none',2))) +
    group(236,9,line('M-106-30H99l21 56H-119Z','#e1dad1') +
      repeat(3,r=>repeat(10,k=>box(-98+k*20-r*2,-24+r*13,16,10,snow,2,dark))) +
      box(-46,15,86,7,snow,2,dark)));
}
function desk(shell) {
  const bezel = box(30,142,420,306,'#556471',18,dark)+box(42,155,396,259,cream,9,dark) +
    dot(240,430,5,'#b0d799',dark)+line('M205 448v32l-24 14h118l-24-14v-32Z','#8c98a2');
  const title = shell?'Terminal':'cart.test.js';
  const editor = label(65,245,'7 passed',23,'start',750) + label(293,245,'1 failed',23,'start',750) +
    repeat(8,i=>box(65+i*44,262,40,14,i===7?coral:mint,4)) +
    cue('prompt',box(177,293,233,47,blue,15)+bold(294,324,'Fix this test',22));
  const terminal = codeLine(68,252,'$ codex',23) +
    cue('online',dot(77,296,8,mint) + label(98,304,'Connected',23,'start'));
  const desktop = box(17,37,446,506,blue,22,'none') +
    group(217,77,box(-62,-32,124,64,cream,6) + codeLine(-51,10,'10:00',32)) +
    group(319,56,box(4,4,128,65,shade,3,'none') + box(0,0,128,65,amber,3,dark) +
      box(39,-7,51,14,'#d0b18d',1,dark) + bold(64,32,'DEMO',18) + bold(64,54,'2:30 PM',18)) +
    lamp() + accessories() + bezel;
  const row = label(89,388,'Agent',22,'start',800)+dot(67,380,9,violet);
  return desktop +
    box(42,155,396,46,shell?violet:blue,8,dark) +
    repeat(3,i=>dot(61+i*17,178,5,[coral,amber,mint][i])) + bold(260,185,title,21) +
    (shell?terminal:editor) + row +
    cue('typing',repeat(3,i=>dot(184+i*17,381,4,ink))) +
    cue('paused',box(286,358,127,42,amber,13) +
      path('M305 371v15m8-15v15','none',ink,4)+bold(362,386,'Paused',20)) +
    cue('mini',group(124,483,oval(0,0,37,5,'#b3815e')+boat(0,0,.55))) +
    (shell?cue('hint',path('M77 456l-9-7m13 25-12 3m27-39-6-12','none',ink,4)):'');
}
function pauseAgent(shell) {
  return ({timeline,layer,find,enter})=>{
    const start = shell ? .31 : .43;
    enter(shell?'online':'prompt',start-.08,{x:13,y:0});
    enter('typing',start,{y:0},.015);
    timeline.to(find('steam'),{y:-9,opacity:.22,duration:.23,repeat:3,yoyo:true},0)
      .to(layer.querySelectorAll('[data-cue="typing"] circle'),{y:-8,duration:.051,repeat:3,yoyo:true,stagger:.016},start+.03)
      .to(find('typing'),{opacity:0,duration:.018},start+.28);
    enter('paused',start+.305,{scale:.88,transformOrigin:'50% 50%'},.05);
    if (shell) {
      timeline.to(find('mini'),{x:12,y:-8,scale:1.33,transformOrigin:'50% 100%',duration:.15,ease:'sine.inOut'},.75);
      enter('hint',.88,{y:0});
    }
  };
}
function queue() {
  const shelf = y=>group(240,y,box(-190,0,380,14,'#ce9567',4,dark) +
    line('M-166 14h26l-26 24ZM166 14h-26l26 24Z','#936747'));
  return heading('Six boats for the lab','How far did the printer get?') +
    shelf(232)+shelf(379)+repeat(5,i=>cue('boat'+i,boat(113+i%3*127,i<3?232:379,.81))) +
    cue('six',group(367,343,box(-54,-47,108,82,amber,14) + line('M-8-22V8M8-22V8','none',6))) +
    cue('spool',group(135,519,dot(0,0,67,amber)+repeat(8,i=>dot(0,0,61-i*5,'none','#cf774e'))+
      dot(0,0,17,cream)+line('M-5-11V11M-11 0h22')+
      path('M-4 63C71 81 70 37 110 58S177 98 251 51','none','#cf774e',5)) +
      label(325,509,'Plastic left',22) + bold(325,544,'on the reel',23));
}
export const storyShots = {
  'quota-hook':[()=>checkout(false),removeBoat(false)],
  'quota-desk':[()=>desk(false),pauseAgent(false)],
  'quota-switch':[()=>desk(true),pauseAgent(true)],
  'quota-queue':[queue,({enter})=>{
    for(let i=0;i<5;i++)enter('boat'+i,.04+i*.057,{y:-18},.06);
    enter('six',.42);
    enter('spool',.64,{x:-38});
  }],
  'quota-finish':[()=>checkout(true),removeBoat(true)],
};
