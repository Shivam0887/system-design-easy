import { dnsCues, dnsDuration } from '../motion/dns.js';

// The diagonal alternates down the portrait frame. Both models and the
// connecting packet stay inside the same shot for the entire exchange.
function object(id, model, label, tone, x, y) {
  return { id, type: 'shortObject', model, label, tone, x, y, compactLabel: true };
}

const laptop = () => object('you', 'laptop', 'Your laptop', 'blue', -78, -32);
const destination = (id, model, label, tone) => object(id, model, label, tone, 82, 34);
const token = (id, icon, tone) => ({ id, icon, tone });

function wire(from, to, tone = 'blue') {
  return { id: 'link', from: [from, 'right'], to: [to, 'top'], tone, returnTone: 'mint', pulse: false };
}

function travel(packet, reverse = false, start = .12, end = .9) {
  return { type: 'packet', edge: 'link', packet, start, end, reverse };
}

function beat(caption, duration, animation = {}) {
  return { caption, duration, holdMs: 140, ...animation };
}

function scene({ short, title, layer, tone, nodes, edge, packets, phases, note, motion, endHoldMs = 220 }) {
  return {
    short, title, layer, layerTone: tone,
    speaker: phases.map(phase => phase.caption).join(' '),
    body: [note],
    diagram: {
      ariaLabel: title + ' ' + note,
      fitOptions: { mode: 'fixed', scale: 1.8 },
      fitInFrame: true,
      focusEdges: true,
      endHoldMs, motion,
      nodes, edges: edge ? [edge] : [], packets, phases,
    },
  };
}

export const internetReel = {
  id: 'internet-reel',
  title: 'How the Internet Works · Reel',
  category: 'Vertical short',
  aspect: '9:16',
  autoAdvance: true,
  steps: [
    scene({
      short: 'Open a trail photo', title: 'Where does this photo come from?',
      layer: 'First hop', tone: 'blue',
      nodes: [laptop(), destination('home', 'router', 'Home router', 'mint')],
      edge: wire('you', 'home'), packets: [token('radio', 'wifi', 'blue')],
      phases: [
        beat('Tap a trail photo. The file is on a server. How does it reach your screen?', 4100, { activeNodes: ['you'] }),
        beat('Your first message crosses the room over Wi-Fi.', 3600, {
          activeNodes: ['home'], tracks: [{ type: 'edgeDraw', edge: 'link', end: .3 }, travel('radio')],
        }),
      ],
      note: 'This example starts with an empty cache. Wi-Fi carries the first message to the home router, which forwards it toward the internet provider.',
    }),
    scene({
      short: 'Find the address', title: 'A name needs an address.',
      layer: 'DNS', tone: 'violet',
      nodes: [], packets: [], motion: 'dns', endHoldMs: 150,
      phases: dnsCues.map((cue, i) => ({
        caption: cue.caption, holdMs: 0,
        duration: Math.round(((dnsCues[i+1]?.start ?? (dnsDuration - .15)) - cue.start) * 1000),
      })),
      note: 'A DNS resolver returns a cached answer or queries name servers to find one. The line shows the exchange across the network. The hostname is illustrative.',
    }),
    scene({
      short: 'Cross the networks', title: 'Who picks the next hop?',
      layer: 'Routing', tone: 'amber',
      nodes: [object('router', 'router', 'Provider router', 'mint', -78, -32), destination('network', 'network', 'Next network', 'amber')],
      edge: wire('router', 'network', 'amber'), packets: [token('packet', 'package', 'amber')],
      phases: [
        beat('Each packet carries its destination IP address.', 3300, { activeNodes: ['router'] }),
        beat('Each router checks that address and sends the packet one hop closer.', 4700, {
          activeNodes: ['network'], tracks: [{ type: 'edgeDraw', edge: 'link', end: .32 }, travel('packet', false, .2, .94)],
        }),
      ],
      note: 'A router chooses a next hop using its forwarding table. A path can cross several independently operated networks.',
    }),
    scene({
      short: 'Secure the connection', title: 'Can we trust this connection?',
      layer: 'TLS', tone: 'mint',
      nodes: [laptop(), destination('site', 'server', 'Photo server', 'violet')],
      edge: wire('you', 'site', 'violet'), packets: [token('proof', 'lock', 'mint')],
      phases: [
        beat('The server proves its identity. Your browser checks the certificate for this site.', 4900, {
          activeNodes: ['site'], edgeStates: { link: 'return' }, tracks: [travel('proof', true)],
        }),
        beat('Both ends derive keys to encrypt the photo request and reply.', 4400, {
          activeNodes: ['you', 'site'], edgeStates: { link: 'encrypted' }, nodeStates: { you: { secured: true } },
        }),
      ],
      note: 'This visit uses HTTPS over TCP and TLS. The browser checks the certificate chain, hostname and proof that the server holds the corresponding private key.',
    }),
    scene({
      short: 'Request the image', title: 'Send me the trail photo.',
      layer: 'HTTP', tone: 'blue',
      nodes: [laptop(), destination('site', 'server', 'Photo server', 'violet')],
      edge: wire('you', 'site'), packets: [token('get', 'mail', 'blue'), token('data', 'package', 'mint')],
      phases: [
        beat('Inside the encrypted connection, the browser asks for the image file.', 4200, {
          activeNodes: ['site'], edgeStates: { link: 'encrypted' }, nodeStates: { you: { secured: true } }, tracks: [travel('get')],
        }),
        beat('The server replies. Packets carry the image bytes back in pieces.', 4600, {
          activeNodes: ['site'], edgeStates: { link: 'return' }, nodeStates: { you: { secured: true } },
          tracks: [travel('data', true, .02, .32), travel('data', true, .35, .64), travel('data', true, .67, .98)],
        }),
      ],
      note: 'The request names the image resource. On a successful response the server sends image data, which the transport and network layers carry in smaller units.',
    }),
    scene({
      short: 'Paint the pixels', title: 'The trail comes into view.',
      layer: 'Browser', tone: 'mint',
      nodes: [laptop(), destination('site', 'server', 'Photo server', 'violet')],
      edge: wire('you', 'site'), packets: [token('last', 'package', 'mint')],
      phases: [
        beat('TCP puts the bytes in order and recovers missing pieces when needed.', 4600, {
          activeNodes: ['you'], nodeStates: { you: { secured: true } }, edgeStates: { link: 'return' }, tracks: [travel('last', true)],
        }),
        beat('Your browser decodes those bytes and paints the trail on your screen.', 4500, {
          activeNodes: ['you'], dimNodes: ['site'], nodeStates: { you: { secured: true } },
          tracks: [{ type: 'photoReveal', node: 'you', start: .06, end: .52 }],
        }),
      ],
      note: 'The browser decrypts the response, decodes the image format, and paints pixels in the page. The landscape appears on the same laptop that started the request.',
    }),
  ],
};
