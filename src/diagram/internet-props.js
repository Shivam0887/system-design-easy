import { renderDevice, renderHouse, buildPrismGeo, renderFloorShadow, renderPrismFaces } from './shapes.js';
import { ink, blue, cream, violet, amber, coral, green, mint, shade, box, dot, path, group, label, repeat } from './illustration-kit.js';
import { cue, heading, strip, result } from './short-motion.js';

// A postcard, a real packet and a return address keep the same colours in
// both recordings. The landscape stays in daylight in either studio theme.
export function coast(x, y, scale = 1, animate = false) {
  const detail = (name, svg) => animate ? cue(name, svg) : svg;
  const stone = '#333539';
  const gull = path('M0 4q8-9 17 0Q25-7 34-4','none',stone,2.3);
  const view = box(0,0,360,268,'#b7dced',9,stone) +
    dot(80,76,42,'#ffda91',stone) +
    path('M12 120l43-22 28 8 47-25 62 35 21 22H12Z','#92b9bc','none') +
    path('M1 124h358v135q0 8-8 8H9q-8 0-8-8Z','#6baab8','none') +
    path('M1 124H359','none',stone,2) +
    detail('waves',repeat(5,i=>path('M'+(22+i*7)+' '+(142+21*i)+'q10-5 22 0t22 0m14 0q11-5 21 0t21 0','none','#e4f2ed',2.6))) +
    path('M93 257l42-38 20-3 25-41 37-15 9-23 38-10 33 4 16 15 46-5v117q0 8-8 8H86Z','#747982',stone) +
    path('M137 218l44-42 31 1-24 36-34 5-11 29-40 19H86Z M227 140l34 4-42 105-44 17 30-55Z','#afaaa1',stone) +
    path('M173 181l48-37 21-20 58-1 18 16 41-4v34l-48-4-33-9-45 18Z','#a6c582',stone) +
    path('M228 152l12-93h32l12 93q-26 11-56 0Z','#fff3cf',stone) +
    path('M236 86l38-7 3 21-45 8ZM230 127l49-9 3 20-54 10Z','#dd7757',stone) +
    box(242,39,28,22,'#ffce7d',2,stone) +
    path('M233 39l23-16 23 16Z M230 58h52v7h-52Z','#bd644f',stone) +
    path('M256 23V12M249 40v17M263 40v17M234 56v-8h7m31 0h6v9','none',stone,2.1) +
    path('M248 157v-16q8-11 16 0v16Z','#424e56',stone) +
    detail('birds',group(132,39,gull)+group(174,59,gull,.66)) +
    detail('boat',group(58,177,path('M-19 0h38l-8 10H-10Z','#ea9167',stone) +
      path('M0-36V-3h-17Z M4-26V-3h12Z','#fff4cd',stone)));
  return group(x,y,view,scale);
}

export function postcard(x,y,size=1,moving=false) {
  return group(x,y, box(6,8,390,335,shade,14,'none') + box(0,0,390,335,cream,14) +
    coast(15,15,1,moving) + label(195,318,'The lighthouse at sunset',20),size);
}

export function sail({timeline,find}) {
  timeline.fromTo(find('boat'), {x:0}, {x:36,duration:1,ease:'sine.inOut'},0)
    .fromTo(find('birds'), {x:-17,y:10}, {x:17,y:-4,duration:1,ease:'sine.inOut'},0)
    .to(find('waves'), {x:9,duration:.25,repeat:3,yoyo:true,ease:'sine.inOut'},0);
}

export function laptop(x,y,scale=1) {
  const {body}=renderDevice({x:0,y:0,w:6.6,d:5.6,form:'laptop',screen:'browser'});
  return group(x,y,'<g stroke="none">'+body+'</g>',scale);
}

export function phone(x,y,scale=1) {
  const {body}=renderDevice({x:0,y:0,w:4,d:4,form:'phone'});
  return group(x,y,'<g stroke="none">'+body+'</g>',scale);
}

export function home(x,y,scale=1) {
  return group(x,y,'<g stroke="none">'+renderHouse({x:0,y:0,s:5.2,h:39,color:'orange'}).body+'</g>',scale);
}

export function slab(width,depth,h,color) {
  const geo=buildPrismGeo({x0:-width/2,x1:width/2,y0:-depth/2,y1:depth/2,h,radius:6});
  return '<g stroke="none">'+renderFloorShadow(geo,h)+renderPrismFaces(geo,color)+'</g>';
}

export function router(x,y,scale=1) {
  return group(x,y,slab(5,6,28,'orange')+
    path('M-42-29l-7-52 M42-29l7-52','none','#363638',6) +
    path('M-22-34q22-17 44 0m-36 6q14-11 28 0m-21 6q7-6 14 0','none','#363638',3) +
    repeat(4,i=>dot(15+i*10,14-i*5,3.5,i?'#a6e699':'#fff5cb','#363638')),scale);
}

export function server(x,y,scale=1) {
  return group(x,y,repeat(3,i=>group(0,-i*26,slab(4.5,5.5,24,'green')+
    `<g transform="matrix(1 .5 0 1 -62 -19)">
    ${box(1,0,45,12,'#374446',3,'#343133')}
    ${repeat(4,n=>path('M'+(9+n*6)+' 4v4','none','#adced0',2))}
    ${dot(39,6,3,'#cff597','none')}</g>`)),scale);
}

export function book(x,y,scale=1) {
  return group(x,y,box(-105,-62,210,136,amber,9) +
    path('M-98-72Q-41-89 0-63Q41-89 98-72V59Q39 44 0 69Q-38 44-98 59Z',cream) +
    path('M0-63V69') +
    [-1,1].map(dir=>group(dir*49,0,repeat(6,i=>path('M-31 '+(-44+i*15)+'h62','none',i===0?ink:shade,3)))).join(''),scale);
}

export function envelope(x,y,scale=1) {
  return group(x,y,box(-164,-91,328,182,cream,10) +
    path('M-158 84l117-99m199 99L41-15','none',shade,2.6) +
    path('M-161-86L-9 20q9 6 18 0L161-86','none',ink,2.5) +
    box(92,-76,54,67,blue,4) + group(96,-58,coast(0,0,.127)) +
    dot(0,23,23,coral) + path('M-10 24l7 7 14-17','none',ink,3),scale);
}

export function requestLine(name,d,color=green) {
  return cue(name,path(d,'none',color,3.3)) + cue(name+'-dot',dot(0,0,10,amber));
}

export function send(trace,name,start,length) {
  trace(name,start,length,name+'-dot',true);
}

// A reusable cue sequence for lines in a lookup, a receipt or a packet.
export function reveal(...times) {
  return ({enter}) => {
    times.forEach((time,i)=>enter('item'+i,time,{x:-22},.1));
    enter('result',.81);
  };
}

export function receipt(title,sub,rows,answer) {
  return heading(title,sub) +
    group(37,147,box(5,7,406,370,shade,13,'none') + box(0,0,406,370,cream,13) +
      repeat(19,i=>dot(22+20*i,22,4,shade,'none')) +
      rows.map(([key,value,tone],i)=>cue('item'+i,
        group(0,91+110*i,
          box(16,-40,374,87,tone,10,'none') +
          label(36,-10,key,18,'start',550) + label(36,25,value,23,'start',750)))).join('')) +
    result(answer);
}

export function layers(web) {
  const rows=web ?
    [['Application','HTTPS request','purple'],['Transport','TCP byte stream','blue'],['Internet','IP destination','green'],['Link','Wi-Fi frame','orange']] :
    [['TCP segment','Port 443  ·  SYN','blue'],['IP packet','203.0.113.80','green'],['Local frame','Next stop · Router','orange']];
  return heading(web?'Four jobs, one request':'Wrap the first hello',web?'Follow the request down the stack.':'Each layer adds delivery information.') +
    rows.map(([name,detail,color],i)=>cue('item'+i,group(112,(web?181:192)+i*(web?106:140),
      slab(4.8,5.3,26,color) +
      group(0,-27,[
        path('M-19-9h38V9h-38Z M-19-9L0 3 19-9','none','#3f3634',2.6),
        path('M-21-6h40l-6-6m6 6-6 6M21 7h-40l6-6m-6 6 6 6','none','#3f3634',2.6),
        dot(0,0,14,'none','#3f3634')+path('M-14 0h28M0-14Q-15 0 0 14Q15 0 0-14','none','#3f3634',2),
        path('M-21-5q21-18 42 0m-35 5q14-12 28 0m-21 5q7-6 14 0','none','#3f3634',3)+dot(0,10,2,'#3f3634','#3f3634'),
      ][web?i:i+1]) +
      label(98,-10,name,23,'start',800)+ label(98,22,detail,19,'start',550)))).join('') +
    result(web?'The site unwraps these layers.':'Routers replace the local frame.',violet);
}

export function endpointPair() {
  return laptop(97,189,.73)+server(385,190,.68)+label(97,253,'Laptop',20)+label(385,253,'Server',20);
}

export function transfer(i,y,right,text,color) {
  const d=right?'M81 0H397':'M397 0H81';
  return group(0,y,requestLine('send'+i,d,ink) +
    cue('item'+i, path(right?'M385-10l12 10-12 10':'M93-10L81 0l12 10','none',ink,3) +
      strip(240,0,255,text,color,19)));
}

export function sequence({enter,trace}) {
  [0,.26,.51].forEach((t,i)=>{
    send(trace,'send'+i,t,.18);
    enter('item'+i,t+.13,{y:0});
  });
  enter('result',.8);
}
