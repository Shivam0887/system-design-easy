import { ink, blue, cream, violet, amber, coral, green, mint, shade, box, dot, group, path, label, repeat } from './illustration-kit.js';
import { cue, heading, strip, result, codeLine } from './short-motion.js';
import { book, coast, envelope, home, laptop, layers, phone, postcard, receipt, requestLine, reveal, router, sail, send, server, slab } from './internet-props.js';

function opener() {
  return heading('Where is this photo?', 'How the Internet Works   ·   Part 1') +
    postcard(45,145,1,true) +
    cue('link',strip(240,556,368,'example.com/coast',blue,24)) +
    cue('mouse',path('M378 627l-18-62 56 32-23 4 11 21-11 5-11-21Z',cream)) +
    cue('click',dot(360,565,46,'none',green));
}

function library() {
  return heading('A photo at the library') +
    group(240,239,slab(10,10,14,'slab')+box(-96,-98,192,91,blue,3) +
      repeat(5,i=>group(-78+i*39,-95,box(-9,0,18,84,cream,2)+box(-12,79,24,8,amber,1))) +
      path('M-117-98L0-159 117-98Z',amber) + dot(0,-120,13,cream) +
      box(-112,-101,224,12,cream,3) + label(0,24,'City library',19)) +
    cue('letter',envelope(240,432,1.05)) +
    cue('question',strip(240,449,236,'To the library?',amber,20)) +
    result('Which street? Which building?',coral);
}

function addresses() {
  return heading('What goes on the letter?') +
    box(28,132,424,344,cream,13) + cue('item0',group(0,0,
      path('M63 290H415','none',shade) + label(61,339,'To',18,'start') +
      label(108,339,'City library',24,'start') + label(108,381,'8 Ocean Road',22,'start'))) +
    cue('item1',group(0,0,coast(309,160,.31)+
      strip(240,470,348,'Please send the lighthouse photo.',blue,19))) +
    cue('item2',label(61,187,'From',18,'start')+label(61,227,'12 Beach Lane',23,'start')) +
    result('Where should the reply go?',amber);
}

function hotel() {
  return heading('Checking in', 'Which room is yours?') +
    group(240,226,repeat(3,i=>group(-142+i*142,0,
      box(-49,-88,98,182,i===1?amber:cream,6) +
      box(-31,-62,62,43,i===1?mint:blue,7)+label(0,-32,11+i,24)+dot(30,19,6,amber))) +
      path('M-212 95h424','none',ink,3)) +
    cue('desk',group(240,463,box(-183,-59,366,98,amber,9)+box(-197,-76,394,23,cream,6) +
      label(0,5,'Reception',25)+path('M-157-78a24 24 0 0 1 48 0Z',mint)+dot(-133,-106,5,amber))) +
    cue('key',group(321,379,dot(0,0,21,cream) + dot(0,0,11,amber) +
      path('M-3 20V81h23V69H9V56h11V43H8V20Z',amber) +
      strip(-59,38,72,'12',mint,23))) +
    result('A room is yours for a while.',blue);
}

function lease() {
  return heading('Borrow a local address', 'DHCP   ·   Your router lends the address.') +
    laptop(94,185,.7) + router(390,186,.76) +
    label(94,245,'Laptop',20)+label(390,245,'Router',20) +
    path('M67 270V544M413 270V544','none',shade,2.5) +
    ['Discover · Anyone?','Offer · Try .12','Request · I’ll take .12','ACK · It’s yours'].map((s,i)=>
      group(0,301+i*72,requestLine('hop'+i,i%2?'M413 0H67':'M67 0H413',ink) +
        cue('item'+i,strip(240,0,246,s,i%2?amber:blue,19) +
          path(i%2?'M79-10L67 0l12 10':'M401-10l12 10-12 10','none',ink,3)))).join('') +
    result('The address is leased to you.');
}

function url() {
  return heading('What did you just tap?') +
    group(29,110,box(0,0,422,66,cream,12)+codeLine(18,41,'https://example.com/coast',24)) +
    [['https://','Use a secure connection',mint],['example.com','Find this host',blue],['/coast','Ask for this page',amber]].map(([chunk,meaning,fill],i)=>
      cue('item'+i,group(33,204+i*121,box(0,0,414,101,fill,12)+codeLine(21,40,chunk,24)+label(21,78,meaning,21,'start')))).join('') +
    result('Which part needs an IP address?',blue);
}

function cache() {
  return heading('Do we need to go online?', 'The browser looks for a saved response.') +
    laptop(240,239,1.15) +
    cue('drawer',group(240,438,
      path('M-156-85h312l35 66H-191Z',shade) +
      repeat(3,i=>box(-143+i*11,-93+i*24,282,53,i===1?blue:cream,7)) +
      box(-191,-19,382,97,amber,10)+strip(0,30,174,'Page cache',cream))) +
    cue('glass',group(325,369,dot(0,0,42,cream)+dot(0,0,34,blue)+
      path('M31 31l45 45','none',ink,12)+path('M-13-13l26 26m0-26-26 26','none',ink,4))) +
    result('No saved copy of /coast.',coral);
}

function dns() {
  return heading('A directory for names', 'DNS   ·   Domain Name System') +
    cue('item0',strip(240,160,356,'example.com/coast',cream,22)) +
    cue('item1',path('M280 169l66-14','none','var(--iso-coral-stroke)',4) +
      strip(240,249,267,'example.com',blue,23)) +
    book(240,398,1.35) +
    cue('item2',label(240,546,'Which IP address?',24)) +
    result('The path stays in the browser.',blue);
}

function arp() {
  return heading('How do I reach the router?', 'ARP   ·   Local IPv4 lookup') +
    group(0,0,laptop(240,187,.81) + label(240,250,'Who has 192.168.1.1?',22)) +
    [102,377].map((x,i)=>requestLine('ask'+i,'M240 273L'+x+' 365',ink)).join('') +
    phone(102,440,.76)+router(377,437,.81) +
    label(102,503,'Phone',19)+label(377,503,'Router',19) +
    cue('answer',strip(240,559,391,'192.168.1.1   →   02:AC:00:00:00:01',mint,19)) +
    cue('result',label(240,630,'Save this local MAC address.',20));
}

function directory() {
  return heading('Who knows example.com?', 'The resolver asks three directories.') +
    path('M86 155v390','none',shade,3) +
    [['Root','Ask the .com servers','orange'],['.com','Ask the site’s name servers','blue'],['Authoritative DNS','Answer for example.com','green']].map(([title,detail,color],i)=>
      cue('item'+i,group(86,199+i*145,slab(3.8,3.8,28,color) + label(0,-8,i+1,23) +
        label(78,-15,title,22,'start',800)+label(78,18,detail,18,'start',530)))).join('') +
    result('Each referral narrows the search.');
}

function dnsAnswer() {
  return heading('The address comes back', 'Example DNS answer') +
    cue('item0',strip(240,170,302,'example.com',blue,24)) +
    cue('item1',group(34,244,box(0,0,412,138,cream,13) +
      label(77,41,'Type',18)+label(263,41,'IPv4 address',18) +
      path('M0 59H412 M156 0V138','none',shade,2) +
      label(77,110,'A',25)+label(278,110,'203.0.113.80',24))) +
    cue('item2',group(0,0,laptop(240,488,.86)+label(240,558,'Saved for a limited time',19))) +
    result('An address. Still no photo.',amber);
}

function syn() {
  return heading('The first packet', 'TCP   ·   A request to connect') +
    laptop(109,197,.71)+server(372,198,.68)+
    requestLine('travel','M165 170H315') +
    cue('packet',group(30,293,box(0,0,420,235,cream,15) +
      strip(210,2,158,'SYN',blue,24)+
      label(25,76,'From',19,'start')+label(396,76,'192.168.1.12',22,'end')+
      label(25,124,'To',19,'start')+label(396,124,'203.0.113.80',22,'end')+
      cue('ports',strip(210,187,368,'Port 51000   →   Port 443',violet,21)))) +
    result('Can we talk?',blue);
}

function nat(reply = false) {
  return heading(reply?'Which device gets the reply?':'A new return address', 'NAT   ·   One TCP connection') +
    router(240,318,1.06) +
    cue('inside',group(0,0, label(240,137,'Laptop on the home network',19) +
      strip(240,186,323,'192.168.1.12  ·  51000',blue,22))) +
    cue('outside',group(0,0,strip(240,433,323,'198.51.100.7  ·  40001',amber,22)+
      label(240,498,'Public address and port',19))) +
    requestLine('swap',reply?'M403 433q35 0 35-36V220q0-34-35-34':'M403 186q35 0 35 34v177q0 36-35 36') +
    cue('result',strip(240,591,413,reply?'40001 maps back to the laptop.':'Save this mapping for the reply.',mint));
}

function share() {
  return heading('Same IP. Different ports.', 'Two connections to the same site') +
    laptop(123,198,.79)+phone(354,188,.82) +
    label(123,259,'Laptop   ·   .12',19)+ label(354,259,'Phone   ·   .13',19)+
    cue('left',strip(123,327,180,'40001',blue,24)) +
    cue('right',strip(354,327,180,'40002',violet,24)) +
    path('M123 352v36h231v-36M240 388v39','none',ink,2) +
    router(240,481,.74)+label(240,547,'198.51.100.7',24) +
    requestLine('back','M240 425V388H123V355') +
    result('Reply to 40001  →  laptop',blue);
}

function ipv6() {
  return heading('Why share an address?', 'A bigger address space changes things.') +
    cue('item0',group(0,0,strip(240,169,318,'IPv4    ·    32 bits',amber,24) +
      repeat(32,i=>box(52+(i%16)*24,220+Math.floor(i/16)*16,18,11,amber,2,ink)))) +
    cue('item1',group(0,0,strip(240,340,318,'IPv6    ·    128 bits',mint,24) +
      repeat(128,i=>box(52+(i%16)*24,393+Math.floor(i/16)*16,18,11,mint,2,ink)))) +
    result('More bits, far more addresses.');
}

function equipment() {
  const jobs = [
    [router(0,0,.84),'Access point','Joins Wi-Fi devices'],
    [slab(4.8,5.3,27,'blue')+repeat(4,i=>box(-49+12*i,-17+6*i,8,9,'#45443d',1,'#34302b')),'Switch','Forwards local frames'],
    [slab(4.8,5.3,27,'green')+path('M-28-27h56l-8-6m8 6-8 6M0-43v32l-6-6m6 6 6-6','none','#353134',3),'Router','Connects networks'],
  ];
  return heading('Inside the home gateway','A single box can have three jobs.') +
    path('M108 221V477','none',shade,3) +
    jobs.map(([icon,title,detail],i)=>cue('item'+i,group(108,200+i*150,
      icon + label(100,-16,title,24,'start',800) + label(100,16,detail,19,'start',550)))).join('') +
    result('The router sends our packet out.');
}

function cable() {
  return heading('Across an ocean', 'One possible route between networks') +
    group(0,0,box(26,248,428,281,'#acd9e2',12,'none') +
      path('M26 252L57 230l40 12 43 112 18 20 35 118 72 7 34-49 28-21 30-106 55-70 42-4v282H26Z','#cfb695','#574c43',2) +
      repeat(4,i=>path('M'+(153+i*41)+' 271q8-7 16 0t16 0','none','#fff6df',3)) +
      group(245,241,path('M-35 0h70L20 15h-38Z',cream)+box(-13,-20,31,18,coral,2)+path('M-5-20v-20h17l-17 7',amber))) +
    home(78,204,.62) + server(397,210,.61) +
    cue('exchange',strip(220,143,184,'Exchange',violet,20)) +
    path('M68 230Q121 268 146 389T238 473Q305 454 326 368T409 238','none','#414d53',11) +
    requestLine('light','M68 230Q121 268 146 389T238 473Q305 454 326 368T409 238','#ffda76') +
    cue('caption',label(234,353,'Fiber cable',21)+path('M235 369v75l-7-7m7 7 7-7','none',ink,2)) +
    result('Data travels as pulses of light.');
}

function route() {
  return heading('Which way from here?', 'Destination   ·   203.0.113.80') +
    router(240,199,.84)+
    cue('row',group(31,263,box(0,0,418,150,cream,12) +
      label(28,34,'Destination range',18,'start')+label(326,34,'Next hop',18) +
      box(9,48,400,41,mint,7,'none') + codeLine(26,76,'203.0.113.0/24',20) +
      label(326,77,'East',20)+codeLine(26,125,'Default',20)+label(326,125,'West',20))) +
    path('M240 413L102 462M240 413L378 462','none',shade,3) +
    requestLine('east','M240 413L378 462') +
    group(102,510,slab(4,4,25,'slab') +label(0,55,'West',19)) +
    group(378,510,slab(4,4,25,'green')+label(0,55,'East',19)) +
    result('The specific route wins.');
}

function loop() {
  return heading('What if the route loops?', 'IPv4   ·   Time to live (TTL)') +
    router(108,246,.84) + router(372,246,.84) +
    label(108,323,'Router A',20) + label(372,323,'Router B',20) +
    requestLine('round','M158 201Q240 78 322 201Q240 355 158 201Q240 78 322 201') +
    repeat(4,i=>cue('item'+i, group(75+i*110,433, dot(0,0,39,i===3?coral:blue) +
      label(0,11,3-i,32)+ (i<3?path('M43 0h22l-8-7m8 7-8 7','none',ink,2.5):'')))) +
    cue('drop',label(240,536,'No hops left',23)) +
    result('Drop this packet.',coral);
}

function arrive() {
  return heading('We found the website', 'How the Internet Works   ·   Part 1') +
    server(240,278,1.36) +
    cue('hello',strip(240,375,301,'SYN   ·   Can we talk?',blue,23)) +
    cue('count',label(240,469,'Photo bytes sent',21) + label(240,549,0,68)) +
    result('Part 2   ·   Getting the photo back',amber);
}

export const networkShots = {
  'net-coast': [opener, controls => {
    sail(controls);
    controls.enter('link',.2);
    controls.enter('mouse',.39,{x:60,y:30},.14);
    controls.pulse('click',.54);
  }],
  'net-post': [library, ({enter}) => {
    enter('letter',.14,{x:-77,rotation:-8},.19);
    enter('question',.42);
    enter('result',.75);
  }],
  'net-addresses': [addresses,reveal(.03,.28,.56)],
  'net-hotel': [hotel, ({enter})=>{
    enter('desk',.17);
    enter('key',.5,{x:-87,y:24,rotation:-25},.18);
    enter('result',.83);
  }],
  'net-lease': [lease, ({enter,trace})=>{
    [.12,.3,.49,.67].forEach((t,i)=>{
      send(trace,'hop'+i,t,.12);
      enter('item'+i,t+.07,{y:0});
    });
    enter('result',.85);
  }],
  'net-settings': [()=>receipt('Your network settings','Example home network',[
    ['Laptop address','192.168.1.12',blue],['Default gateway','192.168.1.1',amber],['DNS forwarder','192.168.1.1',violet],
  ],'One router can do both jobs.'),reveal(.08,.32,.6)],
  'net-url': [url,reveal(.13,.37,.61)],
  'net-cache': [cache, ({enter,find,timeline})=>{
    enter('drawer',.2,{y:-44},.14);
    enter('glass',.38,{x:-183},.3);
    timeline.to(find('glass'),{x:-34,duration:.1},.69);
    enter('result',.8);
  }],
  'net-dns': [dns,reveal(.05,.29,.58)],
  'net-arp': [arp, ({enter,trace})=>{
    send(trace,'ask0',.28,.22);
    send(trace,'ask1',.28,.22);
    enter('answer',.63);
    enter('result',.81);
  }],
  'net-directory': [directory,reveal(.1,.35,.6)],
  'net-answer': [dnsAnswer,reveal(.02,.21,.53)],
  'net-syn': [syn, ({enter,trace})=>{
    enter('packet',.1);
    send(trace,'travel',.27,.25);
    enter('ports',.53);
    enter('result',.78);
  }],
  'net-wrap': [()=>layers(false),reveal(.13,.37,.59)],
  'net-nat': [()=>nat(false),({enter,trace})=>{
    enter('inside',.03);send(trace,'swap',.22,.21);
    enter('outside',.42);enter('result',.7);
  }],
  'net-share': [share,({enter,trace})=>{
    enter('left',.25);enter('right',.35);
    send(trace,'back',.55,.21);enter('result',.76);
  }],
  'net-ipv6': [ipv6,reveal(.08,.43)],
  'net-equipment': [equipment,reveal(.12,.36,.61)],
  'net-cable': [cable,({enter,trace})=>{
    enter('exchange',.05);
    send(trace,'light',.3,.48);
    enter('caption',.54);enter('result',.81);
  }],
  'net-route': [route,({enter,trace})=>{
    enter('row',.18);
    send(trace,'east',.52,.23);enter('result',.76);
  }],
  'net-loop': [loop,({enter,trace})=>{
    send(trace,'round',.05,.65);
    for(let i=0;i<4;i++)enter('item'+i,.05+i*.21);
    enter('drop',.73);enter('result',.84);
  }],
  'net-arrive': [arrive,({enter})=>{
    enter('hello',.14,{y:43});enter('count',.43);enter('result',.76);
  }],
  'web-home': [()=>nat(true),({enter,trace})=>{
    enter('outside',.06);send(trace,'swap',.36,.27);
    enter('inside',.62);enter('result',.8);
  }],
};
