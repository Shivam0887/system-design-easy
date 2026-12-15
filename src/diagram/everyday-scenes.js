import { ink, cream, shade, mint, green, amber, coral, box, dot, path, group, ease, label, title, repeat } from './illustration-kit.js';

function checks(t) {
  const count=Math.min(3,Math.floor(t*4.3));
  return title('Who answers the checks?')+
    label(240,95,'Example rule · three checks in a row',18)+
    repeat(3,i=>{
      const y=175+104*i;
      const good=i!==1;
      return label(32,y+7,'Server '+'ABC'[i],19,'start')+
        repeat(3,j=>{
          const done=j<count;
          return group(192+j*99,y,dot(0,0,26,done?(good?mint:coral):cream)+
            (done?path(good?'M-11 0l7 8L12-9':'M-9-9 9 9M9-9-9 9','none',ink,3):dot(0,0,3,shade)));
        });
    })+box(38,453,404,57,count===3?mint:cream,12)+
    label(240,489,count===3?'Only A and C take new requests':'Waiting for the next check…',19);
}
function capacity(t) {
  const n=90+Math.round(ease(t,.52,.78)*30);
  const per=Math.min(50,n/2);
  return title('Can two servers keep up?')+
    label(240,138,n+' requests / second',30)+path('M56 180h368','none',shade,10)+
    dot(56+(n-80)*9.2,180,13,amber)+
    repeat(2,i=>{
      const x=140+i*200;
      return group(x,315,dot(0,0,77,cream)+
        `<circle r="64" fill="none" stroke="${green}" stroke-width="11" stroke-dasharray="${402*per/50} 403" transform="rotate(-90)"/>`+
        label(0,-10,'Server '+(i?'C':'A'),17)+label(0,24,per+' / 50',23));
    })+box(45,451,390,60,n>100?coral:mint)+
    label(240,488,n>100?(n-100)+' extra requests every second':(100-n)+' requests per second to spare',20);
}
export const everydayScenes = {
  'score-checks': checks, 'score-capacity': capacity,
};
