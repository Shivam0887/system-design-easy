import { ink, blue, cream, violet, amber, coral, green, mint, shade, box, database, dot, group, path, label, repeat } from './illustration-kit.js';
import { cue, heading, strip, result, codeLine } from './short-motion.js';
import { book, coast, endpointPair, envelope, laptop, layers, postcard, requestLine, reveal, sail, send, sequence, server, transfer } from './internet-props.js';

function puzzle() {
  return heading('What arrived first?', 'How the Internet Works   ·   Part 2') +
    box(43,150,394,302,cream,15) +
    repeat(3,i=>cue('piece'+i,group(54+126*i,165,
      `<svg width="120" height="270" viewBox="${120*i} 0 120 270" overflow="hidden">${coast(0,0)}</svg>`))) +
    cue('first',label(366,493,'First!',21) + path('M366 467v-24l-8 9m8-9 8 9','none',ink,3)) +
    cue('question',label(240,550,'The last piece arrived first.',22)) +
    result('Who puts it back in order?',blue);
}

function pages() {
  return heading('A book in the mail') +
    book(240,177,1.06) +
    repeat(3,i=>cue('page'+i,group(43+i*136,317,
      box(5,6,118,166,shade,7,'none')+box(0,0,118,166,i===1?amber:cream,7) +
      (i===1 ? label(59,86,'?',45) : repeat(6,j=>path('M18 '+(22+15*j)+'h81','none',shade,3))) +
      label(59,146,i+1,23)))) +
    cue('missing', label(240,547,'Page two is missing.',22)) +
    result('Page numbers reveal the gap.');
}

function tile(x,y,n,tone=blue) {
  return group(x,y,box(3,4,62,58,shade,8,'none') + box(0,0,62,58,tone,8) + label(31,38,n,23));
}

function bytes() {
  return heading('How do we number data?', 'TCP   ·   Transmission Control Protocol') +
    cue('item0', strip(240,160,331,'One byte   ·   8 bits',blue,22) +
      repeat(8,i=>group(65+i*50,240,box(-20,-25,40,50,cream,7)+label(0,8,'01001100'[i],23)))) +
    cue('item1',label(240,336,'Position in the byte stream',21)+
      repeat(5,i=>tile(49+80*i,375,i,i===2?coral:mint))) +
    cue('item2',path('M240 455v45 M232 466l8-11 8 11','none',ink,2.5)+
      label(240,538,'What if byte 2 is missing?',22)) +
    result('The numbers describe the order.');
}

function handshake() {
  return heading('The TCP handshake','An example with two starting numbers') +
    endpointPair()+path('M81 273v266M397 273v266','none',shade,3) +
    transfer(0,309,true,'SYN    ·    Start 100',blue) +
    transfer(1,411,false,'SYN 700    ·    ACK 101',mint) +
    transfer(2,513,true,'ACK 701',blue) +
    result('Both sides are ready.');
}

function identity() {
  return heading('Who picked up?','TCP connected. Who answered?') +
    laptop(240,215,.85) +
    path('M240 280v38H116v53M240 318h124v53','none',ink,3) +
    [116,364].map((x,i)=>cue('side'+i,group(x,446,server(0,0,.72) +
      dot(55,-52,21,i?coral:amber) + label(55,-45,'?',24) + label(0,78,i?'Someone else?':'example.com?',19)))).join('') +
    result('Check the website’s identity.',amber);
}

function certificate(valid) {
  return heading(valid?'A digital ID for the site':'A valid ID, wrong name', 'Browser expects example.com') +
    group(42,130,box(6,8,396,360,shade,14,'none')+box(0,0,396,360,cream,14) +
      box(13,13,370,334,'none',9,shade)+
      label(198,57,'TLS certificate',25,'middle',800) +
      cue('name',strip(198,115,323,valid?'example.com':'example.org',valid?mint:coral,24)) +
      cue('chain',label(198,184,'Issued by a trusted authority',19) +
        repeat(3,i=>path('M65 '+(219+i*27)+'h144','none',shade,4)) +
        group(287,261,path('M-20 19l-6 57L0 62l25 14-7-57Z',coral) +
          dot(0,0,45,amber)+dot(0,0,33,'none')+path('M-15 0l11 12 21-26','none',ink,4)))) +
    cue('proof',label(240,545,valid?'The server proves it holds the key.':'The names don’t match.',21)) +
    result(valid?'Identity check passed.':'Stop before sending the request.',valid?mint:coral);
}

function keys() {
  return heading('An encrypted connection', 'TLS   ·   Transport Layer Security') +
    endpointPair() +
    [96,385].map((x,i)=>cue('key'+i,group(x,300,
      dot(-23,0,16,amber)+dot(-23,0,7,cream)+path('M-7-4H41V8h-8v11h-9V8H13v11H4V8H-7Z',amber)))).join('') +
    cue('clear',strip(240,390,351,'GET /coast',cream,23)) +
    cue('closed',strip(240,390,351,'8f 23 a7 46 d0 91 …',violet,23)) +
    cue('tunnel',box(45,474,390,53,blue,26) + requestLine('travel','M67 501H410',ink)) +
    result('The page path is hidden in transit.');
}

function request() {
  return heading('Ask for the page', 'HTTP   ·   The message inside HTTPS') +
    envelope(240,227,.97) +
    cue('paper',group(34,322,box(0,0,412,204,cream,14)+label(26,43,'Browser request',22,'start') +
      cue('get',box(17,63,376,51,amber,8,'none')+codeLine(29,97,'GET /coast HTTP/1.1',23)) +
      cue('host',codeLine(29,159,'Host: example.com',22)))) +
    result('Send me the page at /coast.',blue);
}

function branch() {
  return heading('Can the branch answer?', 'CDN   ·   Content delivery network') +
    server(240,215,.86) + label(240,284,'Nearby server',21) +
    [119,361].map((x,i)=>cue('item'+i,
      path('M240 305v24H'+x+'v39l-7-8m7 8 7-8','none',ink,2.5) +
      strip(x,410,202,i?'Cache miss':'Fresh copy',i?amber:mint,21) +
      label(x,481,i?'Ask the origin':'Reply here',21))).join('') +
    cue('item2',path('M279 500q80 13 164 0','none','var(--iso-amber-stroke)',4)) +
    result('Our page needs the origin.',amber);
}

function proxy() {
  return heading('Who asks the origin?', 'The CDN acts as a reverse proxy.') +
    laptop(105,202,.81) + label(254,178,'Your browser',21,'start') +
    requestLine('client','M115 252Q120 327 304 327') +
    cue('proxy',server(367,345,.8) + label(367,412,'CDN',21)) +
    requestLine('forward','M312 371Q286 463 174 463') +
    cue('origin',server(104,491,.8) + label(104,555,'Origin',21)) +
    result('Two separate connections.',blue);
}

function origin() {
  return heading('Inside the origin','The site needs the photo record.') +
    strip(240,159,262,'Load balancer',amber,22) +
    path('M240 184v27H118v54M240 211h122v54','none',shade,3) +
    requestLine('pick','M240 184v27H118v54') +
    [118,362].map((x,i)=>server(x,336,.73)+label(x,400,i?'App B':'App A',21)).join('') +
    requestLine('read','M118 415v77h59') +
    database(240,522,.82) +
    cue('record',strip(377,496,141,'light.jpg',violet,19)) +
    requestLine('reply','M176 509H94v-94') +
    result('App A builds the HTML page.');
}

function html(follow) {
  return heading(follow?'Find the image file':'What did we get back?', 'Inside the decrypted response') +
    group(27,137,box(0,0,426,263,cream,15) +
      cue('ok',strip(213,49,367,'HTTP/1.1   200 OK',mint,22)) +
      codeLine(25,118,'Content-Type: text/html',21) +
      path('M24 141H402','none',shade) +
      cue('body',codeLine(25,181,'&lt;h1&gt;The coast&lt;/h1&gt;',21) +
        (follow?cue('mark',box(13,197,400,46,amber,8,'none')):'') +
        codeLine(25,228,'&lt;img src="/light.jpg"&gt;',21))) +
    (follow?cue('file',strip(240,489,375,'GET /light.jpg',blue,25)):
      cue('missing',label(240,490,'Where are the image bytes?',23))) +
    result(follow?'A second request on this connection.':'This reply contains the page markup.',follow?mint:amber);
}

// Relative offsets within a short stretch of the encrypted TCP byte stream.
// These are ranges of bytes, independent of image tiles and packet boundaries.
function reorder(mode) {
  const title = ['Arrival order','What is the laptop waiting for?','Fill the gap'][mode];
  return heading(title,'An example with 300 bytes') +
    group(0,0,server(392,190,.68) + label(392,250,'Server',19) + laptop(88,190,.69)+label(88,250,'Laptop',19)) +
    (mode===0 ?
      transfer(0,304,false,'First    ·    0–99',blue)+
      transfer(1,389,false,'Then    ·    200–299',violet) :
      mode===1 ?
        transfer(0,313,true,'ACK 100',amber) + cue('held',label(240,399,'Keep 200–299 for later.',20)) :
        transfer(0,310,false,'Resend    ·    100–199',mint)+
        transfer(1,396,true,'ACK 300',blue)) +
    label(240,461,'Byte positions at the laptop',19) +
    ['0–99','100–199','200–299'].map((range,i)=>
      group(95+i*145,516,
        (i===1?strip(0,0,135,'Gap',coral,19):'') +
        (i!==1 || mode===2 ? cue('bytes'+i,strip(0,0,135,range,[blue,mint,violet][i],20)) : ''))).join('') +
    result(['The middle hasn’t arrived.','Next byte needed   ·   100','All 300 bytes are in order.'][mode],mode===2?mint:amber);
}

function replay(mode) {
  return ({enter,trace})=>{
    const first = mode===0 ? .27 : .11;
    send(trace,'send0',first,.15);
    enter('item0',first+.07);
    if (mode===0) {
      enter('bytes0',.42);enter('bytes2',.67);
    }
    if (mode===1) enter('held',.58);
    else {
      if (mode===2) enter('bytes1',.34);
      send(trace,'send1',.51,.14);
      enter('item1',.59);
    }
    enter('result',.81);
  };
}

function pixels() {
  return heading('Turn bytes into pixels') +
    group(36,104,box(5,7,408,431,shade,16,'none')+box(0,0,408,431,cream,16)+
      box(13,16,382,45,blue,11,'none') +
      repeat(3,i=>dot(34+i*16,38,4.7,[coral,amber,mint][i])) +
      codeLine(96,45,'example.com/coast',19) +
      cue('title',label(24,111,'The coast',30,'start',800)) +
      cue('slot',box(24,137,360,268,shade,9)) +
      cue('picture',coast(24,137,1,true))) +
    result('The lighthouse is on your screen.');
}

function again() {
  return heading('Tap the link again', 'Both responses are still fresh.') +
    laptop(240,213,1.03) + label(240,311,'Browser cache',21) +
    cue('item0',group(121,409,box(-86,-67,172,134,cream,9) +
      codeLine(-48,-9,'&lt;h1&gt;',21) + codeLine(-48,31,'&lt;img&gt;',21)+label(0,110,'/coast',21))) +
    cue('item1',group(355,409,coast(-88,-67,.49)+label(0,110,'/light.jpg',21))) +
    result('No new request needed here.');
}

function quic() {
  return heading('Another way to connect', 'Same photo, different transport') +
    [['HTTP/1.1','TLS','TCP'],['HTTP/3','QUIC + TLS','UDP']].map((stack,i)=>
      cue('item'+i,group(128+i*224,0,stack.map((name,j)=>
        strip(0,196+j*97,192,name,[violet,mint,blue][j],22)).join('')+
        label(0,479,i?'Another option':'Our example',19)))).join('') +
    result('QUIC orders bytes per stream.');
}

function finale() {
  return heading('One tap, all the way home', 'How the Internet Works   ·   Part 2') +
    postcard(45,152,1,true) +
    cue('end', strip(240,574,389,'Find it. Ask for it. Bring it home.',mint,21));
}

export const websiteShots = {
  'web-puzzle': [puzzle,({enter})=>{
    enter('piece2',.01,{x:46,rotation:6},.16);
    enter('first',.15);
    enter('piece0',.31,{x:-52,rotation:-6},.14);
    enter('piece1',.49,{y:-66},.17);
    enter('question',.67);
    enter('result',.82);
  }],
  'web-pages': [pages,({enter})=>{
    enter('page0',.1,{y:-37,rotation:-8});
    enter('page2',.37,{y:-37,rotation:8});
    enter('page1',.57);
    enter('missing',.69);
    enter('result',.83);
  }],
  'web-bytes': [bytes,reveal(.21,.45,.63)],
  'web-handshake': [handshake,sequence],
  'web-identity': [identity,({enter})=>{
    enter('side0',.16);enter('side1',.42);enter('result',.75);
  }],
  'web-tls': [()=>certificate(true),({enter})=>{
    enter('name',.19);enter('chain',.39);enter('proof',.56);enter('result',.83);
  }],
  'web-warning': [()=>certificate(false),({enter})=>{
    enter('chain',.02);enter('name',.16,{x:44});enter('proof',.43);enter('result',.62);
  }],
  'web-keys': [keys,({enter,trace})=>{
    enter('key0',.12);enter('key1',.19);
    enter('clear',.3);enter('closed',.5,{y:0});
    enter('tunnel',.56);send(trace,'travel',.6,.23);enter('result',.82);
  }],
  'web-request': [request,({enter})=>{
    enter('paper',.09,{y:-63},.17);
    enter('get',.42);enter('host',.57);enter('result',.8);
  }],
  'web-layers': [()=>layers(true),reveal(.08,.3,.49,.68)],
  'web-cache': [branch,reveal(.14,.4,.6)],
  'web-proxy': [proxy,({enter,trace})=>{
    send(trace,'client',.08,.21);
    enter('proxy',.27);send(trace,'forward',.47,.21);
    enter('origin',.65);enter('result',.8);
  }],
  'web-origin': [origin,({enter,trace})=>{
    send(trace,'pick',.07,.23);
    send(trace,'read',.34,.16);
    enter('record',.5);
    send(trace,'reply',.61,.16);
    enter('result',.8);
  }],
  'web-html': [()=>html(false),({enter})=>{
    enter('ok',.07);enter('body',.31);enter('missing',.65);enter('result',.82);
  }],
  'web-src': [()=>html(true),({enter})=>{
    enter('mark',.1,{scaleX:0,transformOrigin:'0% 50%'},.17);
    enter('file',.46);enter('result',.76);
  }],
  'web-order': [()=>reorder(0),replay(0)],
  'web-ack': [()=>reorder(1),replay(1)],
  'web-resend': [()=>reorder(2),replay(2)],
  'web-pixels': [pixels,controls=>{
    sail(controls);
    controls.enter('title',.04);controls.enter('slot',.17);
    controls.enter('picture',.39,{y:0},.28);controls.enter('result',.76);
  }],
  'web-again': [again,reveal(.17,.41)],
  'web-quic': [quic,reveal(.07,.34)],
  'web-finale': [finale,controls=>{
    sail(controls);
    controls.enter('end',.56);
  }],
};
