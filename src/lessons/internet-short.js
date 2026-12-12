const browser = { id: 'browser', model: 'laptop', tone: 'blue', label: 'Your browser' };
const router = { id: 'router', model: 'router', tone: 'amber', label: 'Home router' };
const network = { id: 'network', model: 'network', tone: 'mint', label: 'Internet routers' };
const server = { id: 'server', model: 'server', tone: 'violet', label: 'Web server' };
const endHoldMs = 500;
const beatHoldMs = 400;

function link(id, from, to, tone = 'blue') {
  return { id, from, to, tone, returnTone: 'mint', straight: true, pulse: false };
}

function travel(edge, packet, { reverse = false, start = .14, end = .87 } = {}) {
  return [
    { type: 'edgeDraw', edge, reverse, start: Math.max(0, start - .1), end: start + (end - start) * .46 },
    { type: 'packet', edge, packet, reverse, start, end },
  ];
}

function scene({ title, nodes, portraitOrder = nodes.map(({ id }) => id), portraitDepth, portraitLabels = {}, edges, packets, beats, ariaLabel }) {
  const center = (nodes.length - 1) / 2;
  const portrait = Object.fromEntries(portraitOrder.map((id, i) => {
    const depth = portraitDepth?.[i] ?? (i - center) * (nodes.length === 3 ? 124 : 126);
    return [id, {
      x: depth, y: depth, labelPos: 'right', labelDx: 15, labelDy: 0,
      ...(id === 'browser' ? { model: 'phone', label: 'On your phone' } : {}),
      ...(portraitLabels[id] ? { label: portraitLabels[id] } : {}),
    }];
  }));
  return {
    title,
    short: title,
    speaker: beats.map(({ voiceover }) => voiceover).join(' '),
    diagram: {
      ariaLabel,
      focusEdges: true,
      endHoldMs,
      nodes: nodes.map((node, index) => {
        const side = (index - center) * (nodes.length === 3 ? 103 : 148);
        return { ...node, type: 'shortObject', x: side, y: -side, labelDy: 22 };
      }),
      portrait: { nodes: portrait },
      edges,
      packets,
      phases: beats.map(({ seconds, ...beat }, index) => ({
        ...beat,
        holdMs: beatHoldMs,
        duration: seconds * 1000 - beatHoldMs - (index === beats.length - 1 ? endHoldMs : 0),
      })),
    },
  };
}

export const internetShortLesson = {
  id: 'internet-short',
  title: 'How the Internet Works · Short',
  category: '2½-minute version',
  autoAdvance: true,
  steps: [
    scene({
      title: 'One tap starts a trip',
      ariaLabel: 'The first route shows a letter going to a library and a photo being sent back.',
      nodes: [{ ...browser, label: 'You' }, { id: 'library', model: 'library', label: 'Library', tone: 'violet' }],
      edges: [link('mail', 'browser', 'library')],
      packets: [
        { id: 'letter', icon: 'mail', tone: 'blue' },
        { id: 'photo', icon: 'image', tone: 'mint' },
      ],
      beats: [
        {
          id: 'request-letter', seconds: 12, caption: 'A letter needs the library’s address.',
          voiceover: 'Photo pe tap karte hi woh screen par kaise aati hai? Socho library mein ek photo hai. Uska address dhoondho aur letter bhejo.',
          activeNodes: ['browser', 'library'],
          tracks: travel('mail', 'letter'),
        },
        {
          id: 'photo-letter', seconds: 12, caption: 'The library sends you a copy.',
          voiceover: 'Letter mein likho, mujhe ye photo chahiye. Library photo ki copy wapas bhejti hai. Internet par tumhara browser bhi kuch aisa hi karta hai.',
          activeNodes: ['library', 'browser'],
          tracks: travel('mail', 'photo', { reverse: true }),
        },
      ],
    }),
    scene({
      title: 'Get your device online',
      ariaLabel: 'Your browser reaches the internet through a Wi-Fi router and an internet provider.',
      nodes: [browser, router, { ...network, label: 'Internet provider' }],
      portraitLabels: { network: 'Your provider' },
      edges: [link('wifi', 'browser', 'router'), link('uplink', 'router', 'network')],
      packets: [{ id: 'signal', icon: 'wifi', tone: 'blue' }, { id: 'data', icon: 'package', tone: 'blue' }],
      beats: [
        {
          id: 'wifi', seconds: 9, caption: 'Wi-Fi carries the message to your router.',
          voiceover: 'Ghar par phone ya laptop Wi-Fi se router tak message bhejta hai. Ye message ke safar ka pehla stop hai.',
          activeNodes: ['browser', 'router'], dimNodes: ['network'],
          tracks: travel('wifi', 'signal'),
        },
        {
          id: 'provider', seconds: 9, caption: 'Your provider connects you to other networks.',
          voiceover: 'Router message tumhare internet provider ko deta hai. Provider ke through message ghar ke network se bahar ja sakta hai.',
          activeNodes: ['router', 'network'],
          edgeStates: { wifi: 'active' },
          tracks: travel('uplink', 'data'),
        },
      ],
    }),
    scene({
      title: 'Find the website’s address',
      ariaLabel: 'The browser asks the DNS address book for a website, and receives an IP address.',
      nodes: [browser, { id: 'dns', model: 'directory', tone: 'violet', label: 'DNS address book' }],
      edges: [link('lookup', 'browser', 'dns')],
      packets: [{ id: 'name', icon: 'globe', tone: 'blue' }, { id: 'address', icon: 'pin', tone: 'mint' }],
      beats: [
        {
          id: 'name', seconds: 11, caption: 'The browser asks DNS where the website is.',
          voiceover: 'Browser ko website ka naam pata hai. Agar address saved nahi hai, woh DNS se poochta hai. DNS ko internet ki address book samjho.',
          activeNodes: ['browser', 'dns'],
          tracks: travel('lookup', 'name'),
        },
        {
          id: 'address', seconds: 11, caption: 'DNS sends back the website’s IP address.',
          voiceover: 'DNS naam se IP address dhoondh kar browser ko bhejta hai. Ye number internet par destination batata hai, jaise envelope par likha hua address.',
          activeNodes: ['dns', 'browser'],
          tracks: travel('lookup', 'address', { reverse: true }),
        },
      ],
    }),
    scene({
      title: 'Follow the path',
      ariaLabel: 'A packet moves from the home router through internet routers toward the website server.',
      nodes: [router, network, server],
      edges: [link('first-hop', 'router', 'network'), link('last-hop', 'network', 'server')],
      packets: [{ id: 'packet', icon: 'package', tone: 'blue' }],
      beats: [
        {
          id: 'packet', seconds: 12, caption: 'A packet is a small piece of data.',
          voiceover: 'Message chhote tukdon mein travel karta hai. Inhe packets kehte hain. Ghar ka router packet par destination address padhta hai aur use aage bhejta hai.',
          activeNodes: ['router', 'network'], dimNodes: ['server'],
          tracks: travel('first-hop', 'packet'),
        },
        {
          id: 'handoff', seconds: 12, caption: 'Each router picks the next stop.',
          voiceover: 'Har router ek sorting centre jaisa hai. Woh address dekh kar agla stop choose karta hai. Aise handoffs hote hote message website tak pahunchta hai.',
          activeNodes: ['network', 'server'],
          edgeStates: { 'first-hop': 'active' },
          tracks: travel('last-hop', 'packet'),
        },
      ],
    }),
    scene({
      title: 'Ask for the photo',
      ariaLabel: 'The browser starts a secure conversation, checks the website’s identity and requests the photo page.',
      nodes: [browser, server],
      edges: [link('web', 'browser', 'server', 'violet')],
      packets: [
        { id: 'hello', icon: 'lock', tone: 'violet' },
        { id: 'identity', icon: 'server', tone: 'mint' },
        { id: 'request', icon: 'send', tone: 'violet' },
      ],
      beats: [
        {
          id: 'connect', seconds: 9, caption: 'First, open a secure connection.',
          voiceover: 'Photo maangne se pehle browser server se secure connection shuru karne ko kehta hai. Jaise message ke liye sealed envelope ready karna.',
          activeNodes: ['browser', 'server'],
          tracks: travel('web', 'hello'),
        },
        {
          id: 'identity', seconds: 9, caption: 'The browser checks the website’s digital ID.',
          voiceover: 'Server apni digital ID dikhata hai. Browser check karta hai ki ye wahi website hai jisse tum connect karna chahte ho.',
          activeNodes: ['server', 'browser'],
          tracks: travel('web', 'identity', { reverse: true }),
        },
        {
          id: 'ask', seconds: 9, caption: '“Please send the photo.”',
          voiceover: 'Ab browser bolta hai, mujhe photo bhej do. Ye web request secure connection se jaati hai. Yahi hai HTTPS.',
          activeNodes: ['browser', 'server'],
          nodeStates: { browser: { secured: true } },
          edgeStates: { web: 'encrypted' },
          tracks: [{ type: 'packet', edge: 'web', packet: 'request', start: .14, end: .87 }],
        },
      ],
    }),
    scene({
      title: 'Watch the photo come back',
      ariaLabel: 'The server sends data back through the internet, then the photo appears on the browser screen.',
      nodes: [browser, network, server],
      portraitOrder: ['server', 'network', 'browser'],
      portraitDepth: [-124, -14, 124],
      edges: [link('return-route', 'server', 'network', 'mint'), link('home-route', 'network', 'browser', 'mint')],
      packets: [{ id: 'data', icon: 'package', tone: 'mint' }, { id: 'photo', icon: 'image', tone: 'mint' }],
      beats: [
        {
          id: 'reply', seconds: 11, caption: 'The server sends the photo data back.',
          voiceover: 'Server photo ka data wapas bhejta hai. Reply bhi packets mein aata hai. Is baar routers unhe tumhare device ki taraf bhejte hain.',
          activeNodes: ['server', 'network'], dimNodes: ['browser'],
          tracks: travel('return-route', 'data'),
        },
        {
          id: 'deliver', seconds: 10, caption: 'The data reaches your browser.',
          voiceover: 'Data tumhare device tak pahunchta hai. Browser ko ab woh information mil gayi hai jisse photo screen par dikha sake.',
          activeNodes: ['network', 'browser'],
          edgeStates: { 'return-route': 'active' },
          tracks: travel('home-route', 'photo'),
        },
        {
          id: 'show', seconds: 14, caption: 'Find it. Ask for it. See it.',
          voiceover: 'Aur ye rahi photo. Letter wali story yaad hai? Pehle address mila, phir message gaya, aur phir reply aaya. Internet par yahi trip tumhe kuch seconds mein dikhti hai.',
          activeNodes: ['browser'], dimNodes: ['network', 'server'],
          nodeStates: { browser: { showPhoto: true } },
        },
      ],
    }),
  ],
};
