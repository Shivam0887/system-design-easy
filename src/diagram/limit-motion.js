import { ink, cream, paper, mint, amber, blue, violet, coral, green, shade,
  box, dot, path, group, label, repeat } from './illustration-kit.js';
import { cue, heading, strip, result, codeLine } from './short-motion.js';
import { slab } from './internet-props.js';
import { boat, storyShots } from './agent-story.js';

// Illustrative, exact readings from one account. Minutes distinguish the windows.
// Calendar times in this story use one fixed local clock on every device.
const hour = (day, h) => Date.UTC(2026, 11, day, h) / 1000;
const noon = hour(18,12);
const five = (usedPercent, resetsAt) => ({windowDurationMins:300, usedPercent, resetsAt});
const week = usedPercent => ({windowDurationMins:10080, usedPercent, resetsAt:noon});
const tuesday = [five(100,hour(15,14)),week(40)];
const thursday = [five(20,hour(17,14)),week(100)];
const friday = [five(100,hour(18,14)),week(100)];
const left = window => 100 - window.usedPercent;
const short = window => window.windowDurationMins === 300;
const name = window => short(window) ? '5-hour' : 'Weekly';
const color = window => short(window) ? blue : violet;
const time = stamp => {
  const h = new Date(stamp * 1000).getUTCHours();
  return h === 12 ? 'noon' : (h%12 || 12) + (h >= 12 ? ' PM' : ' AM');
};
const date = stamp => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(stamp * 1000).getUTCDay()] + ' ' + time(stamp);

// Interpret only these scheduled resets. Zeroes here are confirmed empty,
// unlike rounded dashboard percentages. No forecast of future prompt costs.
function nextTry(windows) {
  const empty = windows.filter(w => !left(w));
  return empty.length ? date(Math.max(...empty.map(w => w.resetsAt))) : 'Ready';
}

function pop({enter}, ...steps) {
  for (const [key, start, from, duration] of steps) enter(key,start,from,duration);
}
const rule = (y,x=46,w=388) => path(`M${x} ${y}h${w}`,'none',shade,2);
const text = (x,y,value,size=20,bold=650) => label(x,y,value,size,'start',bold);
const big = (x,y,value,size=32) => label(x,y,value,size,'middle',800);
const mark = (x,y,ok) => group(x,y,dot(0,0,15,ok?mint:coral) +
  path(ok?'M-7 0l5 5 9-10':'M-5-5l10 10M5-5-5 5','none',ink,3));
const bar = (x,y,width,percent,fill) => group(x,y,
  box(0,0,width,24,paper,6) +
  (percent ? box(1,1,(width-2)*percent/100,22,fill,5,'none') : '') +
  repeat(9,i=>path(`M${width*(i+1)/10} 1v22`,'none',shade,1)));
function meter(w,y) {
  return group(48,y,text(0,0,name(w),24,780) + label(384,0,left(w)+'% left',25,'end',790) +
    bar(0,16,384,left(w),color(w)) + text(0,70,'Resets '+date(w.resetsAt),19,580) +
    mark(368,64,!!left(w)));
}
function windowFrame(title,y,h,fill=blue) {
  return group(24,y,box(5,8,432,h,shade,16,'none') + box(0,0,432,h,cream,16) +
    path('M0 43V16Q0 0 16 0H416Q432 0 432 16V43Z',fill) +
    repeat(3,i=>dot(21+i*18,22,5.5,[coral,amber,mint][i])) + label(250,29,title,19));
}
function terminal(command,y) {
  return group(48,y,codeLine(0,0,'› '+command,24) + box(34+command.length*14.5,-20,11,25,ink,1));
}
function printer() {
  const rail = x => group(x,221,box(-10,0,24,269,blue,4) + path('M-2 8v250 M6 8v250','none',ink));
  return heading('The campus print lab','A tiny boat, made layer by layer') +
    group(240,503,box(-166,-25,332,68,blue,12) + path('M-166-24l35-26h264l33 26Z',violet) +
      box(-140,-7,97,31,cream,4) + label(-92,15,'20 g',18) +
      repeat(6,i=>path(`M${23+i*12} 2l-5 15`,'none',ink,3)) + dot(130,8,16,amber)) +
    rail(107)+rail(371)+box(84,211,316,22,blue,5) +
    path('M112 170Q241 95 240 242','none','#de8455',5) +
    group(123,168,cue('reel',dot(0,0,53,amber) +
      repeat(6,i=>dot(0,0,47-i*4,'none','#da7a49')) + dot(0,0,21,cream) +
      repeat(5,i=>`<g transform="rotate(${i*72})">${path('M0 15V49','none',ink,5)}</g>`)) + dot(0,0,8,shade)) +
    box(130,433,220,21,shade,5) + box(121,424,238,11,cream,4) +
    boat(240,424,1.08,true) +
    cue('gantry',box(92,251,294,17,shade,4) + cue('head',box(204,235,72,55,mint,7) +
      dot(240,263,18,cream) + dot(240,263,7,ink) + path('M225 290h30l-10 19h-10Z',amber))) +
    result('The printer stopped mid-order.',amber);
}
function printing({timeline,find,enter}) {
  timeline.to(find('reel'),{rotation:200,transformOrigin:'50% 50%',duration:.69,ease:'none'},.03)
    .from(find('gantry'),{y:112,duration:.67,ease:'none'},.03)
    .to(find('head'),{x:47,duration:.09,ease:'sine.inOut'},.03)
    .to(find('head'),{x:-47,duration:.15,repeat:2,yoyo:true,ease:'sine.inOut'},.12)
    .to(find('head'),{x:-13,duration:.12},.57)
    .to(find('head'),{x:80,duration:.10},.71);
  for (const [i,key] of ['hull','cabin','stack'].entries())
    enter(key,[.04,.30,.52][i],{scaleY:.01,transformOrigin:'50% 100%'},[.27,.22,.17][i]);
  enter('result',.82);
}
function labMeter(y,capacity,used,delta=0) {
  const slot=capacity===100, fill=slot?blue:violet, remaining=capacity-used-delta;
  return group(47,y,text(0,0,slot?'Booking':'This week',24,780) +
    label(386,0,remaining+' / '+capacity+' g left',22,'end') +
    bar(0,17,386,remaining/capacity*100,fill) +
    (delta ? cue(slot?'smallDelta':'largeDelta',
      box(1+384*remaining/capacity,18,384*delta/capacity,22,amber,3,'none')) : '') +
    text(0,75,delta ? '−'+delta+' g' : (used?'100 g used on Monday':'New booking'),20) +
    label(386,77,remaining/capacity*100+'% left',22,'end',760));
}
function lab(count) {
  const many = count===5;
  return heading(['The lab rules','One print','Five boats'][many?2:count],'Example  ·  grams of plastic') +
    (many ? repeat(5,i=>cue('b'+i,boat(72+i*84,213,.57))) : boat(240,230,1.12)) +
    cue('total',big(240,276,many?'5 × 20 g = 100 g':count?'20 g':'Tuesday’s booking',25)) +
    cue('top',labMeter(332,100,many?20:0,many?80:count*20)) +
    cue('bottom',labMeter(479,500,many?120:100,many?80:count*20)) +
    result(many?'Boat six needs a fresh booking.':count?'Same 20 g. Two different totals.':'Tuesday starts with 400 g left.',many?amber:mint);
}
function prompt() {
  return heading('Back to the ₹12 bug','How much work is one prompt?') +
    windowFrame('cart.test.js',143,237) +
    codeLine(47,236,'total([])',26) + codeLine(47,285,'Expected    0',23) +
    codeLine(47,334,'Received   12',23) + mark(403,323,false) +
    cue('bubble',group(237,465,box(-181,-37,360,74,amber,24) +
      cue('words',repeat(3,i=>big([-104,-3,94][i],10,['Fix','this','test'][i],30))) +
      path('M136 37l26 19-3-25',amber))) + result('Three words. How many calls?',blue);
}
function tokens() {
  const line = (id,y,title,parts,fill) => cue(id,group(48,y,text(0,0,title,20,750) +
    parts.map(([x,width,value])=>box(x,17,width,54,fill,9)+codeLine(x+11,52,value,22)).join('')));
  return heading('What the model sees','Example text split into small pieces') +
    line('file',163,'INPUT   /   cart.js',[[0,85,'let'],[92,107,'total'],[206,50,'='],[263,76,'12']],blue) +
    line('log',304,'INPUT   /   test result',[[0,174,'Expected'],[181,50,'0'],[238,73,'got'],[318,65,'12']],violet) +
    line('edit',447,'OUTPUT   /   suggested change',[[0,85,'let'],[92,107,'total'],[206,50,'='],[263,76,'0']],mint) +
    result('File + log in. Code out.');
}
function cost() {
  // Fan out two possible runs of the exact same task. Each sheet is a
  // test report that the model reads, never a unit of subscription usage.
  const report = (x,y,passed) => group(x,y,
    path('M-66-55H35L66-24V55H-66Z',passed?mint:amber) +
    path('M35-55v31h31',cream) +
    path('M-47-28h57m-57 18h73m-73 18h42','none',ink,3) +
    label(-47,39,'test log',18,'start') + mark(43,29,passed));
  return heading('One prompt, two outcomes','“Fix this test”') +
    cue('leftPath',path('M240 116v22q0 12-13 12h-90q-15 0-15 15v101','none',ink,2.4)) +
    cue('rightPath',path('M240 116v22q0 12 13 12h90q15 0 15 15v32','none',ink,2.4)) +
    cue('first',report(122,325,true)+big(122,420,'1 attempt',23)) +
    repeat(10,i=>cue('log'+i,report(341+i*1.8,325-i*8,i===9))) +
    cue('ten',big(352,420,'10 attempts',23)) +
    cue('note',rule(459) + big(240,510,'More logs to read',26) +
      label(240,545,'The choice of model matters too.',20)) +
    result('No fixed number of prompts',amber);
}
function status() {
  return heading('Why did it stop?','Codex CLI  ·  Tuesday at 10 AM') +
    windowFrame('Codex',123,424) + terminal('/status',218) + rule(245) +
    cue('week',meter(tuesday[1],450)) + cue('short',meter(tuesday[0],304)) +
    cue('circle',path('M319 280C354 262 454 260 444 294C438 320 311 323 312 294Q312 285 333 277','none',green,4)) +
    result('Same account in both apps',amber);
}
function fields() {
  const field=(i,title,items,unit) => cue('row'+i,group(41,218+i*121,
    codeLine(0,0,title,21) + label(398,0,unit,17,'end',520) +
    items.map((value,j)=>box(202*j,15,193,54,j? violet:blue,10) + big(202*j+96,51,value,24)).join('')));
  return heading('Behind the bars','Sample Codex account data') +
    codeLine(93,129,'account/rateLimits/read',21) +
    big(135,173,'5 HOURS',17) + big(343,173,'WEEKLY',17) +
    field(0,'windowDurationMins',tuesday.map(w=>w.windowDurationMins.toLocaleString('en-US')),'minutes') +
    field(1,'usedPercent',tuesday.map(w=>w.usedPercent+'%'),'used') +
    field(2,'resetsAt',tuesday.map(w=>date(w.resetsAt)),'local time') +
    result('Reset timestamp → local time',blue);
}
function remaining() {
  const formula=(w,i)=>group(240,162+i*222,big(0,0,name(w)+' allowance',23) +
    cue('math'+i,big(0,63,'100 − '+w.usedPercent+' = '+left(w),39)) +
    cue('line'+i,bar(-178,89,356,left(w),color(w)) + big(0,153,left(w)+'% left',24)));
  return heading('Used or left?','Remaining % = 100 − used %') +
    tuesday.map(formula).join('') + rule(348) + result('Read the label before the number.',amber);
}
function clock(x,y,h,hand=false,s=1) {
  const pointer=path('M0 12V-65','none',ink,8);
  const minute=path('M0 9V-68','none',ink,4);
  return group(x,y,dot(5,8,111,shade,'none') + dot(0,0,111,amber) + dot(0,0,102,cream) +
    repeat(12,i=>`<g transform="rotate(${30*i})">${path('M0-96v7','none',ink,3)}</g>`) +
    repeat(12,i=>big(76*Math.sin(i*Math.PI/6),7-76*Math.cos(i*Math.PI/6),i||12,18)) +
    (hand ? cue('minute',minute) : minute) +
    (hand?cue('hand',pointer):`<g transform="rotate(${h*30})">${pointer}</g>`) +
    dot(0,0,9,coral),s);
}
function dial(wait) {
  const from=wait?10:9, to=wait?14:10;
  return heading(wait?'Count from the start':'A five-hour window',wait?'Tuesday  ·  example schedule':'Plus example  ·  separate Chat limit') +
    clock(240,244,from,true) +
    cue('start',big(240,407,time(hour(15,from)),30)) + cue('end',big(240,407,time(hour(15,to)),30)) +
    group(57,464,repeat(5,i=>box(74*i,0,69,24,i?blue:coral,6)) +
      big(0,60,'9 AM',19)+big(73,60,'10 AM',19)+big(366,60,'2 PM',19) +
      cue('now',path('M-9-19h18L0-5Z',ink))) +
    result(wait?'2 PM − 10 AM = 4 hours':'Another five hours from 10 AM?',wait?mint:amber);
}
function advance(wait) {
  return ({timeline,find,enter})=>{
    const start=wait ? .17 : .25, duration=wait ? .49 : .19;
    timeline.fromTo(find('hand'),{rotation:wait?300:270,svgOrigin:'0 0'},
      {rotation:wait?420:300,duration,ease:'power1.inOut'},start)
      .fromTo(find('minute'),{rotation:0,svgOrigin:'0 0'},
        {rotation:wait?1440:360,duration,ease:'power1.inOut'},start)
      .fromTo(find('now'),{x:wait?74:0},{x:wait?366:74,duration,ease:'power1.inOut'},start)
      .to(find('start'),{opacity:0,duration:.03},start);
    enter('end',start+duration-.02,{y:7});
    enter('result',wait ? .69 : .56);
  };
}
function calendar(x,y,day,number,s=1) {
  return group(x,y,box(-67,-57,146,139,shade,12,'none') + box(-72,-65,144,139,cream,12) +
    path('M-72-21V-54Q-72-65-60-65H60Q72-65 72-53V-21Z',violet) +
    box(-47,-78,13,26,ink,5) + box(34,-78,13,26,ink,5) +
    big(0,-35,day,20)+big(0,50,number,65),s);
}
function checkDay(weekFirst) {
  const w=weekFirst?thursday:tuesday;
  return heading(weekFirst?'Later that week':'Back to the editor',weekFirst?'Thursday  ·  10 AM':'Tuesday  ·  2 PM') +
    calendar(129,210,weekFirst?'THU':'TUE',weekFirst?'17':'15',.91) +
    clock(344,206,weekFirst?10:14,false,.73) +
    cue('b',meter(w[1],480)) +
    (weekFirst?cue('a',meter(w[0],343)):
      text(48,343,'5-hour',24,780) + bar(48,359,384,0,blue) +
      cue('fill',bar(48,359,384,100,blue)) +
      cue('ok',label(432,343,'100% left',25,'end',790) +
        text(48,413,'Refreshed',19)+mark(416,407,true))) +
    result(weekFirst?'Will the 2 PM reset help?':'Ready. Weekly stays at 60%.',weekFirst?amber:mint);
}
function fridayWait() {
  return heading('Thursday at 2 PM','After the five-hour reset') +
    big(142,178,'5 hours',23) + big(339,178,'Weekly',23) +
    bar(55,204,174,100,blue) + bar(250,204,174,0,violet) +
    mark(88,272,true)+big(159,280,'100%',25)+mark(288,272,false)+big(354,280,'0%',25) +
    rule(323) + calendar(108,441,'THU',17,.8) +
    cue('arrow',path('M184 441H277m-14-14 14 14-14 14','none',ink,4)) +
    cue('date',calendar(363,441,'FRI',18,.8) + big(363,548,'12 PM',22)) +
    result('Try again  ·  '+nextTry(thursday),violet);
}
function quiz() {
  return heading('Quick quiz','Another Friday  ·  11 AM') +
    friday.map((w,i)=>cue('row'+i,group(48,180+i*142,
      big(62,5,name(w),25)+big(62,50,'0% left',21) + mark(163,15,false) +
      strip(293,15,175,date(w.resetsAt),color(w),22)))).join('') +
    rule(420) + big(240,485,'When can you resume?',26) +
    cue('options',strip(132,565,188,'A   Noon',violet,24)+strip(348,565,188,'B   2 PM',blue,24));
}
function both() {
  const row=(when,y,i)=>cue('row'+i,group(42,y,
    text(0,11,time(when),21,750)+friday.map((w,j)=>{
      const ready=when>=w.resetsAt;
      return group(178+j*140,0,bar(-59,-15,118,ready?100:0,color(w)) +
        big(0,47,ready?'100%':'0%',23));
    }).join('')));
  return heading('Follow both clocks','Friday  ·  no new work') +
    big(220,162,'5 hours',22)+big(360,162,'Weekly',22) +
    row(hour(18,11),218,0)+rule(306)+row(noon,360,1)+rule(434)+row(hour(18,14),489,2) +
    result('B   ·   '+nextTry(friday)+'   ·   Both ready');
}
function shortcut() {
  return heading('Which reset counts?','Look only at empty allowances') +
    big(105,167,'5 hours',19) + big(240,167,'Weekly',19) + big(380,167,'Retry',19) +
    [tuesday,thursday,friday].map((pair,i)=>group(0,221+i*129,
      pair.map((w,j)=>group(105+j*135,0,
        big(0,8,left(w)+'%',25) + label(0,43,date(w.resetsAt),18) +
        (left(w)?'':cue('circle'+i+j,path('M-40-12Q0-39 43-12C64 24-45 39-45 3Q-45-10-26-18','none',green,3))))).join('') +
      cue('answer'+i,strip(380,15,124,nextTry(pair),mint,19)) + rule(77,38,404))).join('') +
    result('Latest reset among empty meters');
}

function context() {
  const bubble = (x,y,width,fill) => group(x,y,box(0,0,width,48,fill,16) +
    path(`M16 17h${width-45}M16 30h${width-70}`,'none',ink,3));
  return heading('Would a new chat help?','Context = room in one conversation') +
    windowFrame('Conversation',132,260,blue) +
    cue('chat',bubble(53,196,210,amber) + bubble(148,260,262,blue) + bubble(53,321,228,amber)) +
    cue('empty',big(240,263,'New conversation',25) + label(240,310,'Room for more context',20)) +
    cue('account',text(48,459,'Account  ·  5-hour limit',23)+bar(48,481,384,0,blue) +
      mark(66,541,false) + text(96,549,'Still 0% left',22)) +
    result('New chat. Same allowance.',amber);
}
function plans() {
  function plan(y,title,dual) {
    return group(0,y,group(105,0,slab(4.4,4.4,29,dual?'blue':'purple') +
      path(dual?'M-15-31H15M0-43v24':'M-18-21l10-11 6 6 18-18m-12 0h12v11','none','#353338',4)) +
      big(105,65,title,23) +
      (dual?strip(306,-45,218,'5 hours',blue,22):'') + strip(306,dual?22:-13,218,'Weekly',violet,22));
  }
  return heading('Check your plan','Codex  ·  included usage') +
    plan(222,'Plus',true) + rule(330) + cue('pro',plan(436,'Pro',false)) +
    cue('note',label(240,548,'Model limits can also apply.',21)) +
    result('Settings → Usage',blue);
}
function claude() {
  return heading('Using Claude Code?','On plans with both limits') +
    windowFrame('Claude Code',128,128,amber)+terminal('/usage',227) +
    cue('session',clock(110,354,9,false,.58) +
      text(201,339,'First message',23,780) + text(201,378,'Starts five hours',20)) +
    cue('week',calendar(110,502,'FRI',18,.71) +
      text(201,488,'Weekly reset',23,780) + text(201,526,'Set per account',20)) +
    result('Check your own reset times.');
}
const build = (...steps) => ctx=>pop(ctx,...steps);
const rows = build(['row0',.08],['row1',.34],['row2',.59],['result',.81]);
function spend({timeline,find},first,second) {
  for (const [key,start] of [['smallDelta',first],['largeDelta',second]]) {
    timeline.to(find(key),{scaleX:0,opacity:0,transformOrigin:'0% 50%',duration:.12,ease:'power1.inOut'},start);
  }
}
export const limitShots = {
  ...storyShots,
  'quota-printer':[printer,printing],
  'quota-rules':[()=>lab(0),build(['total',.02],['top',.06],['bottom',.34],['result',.79])],
  'quota-boat':[()=>lab(1),ctx=>{
    pop(ctx,['total',.06],['top',.23],['bottom',.47],['result',.78]);
    spend(ctx,.31,.55);
  }],
  'quota-fleet':[()=>lab(5),ctx=>{
    for(let i=1;i<5;i++)ctx.enter('b'+i,.04*i,{x:-45,y:-12},.065);
    pop(ctx,['total',.23],['bottom',.34],['top',.655],['result',.838]);
    spend(ctx,.72,.41);
  }],
  'quota-prompt':[prompt,({layer,enter,timeline})=>{
    enter('bubble',.19);
    timeline.from(layer.querySelectorAll('[data-cue="words"] text'),{opacity:0,duration:.06,stagger:.09},.34);
    enter('result',.73);
  }],
  'quota-tokens':[tokens,build(['file',.12],['log',.38],['edit',.63],['result',.83])],
  'quota-cost':[cost,({enter,trace})=>{
    trace('leftPath',.025,.12);
    enter('first',.135);
    trace('rightPath',.23,.085);
    for(let i=0;i<10;i++)enter('log'+i,.315+i*.028,{y:-20},.046);
    enter('ten',.553);
    enter('note',.67);
    enter('result',.816);
  }],
  'quota-status':[status,ctx=>{
    pop(ctx,['week',.25],['short',.41],['result',.81]);
    ctx.trace('circle',.66,.14);
  }],
  'quota-fields':[fields,rows],
  'quota-remaining':[remaining,build(['math1',.13],['line1',.33],['math0',.51],['line0',.69],['result',.84])],
  'quota-clock':[()=>dial(false),advance(false)],
  'quota-wait':[()=>dial(true),advance(true)],
  'quota-refill':[()=>checkDay(false),({timeline,find,enter})=>{
    timeline.from(find('fill'),{scaleX:0,transformOrigin:'0% 50%',duration:.24,ease:'power2.out'},.15);
    enter('ok',.37,{y:0},.025);
    enter('result',.68);
  }],
  'quota-week':[()=>checkDay(true),build(['b',.21],['a',.39],['result',.72])],
  'quota-friday':[fridayWait,ctx=>{
    ctx.trace('arrow',.31,.18);
    pop(ctx,['date',.49,{x:-15}],['result',.73]);
  }],
  'quota-quiz':[quiz,build(['row1',.18],['row0',.36],['options',.66])],
  'quota-both':[both,build(['row0',.01],['row1',.16],['row2',.61],['result',.8])],
  'quota-rule':[shortcut,ctx=>{
    ['00','11','20','21'].forEach((suffix,i)=>ctx.trace('circle'+suffix,.04+i*.092,.082));
    for(let i=0;i<3;i++) ctx.enter('answer'+i,.41+.103*i,{x:-16});
    ctx.enter('result',.76);
  }],
  'quota-context':[context,({timeline,find,enter})=>{
    timeline.to(find('chat'),{y:-14,opacity:0,duration:.09},.32);
    enter('empty',.42);
    enter('account',.61);
    enter('result',.8);
  }],
  'quota-plans':[plans,build(['pro',.26],['note',.62],['result',.78])],
  'quota-claude':[claude,build(['session',.26],['week',.57],['result',.79])],
};
