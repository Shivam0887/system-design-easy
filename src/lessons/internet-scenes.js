// 2.5D Isometric Scene Definitions for all 18 Internet Lessons
// Every beat phase matches the exact timeline narration word-for-word,
// with generous inter-node spacing (>= 11 iso units) across all 6 recording formats.

const blk = (x, y, props = {}) => ({ type: 'block', x, y, color: 'blue', glyph: 'server', ...props });
const lb = (x, y, props = {}) => ({
  type: 'block',
  x,
  y,
  color: 'orange',
  glyph: 'balancer',
  label: ['Load', 'Balancer'],
  pills: 'below',
  ...props,
});
const dev = (x, y, props = {}) => ({ type: 'device', x, y, ...props });
const db = (x, y, props = {}) => ({ type: 'db', x, y, color: 'purple', glyph: 'database', ...props });
const house = (x, y, props = {}) => ({ type: 'house', x, y, ...props });
const crowd = (x0, y0, x1, y1, count, label, props = {}) => ({
  type: 'crowd',
  x0,
  y0,
  x1,
  y1,
  count,
  label,
  ...props,
});
const zone = (x0, y0, x1, y1, label, props = {}) => ({ type: 'zone', x0, y0, x1, y1, label, ...props });
const panel = (title, lines, opts = {}) => ({
  type: 'panel',
  x: 0,
  y: 0,
  z: 0,
  dx: 0,
  dy: 0,
  icon: opts.icon || 'sparkles',
  title,
  lines,
  ...opts,
});
const lnk = (from, to, pts, opts = {}) => ({ from, to, pts, heads: 'end', ...opts });

function mapBeats(phases, generators) {
  return phases.map((p, idx) => {
    const gen = generators[Math.min(idx, generators.length - 1)];
    return { ...p, scene: typeof gen === 'function' ? gen(idx) : gen };
  });
}

const BUILDERS = {
  // 1. Physical Letter Analogy -> Digital Addresses (3 beats)
  1(phases) {
    const ruleCard = panel(
      'Addressing Rule',
      [
        'To      42 Maple St  (Destination IP)',
        'From    12 Oak St    (Return IP)',
        '= Both needed for any two-way reply',
      ],
      { icon: 'mail' },
    );

    // Beat 0: Find the library's street address so you know where to write
    const beat0 = () => ({
      entities: {
        sender: house(-14, 2, { color: 'amber', label: 'Your Home', tags: [{ text: 'Knows name only', tone: 'amber' }] }),
        dir: blk(-1, -8, { s: 3.8, h: 36, color: 'purple', glyph: 'search', label: ['Address', 'Directory'], tags: [{ text: 'To: 42 Maple St', tone: 'green', icon: 'map' }] }),
        library: house(14, 2, { color: 'green', label: 'City Library', tags: [{ text: '42 Maple St', tone: 'green', icon: 'map' }] }),
        card: ruleCard,
      },
      links: {
        lLookup: lnk('sender', 'dir', ['sender', [-14, -8], 'dir'], { heads: 'both', label: 'look up street', style: 'dashed' }),
        lTarget: lnk('dir', 'library', ['dir', [14, -8], 'library'], { style: 'dashed', heads: 'end', label: '42 Maple St' }),
      },
      flows: [{ route: ['lLookup'], kind: 'ping', rate: 1.05, bounce: true }],
    });

    // Beat 1: Ask for the photo so the library knows what to send
    const beat1 = () => ({
      entities: {
        sender: house(-18, 0, { color: 'amber', label: 'Your Home', tags: [{ text: 'Request: Photo', tone: 'paper' }] }),
        po: blk(-6, 0, { s: 4.0, h: 40, color: 'blue', glyph: 'building', label: ['Post Office'] }),
        hub: blk(6, 0, { s: 4.2, h: 42, color: 'purple', glyph: 'waypoints', label: ['Sort Hub'] }),
        library: house(18, 0, { color: 'green', label: 'City Library', tags: [{ text: 'Reads: Send Photo', tone: 'violet' }] }),
        card: ruleCard,
      },
      links: {
        l1: lnk('sender', 'po', ['sender', 'po'], { label: 'To: 42 Maple' }),
        l2: lnk('po', 'hub', ['po', 'hub'], { label: 'request photo' }),
        l3: lnk('hub', 'library', ['hub', 'library'], { label: 'deliver request' }),
      },
      flows: [{ route: ['l1', 'l2', 'l3'], kind: 'write', rate: 1.0 }],
    });

    // Beat 2: Add your return address so the library knows where to reply
    const beat2 = () => ({
      entities: {
        sender: house(-18, 0, { color: 'amber', label: 'Your Home', tags: [{ text: 'From: 12 Oak St · Reply OK!', tone: 'green', icon: 'check' }] }),
        po: blk(-6, 0, { s: 4.0, h: 40, color: 'blue', glyph: 'building', label: ['Post Office'] }),
        hub: blk(6, 0, { s: 4.2, h: 42, color: 'purple', glyph: 'waypoints', label: ['Sort Hub'] }),
        library: house(18, 0, { color: 'green', label: 'City Library', tags: [{ text: 'Mails Copy -> 12 Oak', tone: 'green', icon: 'mail' }] }),
        card: panel(
          'Physical -> Digital Analogy',
          [
            '**Envelope** -> Data Packet',
            '**To Address** -> Website Destination IP',
            '**Return Address** -> Your Source IP (for Reply)',
          ],
          { icon: 'sparkles' },
        ),
      },
      links: {
        l1: lnk('sender', 'po', ['sender', 'po'], { heads: 'both', label: 'reply -> 12 Oak', labelTone: 'green' }),
        l2: lnk('po', 'hub', ['po', 'hub'], { heads: 'both' }),
        l3: lnk('hub', 'library', ['hub', 'library'], { heads: 'both', label: 'photo copy ->' }),
      },
      flows: [{ route: ['l1', 'l2', 'l3'], kind: 'res', reverse: true, rate: 1.05 }],
    });

    return {
      metrics: { analogy: 'Mail -> IP', rule: 'From + To', medium: 'Shared Relay' },
      legend: ['ping', ['write', 'request'], 'res'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 2. Network of Networks: ISP -> Paid Transit -> Direct Peering (3 beats)
  2(phases) {
    // Beat 0: Your provider carries traffic from home toward networks
    const beat0 = () => ({
      entities: {
        home: crowd(-19, -3.5, -14, 3.5, 6, 'Local Homes'),
        ispA: blk(-5, 0, { s: 4.4, h: 46, color: 'blue', glyph: 'network', label: ['Home ISP', 'AS7922'], tags: [{ text: 'Last-Mile Access', tone: 'violet' }] }),
        netB: blk(8, 0, { s: 4.2, h: 42, color: 'purple', glyph: 'waypoints', label: ['Other Networks'] }),
        srv: blk(20, 0, { s: 4.4, h: 48, color: 'green', glyph: 'server', label: ['Website'] }),
        card: panel(
          'Your Provider Hands Off Traffic',
          [
            '**Home ISP** collects home connections',
            '**Handoff**  Destination lives on another network',
          ],
          { icon: 'network' },
        ),
      },
      links: {
        u1: lnk('home', 'ispA', ['home', 'ispA'], { heads: 'both', label: 'last mile' }),
        u2: lnk('ispA', 'netB', ['ispA', 'netB'], { label: 'ISP handoff' }),
        u3: lnk('netB', 'srv', ['netB', 'srv'], { label: 'to website' }),
      },
      flows: [{ route: ['u1', 'u2', 'u3'], kind: 'req', rate: 1.05 }],
    });

    // Beat 1: A provider can pay a connected network for transit
    const beat1 = () => ({
      entities: {
        home: crowd(-19, -3.5, -14, 3.5, 6, 'Local Homes'),
        ispA: blk(-6, 0, { s: 4.2, h: 44, color: 'blue', glyph: 'network', label: ['Home ISP', 'AS7922'] }),
        core: blk(6, -9, { s: 4.8, h: 54, color: 'purple', glyph: 'globe', label: ['Tier 1 Core', 'AS174'], tags: [{ text: 'Paid Transit ($)', tone: 'amber', icon: 'dollar' }] }),
        ispB: blk(6, 7, { s: 4.2, h: 44, color: 'blue', glyph: 'network', label: ['Dest ISP', 'AS15169'] }),
        google: blk(19, 7, { s: 4.4, h: 50, color: 'green', glyph: 'server', label: ['Website'] }),
        card: panel(
          'Internet Hierarchy & Transit',
          [
            '**Tier 3**  Home ISP buys upstream routes',
            '**Tier 1**  Paid transit carries far destinations',
          ],
          { icon: 'network' },
        ),
      },
      links: {
        u1: lnk('home', 'ispA', ['home', 'ispA'], { heads: 'both' }),
        t1: lnk('ispA', 'core', ['ispA', [-6, -9], 'core'], { heads: 'both', label: 'paid transit ($)' }),
        t2: lnk('core', 'ispB', ['core', 'ispB'], { heads: 'both' }),
        d1: lnk('ispB', 'google', ['ispB', 'google'], { heads: 'both' }),
      },
      flows: [{ route: ['u1', 't1', 't2', 'd1'], kind: 'slow', rate: 0.95, bounce: true }],
    });

    // Beat 2: Networks agree to exchange traffic directly via peering
    const beat2 = () => ({
      entities: {
        home: crowd(-19, -3.5, -14, 3.5, 6, 'Local Homes'),
        ispA: blk(-6, 0, { s: 4.2, h: 44, color: 'blue', glyph: 'network', label: ['Home ISP', 'AS7922'] }),
        core: blk(6, -10, { s: 4.4, h: 46, color: 'purple', glyph: 'globe', label: ['Tier 1 Transit'], dim: 0.4 }),
        ixp: blk(6, 7, { s: 4.2, h: 38, color: 'orange', glyph: 'waypoints', label: ['Direct Peering'], tags: [{ text: 'Direct Agreement · Free', tone: 'green', icon: 'zap' }] }),
        google: blk(19, 7, { s: 4.4, h: 50, color: 'green', glyph: 'server', label: ['Website'], tags: [{ text: 'Faster Path', tone: 'green' }] }),
        card: panel(
          'Transit vs Direct Peering',
          [
            '! Paid Transit: costs $/Mbps via upstream',
            '= Direct Peering: networks trade directly',
          ],
          { icon: 'zap' },
        ),
      },
      links: {
        u1: lnk('home', 'ispA', ['home', 'ispA'], { heads: 'both' }),
        t1: lnk('ispA', 'core', ['ispA', [-6, -10], 'core'], { heads: 'both', style: 'off' }),
        t2: lnk('core', 'google', ['core', [19, -10], 'google'], { heads: 'both', style: 'off', label: 'bypassed' }),
        p1: lnk('ispA', 'ixp', ['ispA', [-6, 7], 'ixp'], { heads: 'both', label: 'direct peering', labelTone: 'green' }),
        p2: lnk('ixp', 'google', ['ixp', 'google'], { heads: 'both', label: 'direct hop', labelTone: 'green' }),
      },
      flows: [{ route: ['u1', 'p1', 'p2'], kind: 'req', rate: 1.35, bounce: true }],
    });

    return {
      metrics: { topology: 'Tiered Tree', peers: 'Direct Peering', backbone: 'AS Mesh' },
      legend: ['req', 'res', 'slow'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 3. Internet Exchange Points & Undersea Fiber (2 beats)
  3(phases) {
    // Beat 0: Networks meet at an internet exchange to hand off traffic directly
    const ixpExchange = () => ({
      entities: {
        z: zone(-7.5, -7.5, 7.5, 7.5, 'IXP SWITCH FABRIC'),
        ixp: blk(0, 0, { s: 4.4, h: 34, color: 'orange', glyph: 'network', label: ['IXP Switch'] }),
        isp: blk(-15, -7, { s: 4, h: 42, color: 'blue', glyph: 'home', label: ['Home ISP'] }),
        cf: blk(-15, 7, { s: 4, h: 42, color: 'amber', glyph: 'shield', label: ['Cloudflare'] }),
        yt: blk(15, -7, { s: 4, h: 42, color: 'coral', glyph: 'video', label: ['Video CDN'] }),
        gg: blk(15, 7, { s: 4, h: 42, color: 'green', glyph: 'globe', label: ['Website Host'] }),
        card: panel(
          'Internet Exchange Points (IXP)',
          [
            '**Shared Depot**  Networks plug into one switch',
            '**Direct Swap**   1 hop keeps local traffic fast',
          ],
          { icon: 'waypoints' },
        ),
      },
      links: {
        l1: lnk('isp', 'ixp', ['isp', [-5, -7], 'ixp'], { heads: 'both' }),
        l2: lnk('cf', 'ixp', ['cf', [-5, 7], 'ixp'], { heads: 'both' }),
        l3: lnk('ixp', 'yt', ['ixp', [5, -7], 'yt'], { heads: 'both' }),
        l4: lnk('ixp', 'gg', ['ixp', [5, 7], 'gg'], { heads: 'both', label: 'peered port' }),
      },
      flows: [
        { routes: [{ path: ['l1', 'l3'] }, { path: ['l1', 'l4'] }, { path: ['l2', 'l4'] }], rate: 1.4, bounce: true },
      ],
    });

    // Beat 1: Cross-ocean traffic travels as pulses of light in undersea fiber
    const subseaFiber = () => ({
      entities: {
        z: zone(-9, -4, 9, 4, 'ATLANTIC OCEAN · SEAFLOOR FIBER'),
        ny: blk(-18, 0, { s: 4.4, h: 46, color: 'blue', glyph: 'building', label: ['Coast', 'Landing'] }),
        amp1: blk(-6, 0, { s: 3.4, h: 28, color: 'yellow', glyph: 'zap', label: ['Repeater'], tags: [{ text: 'Light Boost' }] }),
        amp2: blk(6, 0, { s: 3.4, h: 28, color: 'yellow', glyph: 'zap', label: ['Repeater'] }),
        ldn: blk(18, 0, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Remote', 'Coast'], tags: [{ text: '99% ocean data', tone: 'green', icon: 'waves' }] }),
        card: panel(
          'Submarine Fiber Optics',
          [
            '**Medium**  Glass fiber carries laser light pulses',
            '**Speed**   ~200,000 km/s across the ocean floor',
          ],
          { icon: 'waves' },
        ),
      },
      links: {
        c1: lnk('ny', 'amp1', ['ny', 'amp1'], { heads: 'both', label: 'light pulses' }),
        c2: lnk('amp1', 'amp2', ['amp1', 'amp2'], { heads: 'both', label: 'seafloor fiber' }),
        c3: lnk('amp2', 'ldn', ['amp2', 'ldn'], { heads: 'both' }),
      },
      flows: [{ route: ['c1', 'c2', 'c3'], kind: 'req', speed: 1.45, rate: 1.45, bounce: true }],
    });

    return {
      metrics: { share: '99% undersea', speed: '~200k km/s', ixps: 'Direct Switch' },
      legend: ['req', 'res'],
      phases: mapBeats(phases, [ixpExchange, subseaFiber]),
    };
  },

  // 4. Four-Layer Protocol Stack (4 beats - highlights Layer 4 -> 3 -> 2 -> 1)
  4(phases) {
    const stackNode = (activeLayer) => ({
      type: 'layerStack',
      x: -10,
      y: 0,
      s: 6.8,
      activeLayer,
      label: 'TCP/IP 4-Layer Stack',
      layers: [
        { name: '4. Application', sub: 'HTTP · Meaning', color: 'purple', icon: 'globe' },
        { name: '3. Transport', sub: 'TCP · Order/Ports', color: 'blue', icon: 'package' },
        { name: '2. Internet (IP)', sub: 'Destination IP', color: 'green', icon: 'network' },
        { name: '1. Link / Phys', sub: 'Wi-Fi / One Hop', color: 'amber', icon: 'cable' },
      ],
    });

    const jobCard = panel(
      '4 Layered Jobs (Modular Design)',
      [
        '**4. Application**  What the request means (HTTP)',
        '**3. Transport**    Ports + ordered TCP pieces',
        '**2. Internet**     IP destination for routers',
        '**1. Link**         Moves data one physical hop',
      ],
      { icon: 'layers' },
    );

    // Beat 0: App decides what message means (GET photo page)
    const beat0 = () => ({
      entities: {
        stack: { ...stackNode(0), x: -13 },
        sideA: dev(9, 0, { form: 'laptop', label: 'Browser', tags: [{ text: '4. Ask for /photo', tone: 'violet', icon: 'globe' }] }),
        sideB: blk(22, 0, { s: 4.2, h: 46, color: 'purple', glyph: 'server', label: ['Web App'] }),
        card: jobCard,
      },
      links: {
        j: lnk('sideA', 'sideB', ['sideA', 'sideB'], { heads: 'both', style: 'dashed', label: 'HTTP meaning' }),
      },
      flows: [{ route: ['j'], kind: 'req', rate: 1.0 }],
      portrait: {
        entities: {
          stack: { ...stackNode(0), x: -14, y: 9, s: 6.4 },
          sideA: dev(5, -14, { form: 'laptop', w: 4.6, d: 4.6, label: 'Browser', tags: [{ text: '4. HTTP', tone: 'violet' }] }),
          sideB: blk(18, -8, { s: 4.0, h: 42, color: 'purple', glyph: 'server', label: ['Web App'] }),
        },
      },
    });

    // Beat 1: Transport sorts data to the right app / conversation
    const beat1 = () => ({
      entities: {
        stack: { ...stackNode(1), x: -13 },
        sideA: blk(9, 0, { s: 4.0, h: 42, color: 'blue', glyph: 'package', label: ['TCP', ':54321'], tags: [{ text: 'Matches App #', tone: 'violet' }] }),
        sideB: blk(22, 0, { s: 4.2, h: 46, color: 'blue', glyph: 'server', label: ['Server :443'], tags: [{ text: 'Ordered + Retry', tone: 'green' }] }),
        card: jobCard,
      },
      links: {
        j: lnk('sideA', 'sideB', ['sideA', 'sideB'], { heads: 'both', label: 'TCP conversation' }),
      },
      flows: [{ route: ['j'], kind: 'req', rate: 1.15, bounce: true }],
      portrait: {
        entities: {
          stack: { ...stackNode(1), x: -14, y: 9, s: 6.4 },
          sideA: blk(5, -14, { s: 3.8, h: 38, color: 'blue', glyph: 'package', label: ['TCP :54321'] }),
          sideB: blk(18, -8, { s: 4.0, h: 42, color: 'blue', glyph: 'server', label: ['Server :443'] }),
        },
      },
    });

    // Beat 2: Internet layer gives routers the destination IP
    const beat2 = () => ({
      entities: {
        stack: { ...stackNode(2), x: -13 },
        sideA: blk(9, 0, { s: 4.0, h: 42, color: 'orange', glyph: 'router', label: ['Home Rtr'] }),
        sideB: blk(22, 0, { s: 4.2, h: 46, color: 'green', glyph: 'globe', label: ['Dest IP'], tags: [{ text: '142.250.190.46', tone: 'green' }] }),
        card: jobCard,
      },
      links: {
        j: lnk('sideA', 'sideB', ['sideA', 'sideB'], { label: 'Dst IP envelope', labelTone: 'green' }),
      },
      flows: [{ route: ['j'], kind: 'req', rate: 1.15 }],
      portrait: {
        entities: {
          stack: { ...stackNode(2), x: -14, y: 9, s: 6.4 },
          sideA: blk(5, -14, { s: 3.8, h: 38, color: 'orange', glyph: 'router', label: ['Router'] }),
          sideB: blk(18, -8, { s: 4.0, h: 42, color: 'green', glyph: 'globe', label: ['Dest IP'] }),
        },
      },
    });

    // Beat 3: Link layer carries data one hop (Laptop -> Router)
    const beat3 = () => ({
      entities: {
        stack: { ...stackNode(3), x: -13 },
        sideA: dev(9, 0, { form: 'laptop', label: 'Laptop' }),
        sideB: blk(22, 0, { s: 4.0, h: 40, color: 'amber', glyph: 'wifi', label: ['Wi-Fi', 'Router'], tags: [{ text: '1 Local Hop', tone: 'amber', icon: 'wifi' }] }),
        card: jobCard,
      },
      links: {
        j: lnk('sideA', 'sideB', ['sideA', 'sideB'], { heads: 'both', label: '1 Wi-Fi hop' }),
      },
      flows: [{ route: ['j'], kind: 'write', rate: 1.25, bounce: true }],
      portrait: {
        entities: {
          stack: { ...stackNode(3), x: -14, y: 9, s: 6.4 },
          sideA: dev(5, -14, { form: 'laptop', w: 4.6, d: 4.6, label: 'Laptop' }),
          sideB: blk(18, -8, { s: 3.8, h: 38, color: 'amber', glyph: 'wifi', label: ['Wi-Fi Rtr'] }),
        },
      },
    });

    return {
      metrics: { model: '4 Layers', separation: 'Clean Handoff', swap: 'Any Link Works' },
      legend: ['req', 'res', 'write'],
      phases: mapBeats(phases, [beat0, beat1, beat2, beat3]),
    };
  },

  // 5. Encapsulation, Physical Signals & Hop-by-Hop Label Swap (4 beats)
  5(phases) {
    const encapCard = panel(
      'Headers Added Going Down',
      [
        '**Transport**  Port # (right app)',
        '**IP Label**   Final destination IP',
        '**Link Frame** Rewritten at EVERY hop',
      ],
      { icon: 'package' },
    );

    // Beat 0: Device adds transport label (port number) around message
    const beat0 = () => ({
      entities: {
        sender: dev(-15, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Creates Message', tone: 'violet' }] }),
        onion: {
          type: 'encapsulation',
          x: 3,
          y: 0,
          s: 7.4,
          label: 'Transport Wrapper Added',
          tags: [{ text: 'Adds Port :443', tone: 'violet' }],
          shells: [
            { name: 'Transport (Port :443)', color: 'blue' },
            { name: 'GET /photo', color: 'purple' },
          ],
        },
        card: encapCard,
      },
      links: {
        wrap: lnk('sender', 'onion', ['sender', 'onion'], { label: 'wraps Port :443' }),
      },
      flows: [{ route: ['wrap'], kind: 'write', rate: 1.05 }],
      portrait: {
        entities: {
          sender: dev(-14, 14, { form: 'laptop', w: 5.0, d: 5.0, label: 'Browser', tags: [{ text: 'Creates Message', tone: 'violet' }] }),
          onion: {
            type: 'encapsulation',
            x: 7,
            y: -11,
            s: 8.2,
            label: 'Transport Wrapper Added',
            tags: [{ text: 'Adds Port :443', tone: 'violet' }],
            shells: [
              { name: 'Transport (Port :443)', color: 'blue' },
              { name: 'GET /photo', color: 'purple' },
            ],
          },
        },
        links: {
          wrap: lnk('sender', 'onion', ['sender', [-3, -12], 'onion'], { label: 'wraps Port :443' }),
        },
      },
    });

    // Beat 1: IP label + outer link label added around transport message
    const beat1 = () => ({
      entities: {
        sender: blk(-16, 0, { s: 4.0, h: 40, color: 'blue', glyph: 'package', label: ['Transport', 'Segment'] }),
        onion: {
          type: 'encapsulation',
          x: 3,
          y: 0,
          s: 9.2,
          label: 'Full Packet & Frame',
          tags: [{ text: 'Ready for First Hop', tone: 'amber' }],
          shells: [
            { name: 'Link Frame (MAC)', color: 'amber' },
            { name: 'IP Label (Dst IP)', color: 'green' },
            { name: 'Transport (Port :443)', color: 'blue' },
            { name: 'GET /photo', color: 'purple' },
          ],
        },
        card: encapCard,
      },
      links: {
        wrap: lnk('sender', 'onion', ['sender', 'onion'], { label: 'adds IP + Link MAC' }),
      },
      flows: [{ route: ['wrap'], kind: 'req', rate: 1.05 }],
      portrait: {
        entities: {
          sender: blk(-14, 14, { s: 3.8, h: 38, color: 'blue', glyph: 'package', label: ['Transport', 'Segment'] }),
          onion: {
            type: 'encapsulation',
            x: 7,
            y: -11,
            s: 8.8,
            label: 'Full Packet & Frame',
            tags: [{ text: 'Ready for First Hop', tone: 'amber' }],
            shells: [
              { name: 'Link Frame (MAC)', color: 'amber' },
              { name: 'IP Label (Dst IP)', color: 'green' },
              { name: 'Transport (Port :443)', color: 'blue' },
              { name: 'GET /photo', color: 'purple' },
            ],
          },
        },
        links: {
          wrap: lnk('sender', 'onion', ['sender', [-3, -12], 'onion'], { label: 'adds IP + Link MAC' }),
        },
      },
    });

    // Beat 2: Radio, electrical, or light signals carry wrapped message across each link
    const beat2 = () => ({
      entities: {
        laptop: dev(-18, 0, { form: 'laptop', label: 'Laptop', tags: [{ text: 'Bits -> Signal', tone: 'amber' }] }),
        r1: blk(-6, 0, { s: 4.0, h: 38, color: 'amber', glyph: 'wifi', label: ['Wi-Fi', 'AP'] }),
        isp: blk(6, 0, { s: 4.2, h: 40, color: 'blue', glyph: 'cable', label: ['ISP', 'Link'] }),
        srv: blk(18, 0, { s: 4.4, h: 46, color: 'green', glyph: 'zap', label: ['Fiber', 'Core'], tags: [{ text: 'Light -> Server', tone: 'green' }] }),
        card: panel(
          'Physical Signals Carry the Bits',
          [
            '**Wi-Fi**       Radio waves across room',
            '**Copper Line** Electrical pulses',
            '**Fiber**       Fast pulses of laser light',
          ],
          { icon: 'zap' },
        ),
      },
      links: {
        s1: lnk('laptop', 'r1', ['laptop', 'r1'], { label: 'radio waves' }),
        s2: lnk('r1', 'isp', ['r1', 'isp'], { label: 'electrical' }),
        s3: lnk('isp', 'srv', ['isp', 'srv'], { label: 'fiber light', labelTone: 'green' }),
      },
      flows: [{ route: ['s1', 's2', 's3'], kind: 'write', rate: 1.25 }],
    });

    // Beat 3: Each stop swaps link label; final device opens remaining wrappers
    const beat3 = () => ({
      entities: {
        laptop: dev(-18, 0, { form: 'laptop', label: 'Laptop', tags: [{ text: 'Link: AA -> BB', tone: 'amber' }] }),
        r1: blk(-6, 0, { s: 4.2, h: 40, color: 'orange', glyph: 'router', label: ['Router 1'], tags: [{ text: 'Swap BB -> CC', tone: 'amber', icon: 'refresh' }] }),
        r2: blk(6, 0, { s: 4.2, h: 40, color: 'blue', glyph: 'waypoints', label: ['Router 2'], tags: [{ text: 'Swap CC -> DD', tone: 'amber', icon: 'refresh' }] }),
        srv: blk(18, 0, { s: 4.4, h: 46, color: 'green', glyph: 'server', label: ['Final Server'], tags: [{ text: 'Opens IP + TCP!', tone: 'green', icon: 'check' }] }),
        card: panel(
          'Frame Changes, End IP Stays',
          [
            '**Routers**     Swap ONLY outer link label per hop',
            '**Destination** Unwraps remaining IP + TCP labels',
          ],
          { icon: 'replay' },
        ),
      },
      links: {
        h1: lnk('laptop', 'r1', ['laptop', 'r1'], { label: 'Link AA->BB' }),
        h2: lnk('r1', 'r2', ['r1', 'r2'], { label: 'Link BB->CC' }),
        h3: lnk('r2', 'srv', ['r2', 'srv'], { label: 'Link CC->DD', labelTone: 'green' }),
      },
      flows: [{ route: ['h1', 'h2', 'h3'], kind: 'req', rate: 1.1 }],
    });

    return {
      metrics: { wrappers: 'TCP -> IP -> Link', frame: 'Swapped per hop', signals: 'Radio / Light' },
      legend: ['write', 'req'],
      phases: mapBeats(phases, [beat0, beat1, beat2, beat3]),
    };
  },

  // 6. DHCP: D-O-R-A Lease Assignment (4 exact beats matching Discover, Offer, Request, ACK)
  6(phases) {
    const dhcpBeat = (stage) => () => {
      const done = stage === 3;
      const laptopTag =
        stage === 0
          ? [{ text: 'IP: 0.0.0.0 · 1. Discover?', tone: 'amber', icon: 'radio' }]
          : stage === 1
            ? [{ text: 'Heard Offer: .1.15', tone: 'amber', icon: 'mail' }]
            : stage === 2
              ? [{ text: '3. Requests .1.15', tone: 'violet', icon: 'check' }]
              : [{ text: '192.168.1.15 · Ready!', tone: 'green', icon: 'check' }];

      const routerTag =
        stage === 0
          ? [{ text: 'DHCP Server', tone: 'paper' }]
          : stage === 1
            ? [{ text: 'Offers .1.15', tone: 'green' }]
            : stage === 2
              ? [{ text: 'Locks .1.15', tone: 'violet' }]
              : [{ text: '24h Lease Active', tone: 'green', icon: 'check' }];

      return {
        entities: {
          lan: zone(-17, -12, 17, 11, 'HOME WI-FI LAN · 192.168.1.0/24'),
          laptop: dev(-8, 4.5, { form: 'laptop', label: 'Laptop', tags: laptopTag }),
          router: blk(10.5, -5, {
            s: 4.4,
            h: 44,
            color: done ? 'green' : 'orange',
            glyph: 'router',
            label: ['Router', 'DHCP'],
            tags: routerTag,
          }),
          phone: dev(-13, -8.5, { form: 'phone', w: 4.0, d: 4.0, label: 'Phone (.16)' }),
          tv: blk(10.5, 7, { s: 3.6, h: 34, color: 'slab', glyph: 'tv', label: ['Smart TV (.18)'] }),
          card: panel(
            'DHCP D-O-R-A Lease Package',
            [
              '**1. Discover**  0.0.0.0 calls out for settings',
              '**2. Offer**     Router lends .1.15 + gateway',
              '**3. Request**   Laptop accepts chosen offer',
              done ? '= **4. ACK**     192.168.1.15 active (24h lease)' : '**4. ACK**       Confirms lease & DNS server',
            ],
            { icon: 'settings' },
          ),
        },
        links: {
          d1: lnk('laptop', 'router', ['laptop', 'router'], {
            heads: 'both',
            style: stage === 0 ? 'beat' : 'solid',
            labelAt: 0.35,
            label:
              stage === 0
                ? '1. Discover'
                : stage === 1
                  ? '2. Offer .1.15 + GW'
                  : stage === 2
                    ? '3. Request .1.15'
                    : '4. ACK · Ready',
            labelTone: stage === 1 || done ? 'green' : 'amber',
          }),
          b1: lnk('laptop', 'phone', ['laptop', 'phone'], { style: stage === 0 ? 'dashed' : 'off', fail: stage === 0 ? 1 : 0 }),
          b2: lnk('laptop', 'tv', ['laptop', 'tv'], { style: stage === 0 ? 'dashed' : 'off', fail: stage === 0 ? 1 : 0 }),
        },
        flows:
          stage === 0
            ? [
                { route: ['d1'], kind: 'ping', rate: 0.9, maxCount: 2 },
                { route: ['b1'], kind: 'ping', rate: 0.8, once: true },
                { route: ['b2'], kind: 'ping', rate: 0.8, once: true },
              ]
            : stage === 1
              ? [{ route: ['d1'], kind: 'res', reverse: true, rate: 0.95, maxCount: 2 }]
              : stage === 2
                ? [{ route: ['d1'], kind: 'req', rate: 0.95, maxCount: 2 }]
                : [
                    { route: ['d1'], kind: 'res', reverse: true, rate: 1.0, once: true },
                    { route: ['d1'], kind: 'req', delay: 0.65, rate: 1.15, bounce: true },
                  ],
      };
    };

    return {
      metrics: { protocol: 'DHCP (D-O-R-A)', ip: '192.168.1.15', lease: '24 Hours' },
      legend: ['ping', 'req', 'res', 'fail'],
      phases: mapBeats(phases, [dhcpBeat(0), dhcpBeat(1), dhcpBeat(2), dhcpBeat(3)]),
    };
  },

  // 7. NAT: Local IDs -> Port Tracking + Drop Unknown -> Reply Lookup (3 beats)
  7(phases) {
    const natCard = (row3) =>
      panel(
        'NAT Translation Table',
        [
          '**Local Device**     -> **Public IP : Port**',
          '192.168.1.15:40001 -> 203.0.113.5:61001',
          '192.168.1.16:40002 -> 203.0.113.5:61002',
          row3,
        ],
        { icon: 'shield' },
      );

    // Beat 0: Different local addresses help router tell laptop & phone apart
    const beat0 = () => ({
      entities: {
        lan: zone(-20.5, -10.5, -8.5, 10.5, 'HOME PRIVATE LAN'),
        laptop: dev(-15.5, -5.5, { form: 'laptop', w: 5, d: 5, label: 'Laptop (.15)', tags: [{ text: '192.168.1.15', tone: 'green' }] }),
        phone: dev(-15.5, 5.5, { form: 'phone', w: 4.4, d: 4.4, label: 'Phone (.16)', tags: [{ text: '192.168.1.16', tone: 'violet' }] }),
        nat: blk(-1, 0, { s: 4.4, h: 46, color: 'orange', glyph: 'router', label: ['Home Router'], tags: [{ text: 'Public: 203.0.113.5', tone: 'paper' }] }),
        web: blk(15, 0, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Internet'], dim: 0.5 }),
        card: natCard('# Private IDs distinguish each home device'),
      },
      links: {
        lNat: lnk('laptop', 'nat', ['laptop', [-6.5, -5.5], 'nat'], { label: 'from .15' }),
        pNat: lnk('phone', 'nat', ['phone', [-6.5, 5.5], 'nat'], { label: 'from .16' }),
        nWeb: lnk('nat', 'web', ['nat', 'web'], { style: 'dashed', label: 'same public IP' }),
      },
      flows: [{ routes: [{ path: ['lNat'] }, { path: ['pNat'] }], kind: 'req', rate: 1.0 }],
    });

    // Beat 1: Router uses one public address + tracks ports (+ drops unsolicited inbound)
    const beat1 = () => ({
      entities: {
        lan: zone(-20.5, -10.5, -8.5, 10.5, 'HOME PRIVATE LAN'),
        laptop: dev(-15.5, -5.5, { form: 'laptop', w: 5, d: 5, label: 'Laptop (.15)' }),
        phone: dev(-15.5, 5.5, { form: 'phone', w: 4.4, d: 4.4, label: 'Phone (.16)' }),
        nat: blk(-1, 0, { s: 4.4, h: 46, color: 'orange', glyph: 'router', label: ['Home NAT'], tags: [{ text: 'Logs Port #61001/2', tone: 'amber', icon: 'shield' }] }),
        web: blk(15, -5.5, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Web Server'] }),
        stranger: blk(15, 7, { s: 3.8, h: 38, color: 'coral', glyph: 'skull', label: ['Unknown Host'], tags: [{ text: 'Unsolicited!', tone: 'red', icon: 'alert' }] }),
        card: natCard('! Inbound without record -> DROPPED'),
      },
      links: {
        lNat: lnk('laptop', 'nat', ['laptop', [-6.5, -5.5], 'nat'], { label: ':40001' }),
        pNat: lnk('phone', 'nat', ['phone', [-6.5, 5.5], 'nat'], { label: ':40002' }),
        nWeb: lnk('nat', 'web', ['nat', [7.5, -5.5], 'web'], { label: 'Src 203.0.113.5 :61001/2' }),
        sNat: lnk('stranger', 'nat', ['stranger', [7.5, 7], 'nat'], { style: 'cut', fail: 1, label: 'NO PORT MATCH -> DROP', labelTone: 'red' }),
      },
      flows: [
        { routes: [{ path: ['lNat', 'nWeb'] }, { path: ['pNat', 'nWeb'] }], kind: 'req', rate: 1.15 },
        { route: ['sNat'], kind: 'poison', rate: 0.85 },
      ],
    });

    // Beat 2: Router checks its record to send each reply back to the right device
    const beat2 = () => ({
      entities: {
        lan: zone(-20.5, -10.5, -8.5, 10.5, 'HOME PRIVATE LAN'),
        laptop: dev(-15.5, -5.5, { form: 'laptop', w: 5, d: 5, label: 'Laptop (.15)', tags: [{ text: 'Reply :61001!', tone: 'green', icon: 'check' }] }),
        phone: dev(-15.5, 5.5, { form: 'phone', w: 4.4, d: 4.4, label: 'Phone (.16)', tags: [{ text: 'Reply :61002!', tone: 'green', icon: 'check' }] }),
        nat: blk(-1, 0, { s: 4.4, h: 46, color: 'green', glyph: 'router', label: ['Home NAT'], tags: [{ text: 'Restores Local IP', tone: 'green', icon: 'check' }] }),
        web: blk(15, 0, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Web Server'] }),
        card: natCard('= Lookup restores private .15 / .16 on return'),
      },
      links: {
        lNat: lnk('laptop', 'nat', ['laptop', [-6.5, -5.5], 'nat'], { heads: 'both', label: '-> .15:40001', labelTone: 'green' }),
        pNat: lnk('phone', 'nat', ['phone', [-6.5, 5.5], 'nat'], { heads: 'both', label: '-> .16:40002', labelTone: 'green' }),
        nWeb: lnk('nat', 'web', ['nat', 'web'], { heads: 'both', label: 'replies -> :61001 & :61002', labelTone: 'green' }),
      },
      flows: [
        { routes: [{ path: ['lNat', 'nWeb'] }, { path: ['pNat', 'nWeb'] }], kind: 'res', reverse: true, rate: 1.2 },
      ],
    });

    return {
      metrics: { lanPool: '192.168.1.x', wanIp: '1 Shared IP', security: 'Port Table Match' },
      legend: ['req', 'res', 'fail'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 8. IPv4 Scarcity (CGNAT) -> IPv6 Abundance (2 beats)
  8(phases) {
    const cgnatBeat = () => ({
      entities: {
        h1: blk(-16, -6.5, { s: 4, h: 40, color: 'orange', glyph: 'router', label: ['Home A', 'NAT 1'] }),
        h2: blk(-16, 6.5, { s: 4, h: 40, color: 'orange', glyph: 'router', label: ['Home B', 'NAT 1'] }),
        cgnat: blk(-2, 0, { s: 4.6, h: 48, color: 'coral', glyph: 'waypoints', heat: 0.7, cpu: 0.86, label: ['ISP CGNAT', '100.64.x.x'], tags: [{ text: 'Shared Public IPv4', tone: 'red', icon: 'alert' }] }),
        web: blk(15, 0, { s: 4.4, h: 46, color: 'blue', glyph: 'server', label: ['Web Server'], tags: [{ text: '4.3B IPv4 limit', tone: 'amber' }] }),
        card: panel(
          'IPv4 Pool Exhausted (CGNAT)',
          [
            '! 32-bit pool = ~4.3 Billion addresses',
            '! ISPs share 1 public IP across many homes',
          ],
          { icon: 'alert' },
        ),
      },
      links: {
        a1: lnk('h1', 'cgnat', ['h1', [-9, -6.5], 'cgnat'], { heads: 'both', label: 'NAT #1' }),
        a2: lnk('h2', 'cgnat', ['h2', [-9, 6.5], 'cgnat'], { heads: 'both', label: 'NAT #1' }),
        out: lnk('cgnat', 'web', ['cgnat', 'web'], { heads: 'both', label: 'CGNAT #2 (shared)' }),
      },
      flows: [{ routes: [{ path: ['a1', 'out'] }, { path: ['a2', 'out'] }], kind: 'slow', rate: 1.15, bounce: true }],
    });

    const ipv6Bypass = () => ({
      entities: {
        h4: blk(-16, -7, { s: 3.8, h: 36, color: 'amber', glyph: 'router', label: ['Legacy IPv4'], dim: 0.35 }),
        cgnat: blk(0, -7, { s: 4.2, h: 40, color: 'slab', glyph: 'waypoints', label: ['CGNAT Hop'], dim: 0.45 }),
        h6: dev(-16, 6.5, { form: 'laptop', w: 5.2, d: 5.2, label: 'Native IPv6', tags: [{ text: '2001:db8:42::15', tone: 'green', icon: 'check' }] }),
        web: blk(16, 0, { s: 4.6, h: 48, color: 'green', glyph: 'globe', label: ['Dual-Stack', 'Server'], tags: [{ text: 'Direct IPv6!', tone: 'green', icon: 'zap' }] }),
        card: panel(
          'IPv4 vs IPv6 Scale',
          [
            '**IPv4**  32-bit  ~4.3 Billion (Scarce)',
            '= **IPv6**  128-bit  3.4 x 10^38 (Direct per device)',
          ],
          { icon: 'sparkles' },
        ),
      },
      links: {
        old1: lnk('h4', 'cgnat', ['h4', 'cgnat'], { style: 'off' }),
        old2: lnk('cgnat', 'web', ['cgnat', [16, -7], 'web'], { style: 'off' }),
        v6: lnk('h6', 'web', ['h6', [16, 6.5], 'web'], { heads: 'both', label: 'Direct IPv6 Highway', labelTone: 'green' }),
      },
      flows: [{ route: ['v6'], kind: 'req', rate: 1.4, bounce: true }],
    });

    return {
      metrics: { ipv4: '4.3 Billion', ipv6: '3.4 x 10^38', cgnat: 'Shared Pool' },
      legend: ['slow', 'req', 'res'],
      phases: mapBeats(phases, [cgnatBeat, ipv6Bypass]),
    };
  },

  // 9. Read the Link: URL Split -> Saved Cache Hit -> Empty Cache Miss (3 beats)
  9(phases) {
    // Beat 0: Website name says where to ask; rest of link names the page
    const beat0 = () => ({
      entities: {
        dev: dev(-13, 0, { form: 'laptop', w: 5.4, d: 5.4, label: 'Browser', tags: [{ text: 'Parses Clicked Link', tone: 'violet' }] }),
        host: blk(3, -7, { s: 4.2, h: 40, color: 'blue', glyph: 'globe', label: ['example.com'], tags: [{ text: 'Website (Where?)', tone: 'amber' }] }),
        page: blk(3, 7, { s: 4.2, h: 40, color: 'purple', glyph: 'file', label: ['/photo'], tags: [{ text: 'Exact Page (What?)', tone: 'violet' }] }),
        isp: blk(17, 0, { s: 4.0, h: 42, color: 'slab', glyph: 'search', label: ['DNS', 'Service'], dim: 0.35 }),
        card: panel(
          'Splitting the Clicked Link',
          [
            '**Host**   example.com -> Need its IP first',
            '**Path**   /photo -> What page we want next',
          ],
          { icon: 'search' },
        ),
      },
      links: {
        s1: lnk('dev', 'host', ['dev', [-13, -7], 'host'], { style: 'dashed', label: '1. host name' }),
        s2: lnk('dev', 'page', ['dev', [-13, 7], 'page'], { style: 'dashed', label: '2. photo path' }),
        wait: lnk('host', 'isp', ['host', [17, -7], 'isp'], { style: 'off' }),
      },
      flows: [{ routes: [{ path: ['s1'] }, { path: ['s2'] }], kind: 'ping', rate: 1.0, maxCount: 2 }],
    });

    // Beat 1: A saved address lets the browser skip a lookup it already did
    const beat1 = () => ({
      entities: {
        dev: dev(-14, 0, { form: 'laptop', label: 'Browser', tags: [{ text: '93.184.216.34 Saved!', tone: 'green', icon: 'check' }] }),
        cache: db(0, -7, { r: 1.7, h: 38, color: 'green', glyph: 'zap', label: 'Local Cache', tags: [{ text: 'CACHE HIT · 0 ms', tone: 'green', icon: 'check' }] }),
        isp: blk(14, 5, { s: 4.2, h: 44, color: 'slab', glyph: 'search', label: ['DNS Service'], dim: 0.45 }),
        card: panel(
          'Local Cache Hit Skips Network',
          [
            '= **Saved Address** sits in browser/OS cache',
            '= **0 packets sent** out to DNS over network',
          ],
          { icon: 'zap' },
        ),
      },
      links: {
        hit: lnk('dev', 'cache', ['dev', [-14, -7], 'cache'], { heads: 'both', label: 'Instant Hit (0 ms)', labelTone: 'green' }),
        skip: lnk('dev', 'isp', ['dev', [-14, 5], 'isp'], { style: 'off', label: 'skipped!' }),
      },
      flows: [{ route: ['hit'], kind: 'res', reverse: true, rate: 1.25 }],
    });

    // Beat 2: Both caches empty -> browser asks a DNS resolver service
    const beat2 = () => ({
      entities: {
        dev: dev(-16, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Both Caches Empty!', tone: 'amber', icon: 'alert' }] }),
        cache: db(-4, -9.5, { r: 1.5, h: 32, color: 'slab', glyph: 'clock', label: 'Browser/OS', tags: [{ text: 'MISS', tone: 'red' }] }),
        isp: blk(2, 3, { s: 4.4, h: 44, color: 'blue', glyph: 'search', label: ['DNS', 'Resolver'], tags: [{ text: 'Takes over lookup', tone: 'violet' }] }),
        srv: db(16, 3, { r: 1.7, h: 40, color: 'purple', glyph: 'database', label: 'DNS Records' }),
        card: panel(
          'Cache Miss -> Ask DNS Resolver',
          [
            '! Browser & OS caches both empty (MISS)',
            '**DNS Resolver** finds website address for us',
          ],
          { icon: 'search' },
        ),
      },
      links: {
        cCheck: lnk('dev', 'cache', ['dev', [-16, -9.5], 'cache'], { style: 'dashed', fail: 1, label: 'check cache -> MISS', labelTone: 'red' }),
        askIsp: lnk('dev', 'isp', ['dev', [-16, 3], 'isp'], { heads: 'both', label: 'Ask DNS Resolver' }),
        askNs: lnk('isp', 'srv', ['isp', 'srv'], { heads: 'both' }),
      },
      flows: [
        { route: ['cCheck'], kind: 'ping', rate: 1.0, once: true },
        { route: ['askIsp', 'askNs'], kind: 'slow', delay: 0.45, rate: 1.0, bounce: true },
      ],
    });

    return {
      metrics: { lookup: 'Name -> IP', hit: '0 ms (Saved)', miss: 'Ask DNS' },
      legend: ['ping', 'res', 'fail', 'slow'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 10. Recursive DNS Resolution (4 beats: Resolver -> Root -> .com TLD -> Auth Reply)
  10(phases) {
    const dnsBeat = (stage) => () => {
      const done = stage === 3;
      const dnsCard = panel(
        'Recursive DNS Directory Search',
        [
          '**1. Root (.)**   Points to .com servers',
          '**2. .com TLD**   Points to site Authoritative NS',
          '**3. Auth NS**    Returns website IP -> Cached',
        ],
        { icon: 'listOrdered' },
      );

      return {
        entities: {
          dev: dev(-18, 0, {
            form: 'laptop',
            w: 5.0,
            d: 5.0,
            label: 'Browser',
            tags: done ? [{ text: 'Got 93.184.216.34!', tone: 'green', icon: 'check' }] : [{ text: 'Asks example.com?', tone: 'amber' }],
          }),
          res: blk(-5, 0, {
            s: 4.2,
            h: 44,
            color: done ? 'green' : 'blue',
            glyph: 'search',
            label: ['DNS', 'Resolver'],
            tags: done ? [{ text: 'Saves + Replies!', tone: 'green', icon: 'check' }] : [{ text: stage === 0 ? 'Lookup' : 'Narrowing...', tone: 'violet' }],
          }),
          root: blk(8, -10.5, {
            s: 3.8,
            h: 36,
            color: 'purple',
            glyph: 'globe',
            label: ['Root (.)'],
            pills: 'below',
            dim: stage === 1 ? 0 : 0.45,
            tags: stage === 1 ? [{ text: '"Ask .com TLD ->"', tone: 'amber' }] : [{ text: 'Directory Top', tone: 'paper' }],
          }),
          tld: blk(8.5, 0, {
            s: 3.8,
            h: 36,
            color: 'amber',
            glyph: 'signpost',
            label: ['.com TLD'],
            dim: stage === 2 ? 0 : 0.45,
            tags: stage === 2 ? [{ text: '"Ask Auth NS ->"', tone: 'amber' }] : [],
          }),
          auth: blk(19, 10.5, {
            s: 4.2,
            h: 44,
            color: 'green',
            glyph: 'server',
            label: ['Auth DNS', 'example.com'],
            dim: done ? 0 : 0.45,
            tags: done ? [{ text: '93.184.216.34', tone: 'green', icon: 'check' }] : [{ text: 'Holds Final Record', tone: 'paper' }],
          }),
          card: dnsCard,
        },
        links: {
          q1: lnk('dev', 'res', ['dev', 'res'], {
            heads: 'both',
            style: stage === 0 || done ? 'solid' : 'dashed',
            labelAt: 0.4,
            label: done ? 'IP: 93.184.216.34' : '1. Query IP?',
            labelTone: done ? 'green' : 'paper',
          }),
          qRoot: lnk('res', 'root', ['res', [-5, -10.5], 'root'], {
            heads: 'both',
            style: stage === 1 ? 'solid' : 'off',
            label: stage === 1 ? '2. Where is .com?' : '',
          }),
          qTld: lnk('res', 'tld', ['res', 'tld'], {
            heads: 'both',
            style: stage === 2 ? 'solid' : 'off',
            label: stage === 2 ? '3. Where is example.com?' : '',
          }),
          qAuth: lnk('res', 'auth', ['res', [-5, 10.5], 'auth'], {
            heads: 'both',
            style: done ? 'solid' : 'off',
            label: done ? '4. A=93.184.216.34' : '',
            labelTone: 'green',
          }),
        },
        flows:
          stage === 0
            ? [{ route: ['q1'], kind: 'req', rate: 1.0, maxCount: 2 }]
            : stage === 1
              ? [{ route: ['qRoot'], kind: 'slow', rate: 1.05, bounce: true }]
              : stage === 2
                ? [{ route: ['qTld'], kind: 'slow', rate: 1.05, bounce: true }]
                : [
                    { route: ['qAuth'], kind: 'res', reverse: true, rate: 1.05, once: true },
                    { route: ['q1'], kind: 'res', reverse: true, delay: 0.55, rate: 1.05, once: true },
                  ],
      };
    };

    return {
      metrics: { hierarchy: 'Root -> .com -> Auth', result: 'IP Address', cache: 'Saved w/ TTL' },
      legend: ['req', 'slow', 'res'],
      phases: mapBeats(phases, [dnsBeat(0), dnsBeat(1), dnsBeat(2), dnsBeat(3)]),
    };
  },

  // 11. Leaving LAN & ARP First-Stop Resolution (3 beats)
  11(phases) {
    // Beat 0: Destination is outside local network -> hand to router first
    const beat0 = () => ({
      entities: {
        lan: zone(-18, -9.5, 4, 9.5, 'LOCAL HOME NETWORK · 192.168.1.0/24'),
        laptop: dev(-13, 0, { form: 'laptop', label: 'Laptop (.15)', tags: [{ text: 'Dst Outside LAN!', tone: 'amber' }] }),
        gw: blk(-1, 0, { s: 4.2, h: 42, color: 'orange', glyph: 'router', label: ['Home', 'Router .1.1'], tags: [{ text: '1st Stop Out', tone: 'green' }] }),
        web: blk(17, 0, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Outside', 'Server'], tags: [{ text: '93.184.216.34', tone: 'paper' }] }),
        card: panel(
          'Inside vs Outside Network',
          [
            '**Check**   Is 93.184.216.34 inside 192.168.1.x?',
            '= **No!**   Send first to **Gateway Router (.1.1)**',
          ],
          { icon: 'route' },
        ),
      },
      links: {
        l1: lnk('laptop', 'gw', ['laptop', 'gw'], { label: 'hand to router first' }),
        l2: lnk('gw', 'web', ['gw', 'web'], { style: 'dashed', label: 'then outside' }),
      },
      flows: [{ route: ['l1', 'l2'], kind: 'req', rate: 1.0 }],
    });

    // Beat 1: ARP broadcast "Who has router's IP?" to find first-stop MAC
    const beat1 = () => ({
      entities: {
        lan: zone(-15.5, -12, 15.5, 11.5, 'LOCAL LAN BROADCAST · ARP'),
        laptop: dev(-10, 4, { form: 'laptop', label: 'Laptop (.15)', tags: [{ text: 'ARP: Who has .1.1?', tone: 'amber', icon: 'radio' }] }),
        phone: dev(-10, -8, { form: 'phone', w: 4, d: 4, label: 'Phone (.16)', tags: [{ text: 'Not me', tone: 'gray' }] }),
        tv: blk(10, 7, { s: 3.4, h: 32, color: 'slab', glyph: 'tv', label: ['TV (.18)'], tags: [{ text: 'Not me', tone: 'gray' }] }),
        gw: blk(10, -5.5, { s: 4.2, h: 42, color: 'orange', glyph: 'router', label: ['Router', '.1.1'], tags: [{ text: 'That is me!', tone: 'green' }] }),
        card: panel(
          'ARP Finds Router Local MAC',
          [
            '**Knows**   Router IP = 192.168.1.1',
            '**Asks**    "Who owns .1.1?" -> learns Link MAC',
          ],
          { icon: 'radio' },
        ),
      },
      links: {
        toPhone: lnk('laptop', 'phone', ['laptop', 'phone'], { style: 'dashed', fail: 1 }),
        toTv: lnk('laptop', 'tv', ['laptop', [10, 4], 'tv'], { style: 'dashed', fail: 1 }),
        toGw: lnk('laptop', 'gw', ['laptop', 'gw'], { style: 'beat', label: 'ARP: Who has .1.1?', labelTone: 'amber' }),
      },
      flows: [
        { route: ['toPhone'], kind: 'ping', rate: 0.9, maxCount: 2 },
        { route: ['toTv'], kind: 'ping', rate: 0.9, maxCount: 2 },
        { route: ['toGw'], kind: 'ping', rate: 1.05, maxCount: 2 },
      ],
    });

    // Beat 2: Router replies with MAC locally; website stays final destination IP
    const beat2 = () => ({
      entities: {
        lan: zone(-18, -9.5, 4, 9.5, 'LOCAL MAC -> ROUTER | DST IP -> WEBSITE'),
        laptop: dev(-13, 0, { form: 'laptop', label: 'Laptop (.15)', tags: [{ text: '1st Hop: Router MAC', tone: 'green', icon: 'check' }] }),
        gw: blk(-1, 0, { s: 4.2, h: 42, color: 'green', glyph: 'router', label: ['Router .1.1'], tags: [{ text: 'MAC: 00:1a:2b', tone: 'green' }] }),
        web: blk(17, 0, { s: 4.4, h: 46, color: 'green', glyph: 'globe', label: ['Website'], tags: [{ text: 'Final Dst IP', tone: 'violet' }] }),
        card: panel(
          'First Stop MAC vs Final Website IP',
          [
            '**Local MAC**  Gets packet to Router front door',
            '**Dst IP**     Remains Website IP across every hop',
          ],
          { icon: 'check' },
        ),
      },
      links: {
        toGw: lnk('laptop', 'gw', ['laptop', 'gw'], { heads: 'both', label: 'MAC 00:1a:2b ->', labelTone: 'green' }),
        toWeb: lnk('gw', 'web', ['gw', 'web'], { label: 'Dst IP: 93.184.216.34' }),
      },
      flows: [
        { route: ['toGw'], kind: 'res', reverse: true, rate: 1.1, once: true },
        { route: ['toGw', 'toWeb'], kind: 'req', delay: 0.6, rate: 1.15 },
      ],
    });

    return {
      metrics: { arp: 'IP -> MAC', firstStop: 'Router .1.1', finalDst: 'Website IP' },
      legend: ['ping', 'fail', 'res', 'req'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 12. Packet Routing Hops, TTL Loop Guard & Arrival (4 beats)
  12(phases) {
    // Beat 0: Home router reads destination IP to choose next stop (ISP)
    const beat0 = () => ({
      entities: {
        laptop: dev(-18, 0, { form: 'laptop', w: 5, d: 5, label: 'Home Device', tags: [{ text: 'Dst: 93.184.216.34', tone: 'paper' }] }),
        homeR: blk(-4, 0, { s: 4.4, h: 44, color: 'orange', glyph: 'router', label: ['Home', 'Router'], tags: [{ text: 'Reads Dst -> Picks ISP', tone: 'green' }] }),
        as1: blk(12, 0, { s: 4.2, h: 42, color: 'blue', glyph: 'waypoints', label: ['Home ISP', 'Next Stop'] }),
        card: panel(
          'Reading Destination for Next Stop',
          [
            '**Home Router** reads Destination IP',
            '**Table Match** picks next stop -> ISP',
          ],
          { icon: 'route' },
        ),
      },
      links: {
        a: lnk('laptop', 'homeR', ['laptop', 'homeR'], { label: 'packet' }),
        b: lnk('homeR', 'as1', ['homeR', 'as1'], { label: 'to ISP hop' }),
      },
      flows: [{ route: ['a', 'b'], kind: 'req', rate: 1.1 }],
    });

    // Beat 1: Each router chooses next depot using known routes (hops)
    const beat1 = () => ({
      entities: {
        laptop: dev(-18, 0, { form: 'laptop', w: 5, d: 5, label: 'Home' }),
        as1: blk(-6, 0, { s: 4.2, h: 42, color: 'blue', glyph: 'waypoints', label: ['ISP Hop 1'] }),
        as2: blk(6, -7.5, { s: 4.2, h: 44, color: 'purple', glyph: 'globe', label: ['Core Hop 2'], tags: [{ text: 'Best Route', tone: 'green' }] }),
        as3: blk(6, 7.5, { s: 4.0, h: 40, color: 'slab', glyph: 'waypoints', label: ['Alt Router'], dim: 0.45 }),
        dst: blk(18, 0, { s: 4.4, h: 46, color: 'green', glyph: 'server', label: ['Website'] }),
        card: panel(
          'Hop-by-Hop Router Tables',
          [
            '**Each Router** checks known routes & picks next hop',
            '**Hop**         One handoff from router to router',
          ],
          { icon: 'waypoints' },
        ),
      },
      links: {
        l0: lnk('laptop', 'as1', ['laptop', 'as1'], { label: 'hop 1' }),
        l1: lnk('as1', 'as2', ['as1', [-6, -7.5], 'as2'], { label: 'hop 2 -> best' }),
        l2: lnk('as2', 'dst', ['as2', [18, -7.5], 'dst'], { label: 'hop 3' }),
        alt1: lnk('as1', 'as3', ['as1', [-6, 7.5], 'as3'], { style: 'off' }),
      },
      flows: [{ route: ['l0', 'l1', 'l2'], kind: 'req', rate: 1.15 }],
    });

    // Beat 2: Hop limit (TTL=0) drops looping packets
    const beat2 = () => ({
      entities: {
        laptop: dev(-17, 0, { form: 'laptop', label: 'Sender', tags: [{ text: 'Loop Prevented', tone: 'green' }] }),
        rA: blk(-3, -6, { s: 4.2, h: 42, color: 'orange', glyph: 'router', label: ['Router A'], tags: [{ text: 'Hop Limit: 1', tone: 'amber' }] }),
        rB: blk(10, 5.5, { s: 4.4, h: 44, color: 'coral', glyph: 'router', heat: 0.55, label: ['Looping Hop'], tags: [{ text: 'TTL = 0 -> DROP!', tone: 'red', icon: 'alert' }] }),
        card: panel(
          'Hop Limit (TTL) Stops Infinite Loops',
          [
            '! Each router lowers hop counter by -1',
            '! Counter hits 0 -> router DROPS packet',
          ],
          { icon: 'hourglass' },
        ),
      },
      links: {
        f1: lnk('laptop', 'rA', ['laptop', [-17, -6], 'rA'], { label: 'Limit = 2 -> 1' }),
        f2: lnk('rA', 'rB', ['rA', [10, -6], 'rB'], { label: 'Limit = 0 -> DROP', style: 'cut', fail: 1, labelTone: 'red' }),
        icmp: lnk('rB', 'laptop', ['rB', [-17, 5.5], 'laptop'], { style: 'dashed', label: 'Expired notice', labelTone: 'amber' }),
      },
      flows: [
        { route: ['f1', 'f2'], kind: 'poison', rate: 0.95 },
        { route: ['icmp'], kind: 'ping', delay: 0.65, rate: 0.8 },
      ],
    });

    // Beat 3: Packet arrives safely -> ready for connection setup messages
    const beat3 = () => ({
      entities: {
        laptop: dev(-18, 0, { form: 'laptop', w: 5, d: 5, label: 'Browser', tags: [{ text: 'Route Verified', tone: 'green', icon: 'check' }] }),
        r1: blk(-6, 0, { s: 4.0, h: 40, color: 'blue', glyph: 'router', label: ['ISP Router'] }),
        r2: blk(6, 0, { s: 4.0, h: 40, color: 'purple', glyph: 'globe', label: ['Core Router'] }),
        dst: blk(18, 0, { s: 4.6, h: 48, color: 'green', glyph: 'server', label: ['Website'], tags: [{ text: 'Arrived! Ready for Setup', tone: 'green', icon: 'check' }] }),
        card: panel(
          'Route Ready for Ordered Setup',
          [
            '= Packet arrived safely across hops',
            '= Next: Handshake establishes reliable session',
          ],
          { icon: 'check' },
        ),
      },
      links: {
        l0: lnk('laptop', 'r1', ['laptop', 'r1'], { heads: 'both' }),
        l1: lnk('r1', 'r2', ['r1', 'r2'], { heads: 'both' }),
        l2: lnk('r2', 'dst', ['r2', 'dst'], { heads: 'both', label: 'Arrives cleanly', labelTone: 'green' }),
      },
      flows: [{ route: ['l0', 'l1', 'l2'], kind: 'req', rate: 1.25, bounce: true }],
    });

    return {
      metrics: { routing: 'Hop-by-Hop', ttlGuard: 'Drops at 0', outcome: 'Arrives Ready' },
      legend: ['req', 'res', 'fail', 'ping'],
      phases: mapBeats(phases, [beat0, beat1, beat2, beat3]),
    };
  },

  // 13. TCP 3-Way Handshake: SYN -> SYN-ACK -> ACK -> Ordered Data + Retry (4 exact beats)
  13(phases) {
    const hsCard = (stepNum) =>
      panel(
        'TCP 3-Way Handshake & Order',
        [
          `${stepNum === 0 ? '= ' : ''}**1. SYN**      Browser seq=100 ->`,
          `${stepNum === 1 ? '= ' : ''}**2. SYN-ACK**  <- Server ack=101, seq=500`,
          `${stepNum === 2 ? '= ' : ''}**3. ACK**      Browser ack=501 (Ready!)`,
          `${stepNum === 3 ? '= ' : ''}**4. Stream**   Numbers order & fix drops`,
        ],
        { icon: 'layers' },
      );

    // Beat 0: Browser starts with SYN + starting number
    const beat0 = () => ({
      entities: {
        cli: dev(-15, 0, { form: 'laptop', label: 'Browser (:54321)', tags: [{ text: '1. Sends SYN seq=100', tone: 'violet' }] }),
        srv: blk(15, 0, { s: 4.6, h: 48, color: 'slab', glyph: 'server', label: ['Server (:443)'], tags: [{ text: 'Listening...', tone: 'paper' }] }),
        card: hsCard(0),
      },
      links: {
        syn: lnk('cli', 'srv', ['cli', [-15, -5.5], [15, -5.5], 'srv'], { label: '1. SYN (seq = 100)' }),
        synack: lnk('srv', 'cli', ['srv', [15, 5.5], [-15, 5.5], 'cli'], { style: 'off' }),
      },
      flows: [{ route: ['syn'], kind: 'req', rate: 0.95, maxCount: 2 }],
    });

    // Beat 1: Server confirms Browser number & sends SYN-ACK with its own number
    const beat1 = () => ({
      entities: {
        cli: dev(-15, 0, { form: 'laptop', label: 'Browser (:54321)', tags: [{ text: 'Receives seq=500', tone: 'green' }] }),
        srv: blk(15, 0, { s: 4.6, h: 48, color: 'blue', glyph: 'server', label: ['Server (:443)'], tags: [{ text: '2. Sends SYN-ACK', tone: 'green', icon: 'check' }] }),
        card: hsCard(1),
      },
      links: {
        syn: lnk('cli', 'srv', ['cli', [-15, -5.5], [15, -5.5], 'srv'], { style: 'dashed', label: '1. SYN done' }),
        synack: lnk('srv', 'cli', ['srv', [15, 5.5], [-15, 5.5], 'cli'], { label: '2. SYN-ACK (ack=101, seq=500)', labelTone: 'green' }),
      },
      flows: [{ route: ['synack'], kind: 'res', rate: 0.95, maxCount: 2 }],
    });

    // Beat 2: Browser sends final ACK -> both sides agree on starting numbers
    const beat2 = () => ({
      entities: {
        cli: dev(-15, 0, { form: 'laptop', label: 'Browser (:54321)', tags: [{ text: '3. Sends ACK ack=501', tone: 'green', icon: 'check' }] }),
        srv: blk(15, 0, { s: 4.6, h: 48, color: 'green', glyph: 'server', label: ['Server (:443)'], tags: [{ text: 'Connected!', tone: 'green', icon: 'check' }] }),
        card: hsCard(2),
      },
      links: {
        synack: lnk('srv', 'cli', ['srv', [15, 5.5], [-15, 5.5], 'cli'], { style: 'dashed', label: '2. SYN-ACK done' }),
        ack: lnk('cli', 'srv', ['cli', [-15, -5.5], [15, -5.5], 'srv'], { label: '3. ACK (ack = 501) · Ready!', labelTone: 'green' }),
      },
      flows: [{ route: ['ack'], kind: 'req', rate: 0.95, maxCount: 2 }],
    });

    // Beat 3: TCP orders numbered pieces and resends missing Segment #2
    const beat3 = () => ({
      entities: {
        cli: dev(-17, 0, { form: 'laptop', label: 'Browser' }),
        net: blk(0, 5.5, { s: 4.2, h: 40, color: 'coral', glyph: 'waves', label: ['Lossy Link'], tags: [{ text: 'Piece #2 dropped', tone: 'red', icon: 'alert' }] }),
        srv: blk(17, 0, { s: 4.6, h: 48, color: 'green', glyph: 'server', label: ['Server'], tags: [{ text: 'Ordered #1, #2, #3', tone: 'green', icon: 'check' }] }),
        card: hsCard(3),
      },
      links: {
        good: lnk('cli', 'srv', ['cli', [-17, -7], [17, -7], 'srv'], { heads: 'both', label: 'Pieces #1, Retry #2, #3 + ACKs', labelTone: 'green' }),
        drop1: lnk('cli', 'net', ['cli', [-17, 5.5], 'net'], { style: 'cut', fail: 1, label: '#2 missing -> resend', labelTone: 'red' }),
      },
      flows: [
        { route: ['drop1'], kind: 'poison', rate: 0.9, once: true },
        { route: ['good'], kind: 'req', delay: 0.35, rate: 1.2, bounce: true },
      ],
    });

    return {
      metrics: { steps: 'SYN / SYN-ACK / ACK', ordered: 'Seq Numbers', recovery: 'Auto Retry' },
      legend: ['req', 'res', 'fail'],
      phases: mapBeats(phases, [beat0, beat1, beat2, beat3]),
    };
  },

  // 14. TLS 1.3: Greeting -> Verify Identity -> Encrypted Keys Tunnel (3 exact beats)
  14(phases) {
    // Beat 0: Browser starts secure setup called TLS
    const beat0 = () => ({
      entities: {
        cli: dev(-16, 3.5, { form: 'laptop', label: 'Browser', tags: [{ text: 'Starts TLS Greeting', tone: 'violet', icon: 'lock' }] }),
        srv: blk(16, 3.5, { s: 4.4, h: 46, color: 'blue', glyph: 'server', label: ['Website', 'Server'], tags: [{ text: 'Receives ClientHello', tone: 'paper' }] }),
        ca: blk(0, -8.5, { s: 4.0, h: 40, color: 'slab', glyph: 'shieldCheck', label: ['Trusted', 'Authority'], dim: 0.4 }),
        card: panel(
          'TLS Setup (HTTPS)',
          [
            '**Step 1**  Browser sends TLS greeting',
            '# Protects privacy & verifies identity',
          ],
          { icon: 'lock' },
        ),
      },
      links: {
        hello: lnk('cli', 'srv', ['cli', 'srv'], { label: '1. TLS ClientHello' }),
        caRef: lnk('ca', 'srv', ['ca', [16, -8.5], 'srv'], { style: 'off' }),
      },
      flows: [{ route: ['hello'], kind: 'req', rate: 0.95, maxCount: 2 }],
    });

    // Beat 1: Server shows digital ID (certificate) & Browser verifies trusted CA
    const beat1 = () => ({
      entities: {
        cli: dev(-16, 4.5, { form: 'laptop', label: 'Browser', tags: [{ text: 'Trusted ID Verified!', tone: 'green', icon: 'check' }] }),
        srv: blk(16, 4.5, { s: 4.4, h: 46, color: 'blue', glyph: 'lock', label: ['Website', 'Server'], tags: [{ text: 'Shows Digital ID (Cert)', tone: 'violet' }] }),
        ca: blk(0, -8.5, { s: 4.2, h: 42, color: 'green', glyph: 'shieldCheck', label: ['Certificate', 'Authority'], tags: [{ text: 'Signed & Valid', tone: 'green', icon: 'check' }] }),
        card: panel(
          'Certificate & Identity Check',
          [
            '**Certificate**  Website proves ownership via key',
            '= **Trusted CA** Browser confirms valid name',
          ],
          { icon: 'shieldCheck' },
        ),
      },
      links: {
        cert: lnk('srv', 'cli', ['srv', 'cli'], { label: '2. Signed Certificate + Proof', labelTone: 'green' }),
        c1: lnk('ca', 'cli', ['ca', [-16, -8.5], 'cli'], { style: 'dashed', label: 'trusted roots' }),
        c2: lnk('srv', 'ca', ['srv', [16, -8.5], 'ca'], { style: 'dashed', label: 'signed by CA' }),
      },
      flows: [{ route: ['cert'], kind: 'res', rate: 1.0, maxCount: 2 }],
    });

    // Beat 2: Both sides establish encryption keys to keep request & reply private
    const beat2 = () => ({
      entities: {
        tun: zone(-19, -5.5, 19, 5.5, 'TLS 1.3 ENCRYPTED TUNNEL'),
        cli: dev(-15.5, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Session Key Ready', tone: 'green', icon: 'lock' }] }),
        sniffer: blk(0, -10.5, { s: 4.0, h: 38, color: 'coral', glyph: 'eyeOff', label: ['Eavesdropper'], tags: [{ text: 'Ciphertext Only!', tone: 'red', icon: 'ban' }] }),
        srv: blk(15.5, 0, { s: 4.4, h: 46, color: 'green', glyph: 'server', label: ['HTTPS Origin'], tags: [{ text: 'Matching Key', tone: 'green', icon: 'key' }] }),
        card: panel(
          'Encrypted Request & Reply',
          [
            '= **Shared Keys** protect message privacy',
            '= **Integrity**   detects any tampering in transit',
          ],
          { icon: 'key' },
        ),
      },
      links: {
        pipe: lnk('cli', 'srv', ['cli', 'srv'], { heads: 'both', label: 'Encrypted Tunnel · Private', labelTone: 'green' }),
        tap: lnk('sniffer', null, ['sniffer', [-0.5, -0.5]], { style: 'cut', fail: 1, label: 'unreadable' }),
      },
      flows: [
        { route: ['pipe'], kind: 'req', rate: 1.35, bounce: true },
        { route: ['tap'], kind: 'poison', rate: 0.7 },
      ],
    });

    return {
      metrics: { version: 'TLS (HTTPS)', verify: 'Digital ID + Key', cipher: 'Private Tunnel' },
      legend: ['req', 'res', 'fail'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 15. HTTP Request -> CDN Quick Copy Hit Contrast -> Cache Miss goes to Origin (3 exact beats)
  15(phases) {
    // Beat 0: Browser sends HTTP request for the exact photo page
    const beat0 = () => ({
      entities: {
        user: dev(-17, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Protected HTTP Request', tone: 'green', icon: 'lock' }] }),
        cdn: blk(0, 0, { s: 4.4, h: 46, color: 'blue', glyph: 'zap', label: ['Nearby', 'Server (CDN)'] }),
        origin: blk(17, 0, { s: 4.4, h: 48, color: 'purple', glyph: 'server', label: ['Main Site', '(Origin)'], dim: 0.35 }),
        card: panel(
          'HTTP Requests Exact Page',
          [
            '**Method + Path**  GET /photo over encrypted link',
            '# Tells the site exactly which resource we want',
          ],
          { icon: 'globe' },
        ),
      },
      links: {
        l1: lnk('user', 'cdn', ['user', 'cdn'], { label: 'GET /photo (HTTP)' }),
        l2: lnk('cdn', 'origin', ['cdn', 'origin'], { style: 'dashed', heads: 'both' }),
      },
      flows: [{ route: ['l1'], kind: 'req', rate: 1.0, maxCount: 2 }],
    });

    // Beat 1: Nearby CDN server answers quickly if it already has a copy (Cache Hit)
    const beat1 = () => ({
      entities: {
        user: dev(-17, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Fast Copy (~15 ms)', tone: 'green', icon: 'check' }] }),
        cdn: blk(0, 0, { s: 4.4, h: 46, color: 'green', glyph: 'zap', label: ['CDN Server', 'Near You'], tags: [{ text: 'HAS COPY (HIT)', tone: 'green', icon: 'check' }] }),
        origin: blk(17, 0, { s: 4.4, h: 48, color: 'slab', glyph: 'server', label: ['Main Origin'], dim: 0.5, tags: [{ text: 'Not Needed', tone: 'paper' }] }),
        card: panel(
          'Option A: Nearby CDN Copy (Cache Hit)',
          [
            '= **In Stock Near You**  CDN replies directly',
            '= Saves an entire trip across to the origin',
          ],
          { icon: 'zap' },
        ),
      },
      links: {
        l1: lnk('user', 'cdn', ['user', 'cdn'], { heads: 'both', label: 'Cached Copy · ~15 ms', labelTone: 'green' }),
        l2: lnk('cdn', 'origin', ['cdn', 'origin'], { style: 'off', label: 'skipped' }),
      },
      flows: [
        { route: ['l1'], kind: 'res', reverse: true, rate: 1.25 },
      ],
    });

    // Beat 2: Here there is no saved copy -> request goes to Origin server
    const beat2 = () => ({
      entities: {
        user: dev(-17, 0, { form: 'laptop', label: 'Browser', tags: [{ text: 'Fetches From Origin', tone: 'amber' }] }),
        cdn: blk(0, 0, { s: 4.4, h: 46, color: 'orange', glyph: 'zap', label: ['CDN Server'], tags: [{ text: 'NO COPY (MISS)', tone: 'amber', icon: 'hourglass' }] }),
        origin: blk(17, 0, { s: 4.6, h: 48, color: 'blue', glyph: 'server', label: ['Main Website', '(Origin)'], tags: [{ text: 'Supplies Answer', tone: 'green' }] }),
        card: panel(
          'Our Request: Cache Miss -> Origin',
          [
            '! Nearby CDN lacks a usable saved copy',
            '**Next**  Asks Website Main Server (Origin)',
          ],
          { icon: 'server' },
        ),
      },
      links: {
        l1: lnk('user', 'cdn', ['user', 'cdn'], { heads: 'both', label: 'GET /photo' }),
        l2: lnk('cdn', 'origin', ['cdn', 'origin'], { heads: 'both', label: 'Origin Fetch (~140 ms)' }),
      },
      flows: [{ route: ['l1', 'l2'], kind: 'slow', rate: 1.0, bounce: true }],
    });

    return {
      metrics: { protocol: 'HTTP', cdnHit: 'Nearby Copy', originMiss: 'Main Server' },
      legend: ['req', 'res', 'slow'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 16. Website Backend Routing: LB/Proxy -> App & Database -> Answer Back (3 exact beats)
  16(phases) {
    // Beat 0: Website routes request via LB & Reverse Proxy to App Server
    const beat0 = () => ({
      entities: {
        users: crowd(-21, -3.5, -15, 3.5, 8, 'Requests'),
        lb: lb(-5.5, 0, { pills: 'above', tags: [{ text: 'LB + Proxy', tone: 'green' }] }),
        a1: blk(6, -7, { s: 4, h: 44, color: 'blue', glyph: 'server', cpu: 0.34, label: ['App Server 1'], tags: [{ text: 'Assigned Work', tone: 'violet' }] }),
        a2: blk(6, 7, { s: 4, h: 44, color: 'blue', glyph: 'server', cpu: 0.28, label: ['App Server 2'] }),
        dbMain: db(19, 0, { r: 1.7, h: 40, color: 'purple', label: 'Database', dim: 0.4 }),
        card: panel(
          'Step 1: Load Balancer & Front Desk Proxy',
          [
            '**Load Balancer**  Spreads traffic across servers',
            '**Reverse Proxy**  Forwards request to App Server',
          ],
          { icon: 'server' },
        ),
      },
      links: {
        in: lnk('users', 'lb', ['users', 'lb'], { label: 'GET /photo' }),
        toA1: lnk('lb', 'a1', ['lb', [-5.5, -7], 'a1'], { label: 'assign -> App 1' }),
        toA2: lnk('lb', 'a2', ['lb', [-5.5, 7], 'a2'], { label: 'spread -> App 2' }),
        d1: lnk('a1', 'dbMain', ['a1', [19, -7], 'dbMain'], { style: 'off' }),
      },
      flows: [
        { routes: [{ path: ['in', 'toA1'] }, { path: ['in', 'toA2'] }], kind: 'req', rate: 1.25 },
      ],
    });

    // Beat 1: App server checks database for photo's details
    const beat1 = () => ({
      entities: {
        users: crowd(-21, -3.5, -15, 3.5, 8, 'Requests'),
        lb: lb(-5.5, 0, { dim: 0.65 }),
        a1: blk(6, -7, { s: 4, h: 44, color: 'blue', glyph: 'server', cpu: 0.48, label: ['App Server 1'] }),
        a2: blk(6, 7, { s: 4, h: 44, color: 'blue', glyph: 'server', cpu: 0.35, label: ['App Server 2'] }),
        dbMain: db(19, 0, { r: 1.9, h: 44, color: 'purple', cpu: 0.62, label: 'Photo DB', tags: [{ text: 'Looks Up Photo Details', tone: 'green', icon: 'database' }] }),
        card: panel(
          'Step 2: App Server Queries Database',
          [
            '**Catalogue Check**  Looks up photo file & caption',
            '= Prepares the full webpage reply',
          ],
          { icon: 'database' },
        ),
      },
      links: {
        in: lnk('users', 'lb', ['users', 'lb'], { style: 'dashed' }),
        toA1: lnk('lb', 'a1', ['lb', [-5.5, -7], 'a1'], { style: 'dashed' }),
        d1: lnk('a1', 'dbMain', ['a1', [19, -7], 'dbMain'], { heads: 'both', label: 'Query Photo Details' }),
        d2: lnk('a2', 'dbMain', ['a2', [19, 7], 'dbMain'], { heads: 'both' }),
      },
      flows: [
        { routes: [{ path: ['d1'] }, { path: ['d2'] }], kind: 'write', rate: 1.35, bounce: true },
      ],
    });

    // Beat 2: App server sends answer back through website front desk
    const beat2 = () => ({
      entities: {
        users: crowd(-21, -3.5, -15, 3.5, 8, 'Back Out'),
        lb: lb(-5.5, 0, { tags: [{ text: 'Forwards Reply Back', tone: 'green', icon: 'check' }] }),
        a1: blk(6, 0, { s: 4.2, h: 46, color: 'green', glyph: 'server', cpu: 0.25, label: ['App Server'], tags: [{ text: 'Packages Photo Reply', tone: 'green', icon: 'check' }] }),
        dbMain: db(19, 0, { r: 1.7, h: 40, color: 'purple', label: 'Photo DB', dim: 0.55 }),
        card: panel(
          'Step 3: Answer Goes Back Out',
          [
            '= App Server wraps photo info in HTTP reply',
            '= Exits back through Front Desk Proxy -> Internet',
          ],
          { icon: 'replay' },
        ),
      },
      links: {
        out1: lnk('users', 'lb', ['users', 'lb'], { heads: 'both', label: '<- Return to Internet', labelTone: 'green' }),
        out2: lnk('lb', 'a1', ['lb', 'a1'], { heads: 'both', label: '<- Reply Packet', labelTone: 'green' }),
        dbL: lnk('a1', 'dbMain', ['a1', 'dbMain'], { style: 'off' }),
      },
      flows: [{ route: ['out1', 'out2'], kind: 'res', reverse: true, rate: 1.25 }],
    });

    return {
      metrics: { frontDesk: 'LB + Proxy', lookup: 'App -> DB', reply: '200 OK Exit' },
      legend: ['req', 'write', 'res'],
      phases: mapBeats(phases, [beat0, beat1, beat2]),
    };
  },

  // 17. Equipment Recap: Modem/Hub -> Switch/AP -> Router -> Firewall/LB (4 exact beats)
  17(phases) {
    // Beat 0: Modem carries bits on a line; Hub repeats signals across ports
    const beat0 = () => ({
      entities: {
        devA: dev(-18, 0, { form: 'laptop', w: 4.8, d: 4.8, label: 'Device A' }),
        modem: blk(-5, 0, { s: 3.8, h: 36, color: 'amber', glyph: 'signal', label: ['Modem'], tags: [{ text: 'Carries Line Bits', tone: 'paper' }] }),
        hub: blk(7, 0, { s: 3.8, h: 36, color: 'slab', glyph: 'radio', label: ['Hub'], tags: [{ text: 'Repeats to ALL Ports', tone: 'amber', icon: 'alert' }] }),
        p1: blk(19, -7.5, { s: 3.6, h: 32, color: 'green', glyph: 'server', label: ['Port 1'] }),
        p2: blk(19, 7.5, { s: 3.6, h: 32, color: 'slab', glyph: 'tv', label: ['Port 2 (Also Hears)'] }),
        card: panel(
          '1. Modem & Repeater Hub',
          [
            '**Modem**  Modulates bits across a line',
            '**Hub**    Shouts every signal to every port',
          ],
          { icon: 'radio' },
        ),
      },
      links: {
        m: lnk('devA', 'modem', ['devA', 'modem'], { label: 'line bits' }),
        h: lnk('modem', 'hub', ['modem', 'hub'], { label: 'signal' }),
        o1: lnk('hub', 'p1', ['hub', [7, -7.5], 'p1'], { style: 'dashed' }),
        o2: lnk('hub', 'p2', ['hub', [7, 7.5], 'p2'], { style: 'dashed' }),
      },
      flows: [{ fanout: true, routes: [{ path: ['m', 'h', 'o1'] }, { path: ['m', 'h', 'o2'] }], kind: 'ping', rate: 0.9 }],
    });

    // Beat 1: Switch / Wi-Fi AP learns ports & delivers to right device on LAN
    const beat1 = () => ({
      entities: {
        devA: dev(-16.5, 0, { form: 'laptop', w: 5.0, d: 5.0, label: 'Laptop' }),
        ap: blk(-4.5, -5.5, { s: 3.8, h: 36, color: 'blue', glyph: 'wifi', label: ['Wi-Fi AP'], tags: [{ text: 'Wireless LAN', tone: 'violet' }] }),
        sw: blk(-4.5, 5.5, { s: 4.0, h: 38, color: 'blue', glyph: 'network', label: ['L2 Switch'], tags: [{ text: 'Targeted Unicast!', tone: 'green', icon: 'check' }] }),
        target: blk(14, 5.5, { s: 4.0, h: 42, color: 'green', glyph: 'router', label: ['Target Device'] }),
        other: blk(14, -6.5, { s: 3.6, h: 30, color: 'slab', glyph: 'tv', label: ['Other (Quiet)'], dim: 0.45 }),
        card: panel(
          '2. Wi-Fi AP & L2 Switch',
          [
            '**Wi-Fi AP**  Connects wireless devices to LAN',
            '**Switch**    Learns ports -> sends where it belongs',
          ],
          { icon: 'network' },
        ),
      },
      links: {
        w1: lnk('devA', 'ap', ['devA', [-16.5, -5.5], 'ap'], { label: 'wireless' }),
        w2: lnk('ap', 'sw', ['ap', 'sw'], { label: 'to switch' }),
        s1: lnk('sw', 'target', ['sw', 'target'], { heads: 'both', label: 'exact port!', labelTone: 'green' }),
        s2: lnk('sw', 'other', ['sw', [5, -6.5], 'other'], { style: 'off' }),
      },
      flows: [{ route: ['w1', 'w2', 's1'], kind: 'req', rate: 1.25 }],
    });

    // Beat 2: Router takes over when destination is on a different network
    const beat2 = () => ({
      entities: {
        lan: dev(-16.5, 0, { form: 'laptop', w: 4.8, d: 4.8, label: 'Local Net' }),
        rtr: blk(0, 0, { s: 4.4, h: 44, color: 'orange', glyph: 'router', label: ['Router (L3)', 'Between Nets'], tags: [{ text: 'Checks Dst IP Path', tone: 'green' }] }),
        remote: blk(16.5, 0, { s: 4.4, h: 46, color: 'purple', glyph: 'globe', label: ['Different', 'Network'] }),
        card: panel(
          '3. Router Crosses Between Networks',
          [
            '**Switch**  Stays inside ONE local network',
            '= **Router**  Reads Dst IP to choose next network path',
          ],
          { icon: 'route' },
        ),
      },
      links: {
        l1: lnk('lan', 'rtr', ['lan', 'rtr'], { heads: 'both', label: 'local network' }),
        l2: lnk('rtr', 'remote', ['rtr', 'remote'], { heads: 'both', label: 'next network IP path', labelTone: 'green' }),
      },
      flows: [{ route: ['l1', 'l2'], kind: 'req', rate: 1.25, bounce: true }],
    });

    // Beat 3: Website Firewall screens incoming traffic & directs to server
    const beat3 = () => ({
      entities: {
        wan: blk(-16.5, -5.5, { s: 4.2, h: 42, color: 'blue', glyph: 'globe', label: ['Photo Request'], tags: [{ text: 'Allowed', tone: 'green' }] }),
        attacker: blk(-16.5, 6.5, { s: 4, h: 38, color: 'coral', glyph: 'skull', label: ['Bad Traffic'], tags: [{ text: 'Blocked!', tone: 'red', icon: 'alert' }] }),
        fw: blk(-2, 0, { s: 4.4, h: 52, color: 'coral', glyph: 'shield', label: ['Firewall'], tags: [{ text: 'Screens Traffic', tone: 'paper' }] }),
        proxy: lb(9.5, 0, { s: 3.8, h: 40, label: ['Proxy / LB'] }),
        srv: blk(20.5, 0, { s: 4.2, h: 46, color: 'green', glyph: 'server', label: ['Service'] }),
        card: panel(
          '4. Website Screening & Routing',
          [
            '**Firewall**  Checks rules & drops bad packets',
            '**Proxy/LB**  Directs allowed work to server',
          ],
          { icon: 'shield' },
        ),
      },
      links: {
        ok: lnk('wan', 'fw', ['wan', [-9, -5.5], 'fw'], { heads: 'both', label: 'allowed :443', labelTone: 'green' }),
        bad: lnk('attacker', 'fw', ['attacker', [-9, 6.5], 'fw'], { style: 'cut', fail: 1, label: 'blocked', labelTone: 'red' }),
        next: lnk('fw', 'proxy', ['fw', 'proxy'], { heads: 'both' }),
        fin: lnk('proxy', 'srv', ['proxy', 'srv'], { heads: 'both', label: 'forward' }),
      },
      flows: [
        { route: ['ok', 'next', 'fin'], kind: 'req', rate: 1.25 },
        { route: ['bad'], kind: 'poison', rate: 0.9 },
      ],
    });

    return {
      metrics: { lan: 'Switch + AP', wan: 'Router (IP)', edge: 'Firewall + LB' },
      legend: ['ping', 'req', 'fail'],
      phases: mapBeats(phases, [beat0, beat1, beat2, beat3]),
    };
  },

  // 18. End-to-End Answer Return & Webpage Render (2 exact beats)
  18(phases) {
    // Beat 0: Routers forward answer back in packets -> TCP reassembles
    const returnBeat = () => ({
      entities: {
        user: dev(-20, 0, { form: 'laptop', w: 5.4, d: 5.4, label: 'Browser', tags: [{ text: 'TCP Reassembles...', tone: 'violet' }] }),
        nat: blk(-8.5, 0, { s: 3.8, h: 38, color: 'orange', glyph: 'router', label: ['Home NAT'] }),
        net: blk(3.5, 0, { s: 4.0, h: 42, color: 'blue', glyph: 'waypoints', label: ['Routers', '(Return)'] }),
        srv: blk(16.5, 0, { s: 4.6, h: 48, color: 'green', glyph: 'server', label: ['Website', 'Origin/CDN'], tags: [{ text: 'Sending Packets', tone: 'green' }] }),
        card: panel(
          'Answer Returns as Numbered Packets',
          [
            '**Routers**  Use return address to forward home',
            '**TCP**      Puts arriving pieces back in order',
            '**TLS**      Browser decrypts the protected reply',
          ],
          { icon: 'workflow' },
        ),
      },
      links: {
        l1: lnk('user', 'nat', ['user', 'nat'], { heads: 'both', label: 'TCP puts in order', labelTone: 'green' }),
        l2: lnk('nat', 'net', ['nat', 'net'], { heads: 'both' }),
        l3: lnk('net', 'srv', ['net', 'srv'], { heads: 'both', label: '<- reply pieces' }),
      },
      flows: [{ route: ['l1', 'l2', 'l3'], kind: 'res', reverse: true, rate: 1.35 }],
    });

    // Beat 1: Browser reads instructions, fetches subresources & draws the photo
    const renderBeat = () => ({
      entities: {
        user: dev(-16, 0, {
          form: 'laptop',
          w: 5.8,
          d: 5.8,
          screen: 'photo',
          label: 'Photo Displayed!',
          tags: [{ text: '200 OK · Photo Loaded', tone: 'green', icon: 'check' }],
        }),
        cdn: blk(0, 0, { s: 4.4, h: 46, color: 'green', glyph: 'zap', label: ['Edge Cache'], tags: [{ text: 'CSS + Img', tone: 'green' }] }),
        origin: blk(16, 0, { s: 4.4, h: 48, color: 'blue', glyph: 'server', label: ['Origin + DB'] }),
        card: panel(
          'Where the Time Went (~120 ms)',
          ['Every step worked together for one photo:'],
          {
            icon: 'timer',
            chart: 'bars',
            bars: [
              { label: 'DNS Cache', from: 0, to: 0.04, tone: 'violet', note: '2 ms' },
              { label: 'TCP + TLS', from: 0.04, to: 0.27, tone: 'blue', note: '28 ms' },
              { label: 'Network Hop', from: 0.27, to: 0.54, tone: 'amber', note: '32 ms' },
              { label: 'App + DB', from: 0.54, to: 0.85, tone: 'green', note: '38 ms' },
              { label: 'Assets DL', from: 0.85, to: 1.0, tone: 'green', bold: true, note: '20 ms' },
            ],
          },
        ),
      },
      links: {
        h1: lnk('user', 'cdn', ['user', 'cdn'], { heads: 'both', label: 'HTML + CSS + Photo', labelTone: 'green' }),
        h2: lnk('cdn', 'origin', ['cdn', 'origin'], { heads: 'both', style: 'dashed', label: 'extra assets' }),
      },
      flows: [{ routes: [{ path: ['h1'] }, { path: ['h1', 'h2'] }], rate: 1.45, bounce: true }],
    });

    return {
      metrics: { totalRtt: '~120 ms', stack: 'DHCP->DNS->TLS->HTTP', status: 'Photo Rendered' },
      legend: ['res', 'req'],
      phases: mapBeats(phases, [returnBeat, renderBeat]),
    };
  },
};

export function enhanceWalkthroughStep(sceneNum, originalPhases) {
  const fn = BUILDERS[sceneNum];
  if (!fn) {
    return { metrics: null, legend: ['req', 'res'], phases: originalPhases };
  }
  return fn(originalPhases);
}

export function buildIntroScenes(sceneNum, beats) {
  const fn = BUILDERS[sceneNum];
  if (!fn) return beats.map(() => null);
  const built = fn(beats.map((b) => ({ caption: b })));
  return built.phases.map((p) => p.scene);
}
