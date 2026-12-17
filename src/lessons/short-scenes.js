// Coordinates are laid out on a portrait grid, then projected into the studio's
// isometric world. The same figures, links and packets render in every format.
function at(column, row, item) {
  const u = column * 154 / 14;
  const v = row * 150 / 7;
  return { ...item, x: (u + v) / 2, y: (u - v) / 2 };
}

function block(column, row, label, glyph, color, status, extra = {}) {
  return at(column, row, {
    type: 'block', s: 4.2, h: 37, label, glyph, color, pills: 'below',
    tags: status ? [{ text: status, tone: 'paper' }] : [], ...extra,
  });
}

function device(column, row, label, status) {
  return at(column, row, {
    type: 'device', form: 'phone', label, w: 4.6, d: 5, screen: 'photo',
    tags: status ? [{ text: status, tone: 'paper' }] : [],
  });
}

function storage(column, row, label, status) {
  return at(column, row, {
    type: 'db', r: 2.1, h: 43, color: 'purple', glyph: 'database', label,
    pills: 'below', tags: [{ text: status, tone: 'paper' }],
  });
}

function flow(path, kind = 'req', extra = {}) {
  return { path, kind, ...extra };
}

function scene(entities, journeys) {
  const links = {};
  const flows = journeys.map(({ path, kind, ...options }) => {
    const route = [];
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1], to = path[i], id = from + '-' + to;
      links[id] = { from, to, pts: [from, to], heads: options.bounce ? 'both' : 'end' };
      route.push(id);
    }
    return { route, kind, rate: .75, ...options };
  });
  return { entities, links, flows, portrait: {} };
}

const servers = ['a', 'b', 'c'];
function pool(targets, { down = false, phone = '', statuses = [], record, checks = false, fail = false, reply = false } = {}) {
  const entities = { gate: block(phone ? .68 : 0, .4, 'Load balancer', 'balancer', 'amber') };
  if (phone) entities.fan = device(-.68, .18, 'Your phone', phone);
  servers.forEach((id, i) => {
    const lost = down && id === 'b';
    entities[id] = block(i - 1, 1.75, 'Server ' + id.toUpperCase(), 'server', lost ? 'coral' : 'green',
      statuses[i] || (lost ? 'Offline' : 'Ready'), { dead: Number(lost) });
  });
  if (record) entities.record = storage(0, 2.92, 'Match record', record);
  const journeys = targets.map(id => flow([
    ...(phone && !checks ? ['fan'] : []), 'gate', id, ...(record ? ['record'] : []),
  ], checks ? 'ping' : 'req', { bounce: (checks && !(down && id === 'b')) || reply, fail: fail && id === 'b' }));
  return scene(entities, journeys);
}

function sharedRecord() {
  return scene({
    official: block(0, 0, 'Official', 'user', 'amber', 'Updates the score'),
    record: storage(0, 1.2, 'Match record', '1 – 1'),
    ...Object.fromEntries(servers.map((id,i)=>[id,block(i-1,2.5,'Server '+id.toUpperCase(),'server','green')])),
  }, [flow(['official','record'],'write'), ...servers.map(id=>flow(['record',id],'res'))]);
}

const laptop = (x, y, status) => ({
  ...device(x, y, 'Laptop', status), form: 'laptop', w: 5.7, screen: 'browser',
});
const gateway = (x, y, status) => block(x, y, 'Router', 'radio', 'amber', status);
const edge = (x, y, status) => block(x, y, 'CDN', 'server', 'green', status);

export const shortScenes = {
  'docker-engine': () => scene({
    cli: { ...laptop(0, 0, 'docker run'), label: 'Docker CLI' },
    daemon: block(0, 1.29, 'Docker daemon', 'settings', 'blue', 'Engine API'),
    runtime: block(0, 2.65, 'Runtime', 'server', 'green', 'Starts process'),
  }, [flow(['cli', 'daemon', 'runtime'], 'req', { rate: .6 })]),
  'docker-route': () => scene({
    cli: { ...laptop(0, 0, 'POST /events'), label: 'curl' },
    app: block(0, 1.42, 'Audit API', 'server', 'blue', '8080 → 3000'),
    log: block(0, 2.84, 'Event log', 'file', 'green', 'events.ndjson'),
  }, [flow(['cli', 'app', 'log'], 'write', { bounce: true, rate: .48 })]),
  'conc-route': () => scene({
    client: { ...laptop(0, 0, 'Team 42'), label: 'Dashboard' },
    api: block(0, 1.29, 'Node.js', 'server', 'green', 'HTTP server'),
    profile: block(-.82, 2.58, '/profile', 'user', 'orange', 'Team name'),
    usage: block(.82, 2.58, '/usage', 'clock', 'blue', 'Storage used'),
  }, [
    flow(['client', 'api']),
    // Show the dependencies here. Call timing belongs to the next two traces.
    flow(['api', 'profile'], 'req', { rate: 0 }),
    flow(['api', 'usage'], 'req', { rate: 0 }),
  ]),
  'wt-shared': () => scene({
    history: storage(0, 0, 'One repository', 'Shared commits'),
    draft: block(-.86, 1.42, 'app/', 'file', 'purple', 'queue'),
    fix: block(.86, 1.42, 'fix/', 'file', 'green', 'loop'),
    editor: { ...laptop(-.86, 2.78, 'Queue edits'), label: 'player.js' },
    preview: { ...laptop(.86, 2.78, 'Clean copy'), label: 'player.js' },
  }, [flow(['history', 'draft', 'editor'], 'write'), flow(['history', 'fix', 'preview'], 'res')]),
  'quota-account': () => scene({
    editor: { ...laptop(-.85, 0, 'Code editor'), label: 'IDE' },
    shell: { ...laptop(.85, 0, 'Terminal'), label: 'CLI' },
    account: block(0, 1.35, 'One account', 'user', 'amber', 'ChatGPT Plus'),
    short: block(-.84, 2.7, '5 hours', 'server', 'blue'),
    week: block(.84, 2.7, 'Weekly', 'server', 'purple'),
  }, [flow(['editor','account']), flow(['shell','account']),
      flow(['account','short'],'write'), flow(['account','week'],'write')]),
  'quota-roundtrip': () => scene({
    task: { ...laptop(0, 0, 'Fix this test'), label: 'Your prompt' },
    agent: block(0, 1.36, 'Coding agent', 'user', 'purple', 'Model + tools'),
    code: block(-.83, 2.72, 'Read a file', 'search', 'blue', 'cart.js'),
    test: block(.83, 2.72, 'Run a test', 'server', 'green', 'Failure log'),
  }, [flow(['task','agent']), flow(['agent','code'],'req',{bounce:true}),
      flow(['agent','test'],'write',{bounce:true})]),
  'net-wifi': () => scene({
    pc: laptop(-.65, 0, 'Joined Wi-Fi'),
    ap: block(.65, 1.24, 'Access point', 'radio', 'amber', 'Home Wi-Fi'),
    mobile: device(-.65, 2.6, 'Phone', 'Same network'),
  }, [flow(['pc','ap'],'ping',{bounce:true}), flow(['mobile','ap'],'ping',{bounce:true})]),
  'net-resolver': () => scene({
    pc: laptop(-.63, 0, 'example.com'),
    router: gateway(.63, 1.25, 'DNS forwarder'),
    dns: block(-.63, 2.6, 'Resolver', 'search', 'purple', 'Check saved answers'),
  }, [flow(['pc','router','dns'],'req',{rate:.42})]),
  'net-next': () => scene({
    pc: laptop(-.62, 0, '192.168.1.12'),
    router: gateway(.62, 1.3, '192.168.1.1'),
    site: block(-.62, 2.6, 'Website', 'server', 'green', '203.0.113.80'),
  }, [flow(['pc','router'],'req',{rate:.42})]),
  'net-peer': () => scene({
    home: at(0, 0, {type:'house', s:5, label:'Home', color:'orange'}),
    isp: block(0, 1.1, 'Provider', 'network', 'blue', 'Your network'),
    peer: block(-.8, 2.55, 'Peer', 'network', 'green', 'Direct exchange'),
    transit: block(.8, 2.55, 'Transit', 'network', 'purple', 'Paid onward route'),
  }, [flow(['home','isp','peer']), flow(['home','isp','transit'],'msg',{delay:.6})]),
  'web-recap': () => scene({
    pc: laptop(-.62, 0, 'Browser'),
    net: block(.62, 1.3, 'Internet','network','blue'),
    site: block(-.62, 2.6, 'Website', 'server', 'green', 'Hello received'),
  }, [flow(['pc','net','site'],'req',{rate:.4})]),
  'web-edge': () => scene({
    pc: laptop(-.62, 0, 'GET /coast'),
    edge: edge(.62, 1.25, 'Nearby server'),
    origin: block(-.62, 2.6, 'Origin','server','purple','Original site'),
  }, [flow(['pc','edge'],'req',{rate:.43})]),
  'web-hit': () => scene({
    pc: {...laptop(-.62, 0, 'Image reply'),screen:'photo'},
    edge: edge(.62, 1.25, 'Cached image'),
    origin: block(-.62, 2.6, 'Origin','server','purple','No new request'),
  }, [flow(['edge','pc'],'res',{rate:.44})]),
  'seat-requests': () => scene({
    mira: device(-.83, 0, 'Mira', 'Book B7'),
    dev: device(.83, 0, 'Dev', 'Book B7'),
    left: block(-.83, 1.25, 'App A', 'server', 'blue'),
    right: block(.83, 1.25, 'App B', 'server', 'amber'),
    bookings: storage(0, 2.72, 'Bookings', '7 PM  ·  Seat B7'),
  }, [
    flow(['mira', 'left', 'bookings'], 'req', { bounce: true, rate: .34 }),
    flow(['dev', 'right', 'bookings'], 'req', { bounce: true, rate: .34, delay: .05 }),
  ]),
  'score-route':()=>pool(['b'],{phone:'Refresh',reply:true}),
  'score-record':sharedRecord,
  'score-timeout':()=>pool(['b'],{phone:'Still waiting…',down:true,fail:true}),
  'score-checks':()=>pool(servers,{down:true,checks:true,fail:true,statuses:['Reply','No reply','Reply']}),
  'score-reply':()=>pool(['c'],{down:true,phone:'2 – 1',record:'North leads 2 – 1',reply:true}),
  'score-capacity':()=>pool(['a','c'],{down:true,phone:'90 refreshes/sec',statuses:['45 of 50','Offline','45 of 50']}),
};
