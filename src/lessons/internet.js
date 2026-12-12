/*============================================================================
  TOPIC: How the Internet Works (Mapped to the TCP/IP Model)
  18 focused, sequential 2.5D isometric diagrams following a web request from browser to server.
  The stage introduces one idea at a time and lecture notes add protocol detail.

  Includes spacious landscape (16:9 / 4:3) and tall vertical (9:16 / 4:5)
  layouts so YouTube, Instagram Reels, and YouTube Shorts stay crisp and
  uncongested.

  Color discipline (one color per TCP/IP layer):
    - blue   : Application layer + end-user devices (DHCP, DNS, HTTP)
    - mint   : Transport layer (TCP, QUIC, responses)
    - amber  : Internet layer (IP, NAT, BGP, routers)
    - coral  : Link / Physical layer (ARP, switches, modems, submarine fiber)
    - violet : Layer 4.5 Encryption (TLS 1.3, CA trust, Reverse Proxy TLS)
    - stone  : Structural / neutral context
============================================================================*/

import { classroomSteps } from './internet-classroom.js';
import { enhanceWalkthroughStep } from './internet-scenes.js';

const letterTrip = {
  ariaLabel: 'A house sends a letter to the library. The library sends a photo back.',
  focusEdges: true,
  nodes: [
    { id: 'reader', type: 'house', x: -54, y: 54, tone: 'blue', label: 'Your home' },
    { id: 'library', type: 'postOffice', x: 56, y: -56, tone: 'violet', label: 'Library', signText: 'LIBRARY' },
  ],
  edges: [{ id: 'mail', from: 'reader', to: 'library', straight: true, pulse: false, tone: 'blue', returnTone: 'mint' }],
  packets: [
    { id: 'letter', label: 'Please send me the photo', tone: 'blue' },
    { id: 'photo', label: 'A copy of the photo', tone: 'mint' },
  ],
  phases: [
    {
      id: 'address', duration: 4500,
      caption: 'You know the library’s name. First, look up its street address.',
      activeNodes: ['reader'],
    },
    {
      id: 'mail', duration: 4600,
      caption: 'Write “Please send me the photo” and mail the letter to the library.',
      activeNodes: ['reader', 'library'],
      edgeStates: { mail: 'active' },
      tracks: [{ type: 'packet', packet: 'letter', edge: 'mail', start: 0.08, end: 0.94 }],
    },
    {
      id: 'copy', duration: 4800,
      caption: 'The library reads your letter and sends a copy of the photo back to you.',
      activeNodes: ['library', 'reader'],
      edgeStates: { mail: 'return' },
      tracks: [{ type: 'packet', packet: 'photo', edge: 'mail', reverse: true, start: 0.08, end: 0.94 }],
    },
  ],
  portrait: {
    nodes: {
      reader: { x: -56, y: -56, labelPos: 'right' },
      library: { x: 59, y: 59, labelPos: 'right' },
    },
  },
};

const pageTrip = {
  ariaLabel: 'A web server sends page data through internet routers and a home router to the browser, which displays the photo.',
  focusEdges: true,
  nodes: [
    { id: 'browser', type: 'laptop', x: -122, y: 122, tone: 'blue', label: 'Your browser', hideStatusPill: true, photo: true },
    { id: 'home', type: 'router', x: -48, y: 48, tone: 'coral', label: 'Home router', showArcs: true },
    { id: 'network', type: 'routerNetwork', x: 36, y: -36, tone: 'amber', label: 'Internet routers', labelDy: 34 },
    { id: 'server', type: 'server', kind: 'web', x: 136, y: -136, tone: 'violet', label: 'Web server' },
  ],
  edges: [
    { id: 'local', from: 'browser', to: 'home', tone: 'blue', returnTone: 'mint', straight: true, pulse: false },
    { id: 'network', from: 'home', to: 'network', tone: 'blue', returnTone: 'mint', straight: true, pulse: false },
    { id: 'remote', from: 'network', to: 'server', tone: 'blue', returnTone: 'mint', straight: true, pulse: false },
  ],
  packets: [
    { id: 'reply', label: 'Page data', tone: 'mint' },
  ],
  phases: [
    {
      id: 'reply', duration: 6300,
      caption: 'The server sends the reply in small pieces. Follow the arrows back to your browser.',
      activeNodes: ['server', 'network', 'home', 'browser'],
      edgeStates: { remote: 'return', network: 'return', local: 'return' },
      tracks: [
        { type: 'packet', packet: 'reply', edge: 'remote', reverse: true, start: 0.04, end: 0.33 },
        { type: 'packet', packet: 'reply', edge: 'network', reverse: true, start: 0.33, end: 0.64 },
        { type: 'packet', packet: 'reply', edge: 'local', reverse: true, start: 0.64, end: 0.96 },
      ],
    },
    {
      id: 'render', duration: 5700,
      caption: 'The browser reads the page instructions, fetches any extra files, and shows the photo.',
      activeNodes: ['browser'],
      dimNodes: ['home', 'network', 'server'],
      nodeStates: { browser: { loaded: true, showPhoto: true } },
    },
  ],
  portrait: {
    nodes: {
      browser: { x: -148, y: -148, labelPos: 'right' },
      home: { x: -54, y: -54, labelPos: 'right' },
      network: { x: 47, y: 47, labelPos: 'right', labelDy: 0 },
      server: { x: 151, y: 151, labelPos: 'right' },
    },
  },
};

const technicalReference = {
  id: 'internet',
  title: 'How the Internet Works',
  category: 'Core Networking',
  summary:
    'Follow a web request from your browser to a server and back, then take a closer look at the networks and protocols along the way.',
  minutes: 8,
  level: 'Beginner to System Design',
  steps: [
    /* =======================================================================
       STEP 01 - A Web Request and Its Reply
       =======================================================================*/
    {
      short: "Open a web page",
      part: 'PART 0',
      layer: 'The web',
      layerTone: 'stone',
      plainEnglish: 'Follow a request from your browser to a web server, then watch the reply come back.',
      title: 'How a web page reaches you',
      body: [
        'Say you open a photo on a website. Your <b>browser</b> asks a <b>web server</b> for the file. The server sends data back so your browser can show it.',
        'The data travels in small pieces called <b>packets</b>. <b>Routers</b> read their destination addresses and pass them to the next network or device.',
      ],
      callout: {
        kind: 'insight',
        text: 'Say it aloud. My browser asks for the page, routers carry the message, and a server sends the page data back.',
      },
      terms: [
        { term: 'Browser', summary: 'The app that requests and displays websites.' },
        { term: 'Packet', summary: 'A small chunk of data with an address that helps routers forward it.' },
        { term: 'Router', summary: 'A device that forwards packets between networks.' },
        { term: 'Web server', summary: 'A computer or program that answers requests for web content.' },
      ],
      diagram: letterTrip,
    },

    /* =======================================================================
       STEP 02 - Autonomous Systems, Tiers, Peering & Transit
       =======================================================================*/
    {
      short: "Networks connect",
      part: 'PART 0',
      layer: 'Connected networks',
      layerTone: 'amber',
      buildsOn: 'After the local router, traffic travels across independently operated networks.',
      plainEnglish: "Independent networks connect so your requests can reach websites around the world.",
      title: "The internet is a network of networks",
      body: [
        'The internet is a <b>network of many independent networks</b> called <b>Autonomous Systems (AS)</b>. Each AS has a unique zip-code ID called an <b>ASN</b> (like Google <code>AS15169</code> or Cloudflare <code>AS13335</code>).',
        '<b>Tier 3</b> local ISPs pay <b>Tier 2</b> regional ISPs for <b>Transit</b> (a paid ticket to reach the whole internet). Tier 2s pay giant <b>Tier 1</b> backbones (AT&amp;T, NTT), who pay nobody - they connect directly via free <b>Peering</b>.',
      ],
      metrics: { google: 'AS15169', cloudflare: 'AS13335' },
      callout: {
        kind: 'insight',
        text: 'IP address = street address. ASN = regional postal zip code identifying which network hub owns that street.',
      },
      terms: [
        {
          term: 'Autonomous System (AS / ASN)',
          summary: 'A network or group of networks that presents a single routing policy and has its own identifying number.',
        },
        {
          term: 'Peering vs. Transit',
          summary: 'Peering exchanges traffic directly between networks. Transit gives a network paid access to destinations beyond its peers.',
        },
      ],
      diagram: {
        ariaLabel: 'Tier 3 ISP paying Tier 2 for transit, Tier 2 paying Tier 1 AT&T, and Tier 1 AT&T and NTT exchanging traffic via free peering',
        endHoldMs: 750,
        zones: [
          {
            x0: -45,
            y0: -145,
            x1: 155,
            y1: -15,
            tone: 'amber',
            label: 'TIER 1 BACKBONE (NO TRANSIT FEES)',
            labelWorld: [45, -135],
          },
        ],
        nodes: [
          {
            id: 't3',
            type: 'router',
            x: -135,
            y: 115,
            tone: 'coral',
            code: 'T3',
            label: 'Tier 3 Home ISP',
            sublabel: 'Buys Transit',
            labelPos: 'bottom',
          },
          {
            id: 't2',
            type: 'router',
            x: -55,
            y: 35,
            tone: 'amber',
            code: 'T2',
            label: 'Tier 2 Regional ISP',
            sublabel: 'Peer + buys Transit',
            labelPos: 'bottom',
          },
          {
            id: 't1a',
            type: 'server',
            kind: 'web',
            x: 15,
            y: -55,
            height: 28,
            tone: 'amber',
            label: 'Tier 1: AT&T',
            labelPos: 'left',
          },
          {
            id: 't1b',
            type: 'server',
            kind: 'web',
            x: 115,
            y: -105,
            height: 28,
            tone: 'amber',
            label: 'Tier 1: NTT',
            labelPos: 'right',
          },
          {
            id: 'asncard',
            type: 'tableCard',
            x: 95,
            y: 80,
            tone: 'amber',
            title: 'Internet Network Rules',
            badge: 'Examples',
            rows: [
              { k: 'ASN IDs', v: 'Google AS15169 | CF AS13335', tone: 'blue' },
              { k: 'Transit', v: 'Paid path to whole internet', tone: 'amber' },
              { k: 'Peering', v: 'Direct traffic exchange', tone: 'mint' },
            ],
          },
        ],
        edges: [
          { id: 'e-t3-t2', from: ['t3', 'right'], to: ['t2', 'left'], tone: 'amber' },
          { id: 'e-t2-t1a', from: ['t2', 'right'], to: ['t1a', 'left'], tone: 'amber' },
          { id: 'e-t1-peer', from: ['t1a', 'right'], to: ['t1b', 'left'], tone: 'mint', arrow: 'both' },
          { id: 'e-t1b-card', from: ['t1b', 'bottom'], to: ['asncard', 'top'], tone: 'amber', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [
          { id: 'pkt-tr', label: 'Paid Transit', tone: 'amber' },
          { id: 'pkt-pr', label: 'Peering', tone: 'mint' },
        ],
        phases: [
          {
            id: 't3-to-t2',
            duration: 3000,
            holdMs: 450,
            caption: "Your internet provider carries your traffic away from home.",
            activeNodes: ['t3', 't2', 'asncard'],
            edgeStates: { 'e-t3-t2': 'active' },
            nodeStates: { asncard: { highlightRows: [1] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-t3-t2', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-tr', edge: 'e-t3-t2', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 't2-to-t1',
            duration: 3000,
            holdMs: 450,
            caption: "Providers buy transit to reach more of the internet.",
            activeNodes: ['t2', 't1a', 'asncard'],
            edgeStates: { 'e-t3-t2': 'active', 'e-t2-t1a': 'active' },
            nodeStates: { asncard: { highlightRows: [0, 1] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-t2-t1a', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-tr', edge: 'e-t2-t1a', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 't1-peering',
            duration: 3200,
            holdMs: 600,
            caption: "Networks also peer, exchanging traffic directly with each other.",
            activeNodes: ['t1a', 't1b', 'asncard'],
            edgeStates: { 'e-t1-peer': 'active', 'e-t1b-card': 'active' },
            nodeStates: { asncard: { highlightRows: [2] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-t1-peer', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-pr', edge: 'e-t1-peer', start: 0.12, end: 0.92, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          zones: [
            { x0: -95, y0: -55, x1: 115, y1: 75, tone: 'amber', label: 'TIER 1 BACKBONE', labelWorld: [-10, 68] },
          ],
          nodes: {
            t3: { x: -185, y: -185, labelPos: 'right', labelDx: 14 },
            t2: { x: -115, y: -95, labelPos: 'left', labelDx: -14 },
            t1a: { x: -65, y: 5, labelPos: 'left', labelDx: -14 },
            t1b: { x: 25, y: -15, labelPos: 'bottom', labelDy: 14 },
            asncard: { x: 175, y: 175 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 03 - IXPs & Undersea Fiber-Optic Cables
       =======================================================================*/
    {
      short: "Internet exchanges and cables",
      part: 'PART 0',
      layer: 'Physical infrastructure',
      layerTone: 'coral',
      buildsOn: 'Builds on Step 02: where networks meet locally (IXP) and how they cross oceans.',
      plainEnglish: "Networks exchange traffic in shared facilities. Undersea fiber carries data between continents.",
      title: "Where networks connect",
      body: [
        'Instead of laying separate cables between dozens of companies, networks meet in a shared building called an <b>IXP (Internet Exchange Point)</b> like <b>DE-CIX</b> (Frankfurt) or <b>AMS-IX</b> (Amsterdam) - one fast switch lets everyone peer with a single connection.',
        'To cross oceans, most traffic between continents travels as pulses of light through <b>undersea fiber-optic cables</b>.',
      ],
      metrics: { ixp: 'DE-CIX / AMS-IX', medium: 'Fiber-optic cable' },
      callout: {
        kind: 'tip',
        text: 'Even with satellite constellations like Starlink, fiber-optic glass cables under the ocean carry almost all global data because of speed and huge capacity.',
      },
      terms: [
        {
          term: 'IXP (Internet Exchange Point)',
          summary: 'A neutral physical switch facility where ISPs, CDNs, and cloud providers peer cheaply via one shared fabric.',
        },
        {
          term: 'Submarine Fiber Cables',
          summary: 'Armored glass fiber cables along the seafloor that carry large amounts of data between continents.',
        },
      ],
      diagram: {
        ariaLabel: 'ISPs and CDNs peering at a shared IXP switch, and traffic crossing an ocean via submarine fiber cables',
        endHoldMs: 750,
        focusEdges: true,
        zones: [
          {
            x0: -25,
            y0: -135,
            x1: 165,
            y1: 55,
            tone: 'blue',
            label: 'UNDERSEA FIBER',
            labelWorld: [70, -125],
          },
        ],
        nodes: [
          {
            id: 'isp1',
            type: 'router',
            x: -135,
            y: 45,
            tone: 'amber',
            code: 'ISP',
            label: 'Your provider',
            labelPos: 'top',
          },
          {
            id: 'cdn',
            type: 'server',
            kind: 'web',
            x: -95,
            y: 135,
            height: 26,
            tone: 'blue',
            label: 'Another network',
            labelPos: 'bottom',
          },
          {
            id: 'ixp',
            type: 'switch',
            x: -15,
            y: 25,
            tone: 'blue',
            code: 'IXP',
            label: 'Internet exchange',
            sublabel: 'Shared switching equipment',
            labelPos: 'bottom',
          },
          {
            id: 'subcable',
            type: 'submarineCable',
            x: 80,
            y: -45,
            tone: 'coral',
            code: '',
            label: 'Undersea cable',
            sublabel: 'Light travels through fiber',
            labelPos: 'top',
            labelDy: -16,
          },
          {
            id: 'dest',
            type: 'cloud',
            x: 145,
            y: -115,
            tone: 'blue',
            label: 'Overseas network',
            labelPos: 'bottom',
          },
        ],
        edges: [
          { id: 'e-isp-ixp', from: 'isp1', to: 'ixp', tone: 'blue', straight: true, pulse: false },
          { id: 'e-ixp-peer', from: 'ixp', to: 'cdn', tone: 'blue', straight: true, pulse: false },
          { id: 'e-ixp-sub', from: 'ixp', to: 'subcable', tone: 'coral', straight: true, pulse: false },
          { id: 'e-sub-dest', from: 'subcable', to: 'dest', tone: 'coral', straight: true, pulse: false },
        ],
        packets: [
          { id: 'pkt-peer', label: 'Message', tone: 'blue' },
          { id: 'pkt-light', label: 'Light Pulses', tone: 'coral' },
        ],
        phases: [
          {
            id: 'ixp-meet',
            duration: 3200,
            holdMs: 500,
            caption: "Networks plug into an internet exchange to pass traffic to each other.",
            activeNodes: ['isp1', 'cdn', 'ixp'],
            dimNodes: ['subcable', 'dest'],
            edgeStates: { 'e-isp-ixp': 'active', 'e-ixp-peer': 'active' },
            tracks: [
              { type: 'packet', packet: 'pkt-peer', edge: 'e-isp-ixp', start: 0.08, end: 0.48 },
              { type: 'packet', packet: 'pkt-peer', edge: 'e-ixp-peer', start: 0.49, end: 0.92 },
            ],
          },
          {
            id: 'undersea-travel',
            duration: 3400,
            holdMs: 600,
            caption: "Fiber carries this traffic as pulses of light under the ocean.",
            activeNodes: ['ixp', 'subcable', 'dest'],
            dimNodes: ['isp1', 'cdn'],
            edgeStates: { 'e-ixp-sub': 'active', 'e-sub-dest': 'active' },
            tracks: [
              { type: 'packet', packet: 'pkt-light', edge: 'e-ixp-sub', start: 0.06, end: 0.48 },
              { type: 'packet', packet: 'pkt-light', edge: 'e-sub-dest', start: 0.52, end: 0.95, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          zones: [
            { x0: -115, y0: 15, x1: 135, y1: 195, tone: 'blue', label: 'UNDERSEA FIBER', labelWorld: [-10, 175] },
          ],
          nodes: {
            isp1: { x: -185, y: -155, labelPos: 'left', labelDx: -12 },
            cdn: { x: -115, y: -195, labelPos: 'top' },
            ixp: { x: -55, y: -55, labelPos: 'left', labelDx: -14 },
            subcable: { x: 35, y: 45, labelPos: 'left', labelDx: -14 },
            dest: { x: 165, y: 165, labelPos: 'bottom' },
          },
        },
      },
    },

    /* =======================================================================
       STEP 04 - The 4-Layer TCP/IP Map & Modularity
       =======================================================================*/
    {
      short: "The four layers",
      part: 'PART 1',
      layer: 'TCP/IP',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 03: all these global networks agree on one 4-layer rulebook.',
      plainEnglish: "Each TCP/IP layer does one job. Together they carry a message across the internet.",
      title: "Four jobs for moving data",
      body: [
        'While textbooks often teach the 7-layer <b>OSI model</b>, the real internet runs on <b>4 practical TCP/IP layers</b>: <b>4. Application</b> (what the message means), <b>3. Transport</b> (right app port &amp; reliability), <b>2. Internet</b> (routing across networks by IP), and <b>1. Link / Physical</b> (local hop by MAC &amp; signals).',
        '<b>TLS encryption</b> sits logically between Transport and Application ("Layer 4.5"). Because each layer only talks to its neighbors (<b>Modularity / End-to-End Principle</b>), you can swap Wi-Fi for fiber or HTTP/1.1 for HTTP/3 independently.',
      ],
      metrics: { realModel: '4 TCP/IP Layers', textbook: '7 OSI Layers', principle: 'Modularity' },
      callout: {
        kind: 'insight',
        text: 'Your Wi-Fi chip does not need to understand websites, and your browser code does not care if you are on fiber or 5G.',
      },
      table: {
        headers: ['#', 'TCP/IP Layer', 'OSI Equiv', 'PDU Name', 'Examples'],
        rows: [
          ['4', 'Application', 'Layers 5-7', 'Message / Data', 'HTTP, HTTPS, DNS, TLS*'],
          ['3', 'Transport', 'Layer 4', 'Segment / Datagram', 'TCP, UDP, QUIC'],
          ['2', 'Internet', 'Layer 3', 'Packet', 'IPv4/IPv6, ICMP, BGP, OSPF'],
          ['1', 'Link / Physical', 'Layers 1-2', 'Frame -> Bits', 'Ethernet, Wi-Fi, ARP'],
        ],
      },
      diagram: {
        ariaLabel: 'TCP/IP 4-layer stack paired with protocol table showing OSI equivalents and modular upgrades',
        endHoldMs: 750,
        nodes: [
          {
            id: 'stack',
            type: 'layerStack',
            x: -85,
            y: 35,
            label: 'TCP/IP 4-Layer Stack',
            layers: [
              { id: 'link', z: 0, tone: 'coral', label: 'Link · carry one hop' },
              { id: 'internet', z: 14, tone: 'amber', label: 'Internet · find the next stop' },
              { id: 'transport', z: 28, tone: 'mint', label: 'Transport · deliver to the app' },
              { id: 'app', z: 42, tone: 'blue', label: 'Application · ask for the page' },
            ],
            labelPos: 'bottom',
            labelDy: 24,
          },
          {
            id: 'mapcard',
            type: 'tableCard',
            x: 75,
            y: -25,
            tone: 'blue',
            title: 'TCP/IP vs OSI & Protocols',
            badge: '4 Layers',
            rows: [
              { k: 'L4 App (OSI 5-7)', v: 'HTTP, DNS, TLS* | Data', tone: 'blue' },
              { k: 'L3 Trans (OSI 4)', v: 'TCP, UDP, QUIC | Segment', tone: 'mint' },
              { k: 'L2 Net (OSI 3)', v: 'IP, BGP, ICMP | Packet', tone: 'amber' },
              { k: 'L1 Link (OSI 1-2)', v: 'Wi-Fi, ARP | Frame/Bits', tone: 'coral' },
            ],
          },
        ],
        edges: [
          { id: 'e-stack-map', from: ['stack', 'right'], to: ['mapcard', 'left'], tone: 'blue', arrow: 'none', pulse: false },
        ],
        packets: [],
        phases: [
          {
            id: 'layer-app',
            duration: 2800,
            holdMs: 400,
            caption: "Application. The browser asks for a page using HTTP.",
            activeNodes: ['stack', 'mapcard'],
            edgeStates: { 'e-stack-map': 'active' },
            nodeStates: { stack: { activeLayer: 'app' }, mapcard: { highlightRows: [0] } },
            tracks: [{ type: 'edgeDraw', edge: 'e-stack-map', start: 0.05, end: 0.7 }],
          },
          {
            id: 'layer-transport',
            duration: 2800,
            holdMs: 400,
            caption: "Transport. Port numbers help deliver the data to the right app.",
            activeNodes: ['stack', 'mapcard'],
            edgeStates: { 'e-stack-map': 'active' },
            nodeStates: { stack: { activeLayer: 'transport' }, mapcard: { highlightRows: [1] } },
            tracks: [],
          },
          {
            id: 'layer-internet',
            duration: 2800,
            holdMs: 400,
            caption: "Internet. IP addresses guide packets across networks.",
            activeNodes: ['stack', 'mapcard'],
            edgeStates: { 'e-stack-map': 'active' },
            nodeStates: { stack: { activeLayer: 'internet' }, mapcard: { highlightRows: [2] } },
            tracks: [],
          },
          {
            id: 'layer-link',
            duration: 3000,
            holdMs: 550,
            caption: "Link. Wi-Fi or Ethernet carries each frame across one local hop.",
            activeNodes: ['stack', 'mapcard'],
            edgeStates: { 'e-stack-map': 'active' },
            nodeStates: { stack: { activeLayer: 'link' }, mapcard: { highlightRows: [3] } },
            tracks: [],
          },
        ],
        portrait: {
          nodes: {
            stack: { x: -165, y: -115, pillAlign: 'right', labelPos: 'top', labelDy: -18 },
            mapcard: { x: 145, y: 145 },
          },
          edges: {
            'e-stack-map': { from: ['stack', 'bottom'], to: ['mapcard', 'top'], tone: 'blue', arrow: 'none', pulse: false },
          },
        },
      },
    },

    /* =======================================================================
       STEP 05 - Encapsulation & De-encapsulation (PDU Wrapping)
       =======================================================================*/
    {
      short: "Wrapping data",
      part: 'PART 1',
      layer: 'Encapsulation',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 04: watch how data gets wrapped as it travels down the 4 layers.',
      plainEnglish: "Each layer adds delivery information. The receiving device reads and removes it in reverse order.",
      title: "How data gets ready to travel",
      body: [
        'Each layer wraps what it receives from above with its own header (<b>Encapsulation</b>), changing the unit\'s name (<b>PDU</b>): <b>Data</b> -> <b>Segment</b> (+Port) -> <b>Packet</b> (+IP) -> <b>Frame</b> (+MAC) -> <b>Raw Bits</b> (electric, light, or radio).',
        'At the destination, the receiving stack performs the exact reverse (<b>De-encapsulation</b>), stripping one wrapper per layer back up to your browser or server.',
      ],
      metrics: { down: 'Encapsulation', up: 'De-encapsulation', signal: 'Electric / Light / Radio' },
      callout: {
        kind: 'tip',
        text: 'Encapsulation happens fresh for the Link frame at every physical hop, while the IP packet stays wrapped inside.',
      },
      terms: [
        {
          term: 'PDU (Protocol Data Unit)',
          summary: 'Data -> Segment (TCP) / Datagram (UDP) -> Packet (IP) -> Frame (Ethernet/Wi-Fi) -> Raw Bits.',
        },
      ],
      diagram: {
        ariaLabel: 'Sender encapsulation adding Segment, Packet, and Frame headers into raw bits, then receiver de-encapsulation unwrapping them',
        endHoldMs: 750,
        nodes: [
          {
            id: 'encap',
            type: 'encapsulation',
            x: -105,
            y: 65,
            mode: 'encap',
            pillAlign: 'right',
            label: 'Sender Wraps (Encapsulation)',
            labelPos: 'bottom',
            labelDy: 24,
          },
          {
            id: 'wire',
            type: 'stageNode',
            x: 15,
            y: -15,
            tone: 'coral',
            code: '0101 BITS',
            label: 'Physical Signal',
            sublabel: 'Electric / Light / Radio',
            labelPos: 'top',
          },
          {
            id: 'decap',
            type: 'encapsulation',
            x: 115,
            y: -85,
            mode: 'decap',
            pillAlign: 'none',
            label: 'Receiver Unwraps',
            labelPos: 'bottom',
            labelDy: 24,
          },
        ],
        edges: [
          { id: 'e-en-wire', from: ['encap', 'right'], to: ['wire', 'left'], tone: 'coral' },
          { id: 'e-wire-de', from: ['wire', 'right'], to: ['decap', 'left'], tone: 'mint' },
        ],
        packets: [
          { id: 'pkt-bits', label: 'Raw Bits', tone: 'coral' },
          { id: 'pkt-up', label: 'Unwrap Up', tone: 'mint' },
        ],
        phases: [
          {
            id: 'wrap-app-trans',
            duration: 2900,
            holdMs: 400,
            caption: "TCP adds port numbers to the message, making a segment.",
            activeNodes: ['encap'],
            nodeStates: { encap: { encapStage: 'transport' }, decap: { encapStage: 'link' } },
            tracks: [],
          },
          {
            id: 'wrap-ip-frame',
            duration: 3000,
            holdMs: 400,
            caption: "IP adds addresses. The local link wraps the packet in a frame.",
            activeNodes: ['encap'],
            nodeStates: { encap: { encapStage: 'link' }, decap: { encapStage: 'link' } },
            tracks: [],
          },
          {
            id: 'signal-wire',
            duration: 3000,
            holdMs: 400,
            caption: "The link sends the frame as electrical, light, or radio signals.",
            activeNodes: ['encap', 'wire'],
            edgeStates: { 'e-en-wire': 'active' },
            nodeStates: { encap: { encapStage: 'link' }, decap: { encapStage: 'link' } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-en-wire', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-bits', edge: 'e-en-wire', start: 0.1, end: 0.92, persistAtEnd: true },
            ],
          },
          {
            id: 'unwrap-decap',
            duration: 3200,
            holdMs: 600,
            caption: "The receiver unwraps the data and gives the message to the app.",
            activeNodes: ['wire', 'decap'],
            edgeStates: { 'e-en-wire': 'active', 'e-wire-de': 'active' },
            nodeStates: { encap: { encapStage: 'link' }, decap: { encapStage: 'app' } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-wire-de', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-up', edge: 'e-wire-de', start: 0.1, end: 0.92, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          nodes: {
            encap: { x: -165, y: -125, pillAlign: 'right', labelPos: 'top', labelDy: -18 },
            wire: { x: -10, y: 15, labelPos: 'right', labelDx: 14 },
            decap: { x: 155, y: 165, pillAlign: 'none', labelPos: 'bottom', labelDy: 22 },
          },
          edges: {
            'e-en-wire': { from: ['encap', 'bottom'], to: ['wire', 'top'], tone: 'coral' },
            'e-wire-de': { from: ['wire', 'bottom'], to: ['decap', 'top'], tone: 'mint' },
          },
        },
      },
    },

    /* =======================================================================
       STEP 06 - Getting Your Network Identity (DHCP - DORA)
       =======================================================================*/
    {
      short: "Join Wi-Fi (DHCP)",
      part: 'PART 2',
      layer: 'DHCP',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 05: before sending any packet, your device needs an IP address.',
      plainEnglish: "When you join the network, DHCP can give your device an IP address and tell it where to send traffic.",
      title: "How a device gets an address",
      body: [
        'When your phone or laptop joins Wi-Fi, it has no IP yet. <b>DHCP</b> (Application layer running over <b>UDP ports 67/68</b>) configures it automatically in four steps: <b>Discover -> Offer -> Request -> Acknowledge (DORA)</b>.',
        'Your router hands out four items: a <b>Private IP</b>, a <b>Subnet Mask</b> (what counts as local), a <b>Default Gateway</b> (where external traffic goes), and <b>DNS server addresses</b>.',
      ],
      metrics: { protocol: 'DHCP', ports: 'UDP 67 / 68', flow: 'DORA' },
      callout: {
        kind: 'insight',
        text: 'DHCP gives the device an address and network settings automatically when it joins the network.',
      },
      diagram: {
        ariaLabel: 'DHCP DORA sequence between laptop and router with 4-item DHCP lease package table',
        endHoldMs: 750,
        nodes: [
          {
            id: 'device',
            type: 'laptop',
            x: -95,
            y: 75,
            tone: 'blue',
            hideStatusPill: true,
            label: 'Your Device',
            sublabel: 'UDP :68',
            labelPos: 'bottom',
          },
          {
            id: 'bridge',
            type: 'sequenceBridge',
            from: [-58, 38],
            to: [42, -62],
            showLock: false,
            lanes: [
              { id: 'disc', z: 36, dir: 1, label: '1. Discover', tone: 'blue', labelDy: -16 },
              { id: 'off', z: 25, dir: -1, label: '2. Offer', tone: 'mint', labelDy: -16 },
              { id: 'req', z: 14, dir: 1, label: '3. Request', tone: 'blue', labelDy: -16 },
              { id: 'ack', z: 3, dir: -1, label: '4. Confirm', tone: 'mint', labelDy: -16 },
            ],
          },
          {
            id: 'router',
            type: 'router',
            x: 80,
            y: -95,
            tone: 'blue',
            code: 'DHCP',
            label: 'Router (DHCP)',
            sublabel: 'UDP :67',
            labelPos: 'top',
          },
          {
            id: 'lease',
            type: 'tableCard',
            x: 75,
            y: 70,
            tone: 'blue',
            title: 'DHCP Config Package',
            badge: 'UDP 67/68',
            rows: [
              { k: 'Private IP', v: '192.168.1.15', tone: 'blue' },
              { k: 'Subnet Mask', v: '255.255.255.0 (/24)', tone: 'amber' },
              { k: 'Gateway', v: '192.168.1.1', tone: 'coral' },
              { k: 'DNS Server', v: '192.168.1.1 / 8.8.8.8', tone: 'mint' },
            ],
          },
        ],
        edges: [
          { id: 'e-offer-card', from: ['router', 'bottom'], to: ['lease', 'top'], tone: 'mint', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [],
        phases: [
          {
            id: 'dhcp-discover',
            duration: 2800,
            holdMs: 400,
            caption: "Your device asks the local network for an address.",
            activeNodes: ['device', 'bridge'],
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'disc', start: 0.05, end: 0.92 }],
          },
          {
            id: 'dhcp-offer',
            duration: 3100,
            holdMs: 450,
            caption: "The DHCP server offers an address and network settings.",
            activeNodes: ['router', 'bridge', 'lease'],
            edgeStates: { 'e-offer-card': 'active' },
            nodeStates: {
              bridge: { completedLanes: ['disc'] },
              lease: { highlightRows: [0, 1, 2, 3] },
            },
            tracks: [
              { type: 'bridgeLane', node: 'bridge', lane: 'off', start: 0.05, end: 0.85 },
              { type: 'edgeDraw', edge: 'e-offer-card', start: 0.2, end: 0.85 },
            ],
          },
          {
            id: 'dhcp-request',
            duration: 2700,
            holdMs: 400,
            caption: "Your device asks to use the offered address.",
            activeNodes: ['device', 'bridge'],
            nodeStates: {
              bridge: { completedLanes: ['disc', 'off'] },
              lease: { highlightRows: [0] },
            },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'req', start: 0.05, end: 0.92 }],
          },
          {
            id: 'dhcp-ack',
            duration: 3100,
            holdMs: 550,
            caption: "The server confirms the address 192.168.1.15 for a limited time.",
            activeNodes: ['device', 'router', 'lease'],
            edgeStates: { 'e-offer-card': 'active' },
            nodeStates: {
              bridge: { completedLanes: ['disc', 'off', 'req'] },
              device: { loaded: true },
              lease: { highlightRows: [0, 1, 2, 3] },
            },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'ack', start: 0.05, end: 0.88 }],
          },
        ],
        portrait: {
          nodes: {
            device: { x: -120, y: -55, labelPos: 'bottom', labelDy: 18 },
            bridge: { from: [-85, -80], to: [-30, -135] },
            router: { x: 10, y: -155, labelPos: 'bottom', labelDy: 18 },
            lease: { x: 135, y: 135 },
          },
          edges: {
            'e-offer-card': { from: ['router', 'bottom'], to: ['lease', 'top'], tone: 'mint', dashed: true, arrow: 'none', pulse: false },
          },
        },
      },
    },

    /* =======================================================================
       STEP 07 - Private IPs & The NAT Reception Desk
       =======================================================================*/
    {
      short: "Share an address (NAT)",
      part: 'PART 2',
      layer: 'IPv4 and NAT',
      layerTone: 'amber',
      buildsOn: 'Builds on Step 06: your private IP works inside home, not on the public internet.',
      plainEnglish: "A home router can use one public IPv4 address for several devices by tracking their connections.",
      title: "How home devices share a public IP address",
      body: [
        'Addresses in <code>192.168.x.x</code>, <code>10.x.x.x</code>, and <code>172.16-31.x.x</code> are <b>private IPs</b> - never routable on the public internet. Your router runs <b>NAT</b> (Internet layer rewriting IPs while peeking at Transport port numbers) so every gadget shares <b>one public IP</b>.',
        'NAT tracks each outgoing connection in a <b>NAT Table</b> to deliver replies back to the exact device. Random inbound strangers have no table entry and get dropped.',
      ],
      metrics: { private: '192.168 / 10 / 172.16', public: '1 Shared IP', security: 'Blocks unsolicited' },
      callout: {
        kind: 'tip',
        text: 'NAT was invented to stretch scarce IPv4 addresses - blocking unsolicited inbound connections is a helpful side effect.',
      },
      terms: [
        {
          term: 'NAT (Network Address Translation)',
          summary: 'Maps private IP:port pairs to one public IP with unique external ports so multiple home devices share one public IP.',
        },
      ],
      diagram: {
        ariaLabel: 'Laptop and Phone with private IPs translated through Router NAT table to one shared public IP',
        endHoldMs: 750,
        zones: [
          {
            x0: -155,
            y0: -15,
            x1: -25,
            y1: 155,
            tone: 'blue',
            label: 'HOME LAN (PRIVATE IPS)',
            labelWorld: [-125, 145],
          },
        ],
        nodes: [
          {
            id: 'laptop',
            type: 'laptop',
            x: -115,
            y: 38,
            tone: 'blue',
            urlText: '.1.15 :54321',
            label: 'Laptop',
            labelPos: 'left',
          },
          {
            id: 'phone',
            type: 'phone',
            x: -55,
            y: 125,
            tone: 'blue',
            urlText: '',
            label: 'Phone (.1.20 :51000)',
            labelPos: 'bottom',
          },
          {
            id: 'nat',
            type: 'router',
            x: 0,
            y: 0,
            tone: 'amber',
            code: 'NAT',
            label: 'Router (NAT Desk)',
            labelPos: 'top',
          },
          {
            id: 'nattable',
            type: 'tableCard',
            x: 78,
            y: 95,
            tone: 'amber',
            title: 'NAT Translation Table',
            badge: 'IP + Port',
            rows: [
              { k: '.1.15:54321', v: '<-> 203.0.113.5:40001', tone: 'blue' },
              { k: '.1.20:51000', v: '<-> 203.0.113.5:40002', tone: 'mint' },
              { k: 'Stranger In', v: 'DROPPED (No entry)', tone: 'coral' },
            ],
          },
          {
            id: 'wan',
            type: 'cloud',
            x: 115,
            y: -95,
            tone: 'amber',
            label: 'Public internet',
            sublabel: '203.0.113.5 in this example',
            labelPos: 'top',
          },
        ],
        edges: [
          { id: 'e-lap-nat', from: ['laptop', 'right'], to: ['nat', 'left'], tone: 'blue' },
          { id: 'e-phn-nat', from: ['phone', 'right'], to: ['nat', 'bottom'], tone: 'blue' },
          { id: 'e-nat-wan', from: ['nat', 'right'], to: ['wan', 'left'], tone: 'amber' },
          { id: 'e-wan-nat', from: ['wan', 'left'], to: ['nat', 'right'], tone: 'mint', curveOffset: 28 },
          { id: 'e-nat-lap', from: ['nat', 'top'], to: ['laptop', 'top'], tone: 'mint', curveOffset: -26 },
          { id: 'e-nat-tbl', from: ['nat', 'bottom'], to: ['nattable', 'top'], tone: 'amber', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [
          { id: 'pkt-lap', label: '.1.15:54321', tone: 'blue' },
          { id: 'pkt-phn', label: '.1.20:51000', tone: 'blue' },
          { id: 'pkt-pub1', label: '203.0.113.5:40001', tone: 'amber' },
          { id: 'pkt-ret', label: 'Reply -> :40001', tone: 'mint' },
        ],
        phases: [
          {
            id: 'priv-lan',
            duration: 3100,
            holdMs: 450,
            caption: "Your laptop and phone each have a private address at home.",
            activeNodes: ['laptop', 'phone', 'nat'],
            edgeStates: { 'e-lap-nat': 'active', 'e-phn-nat': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-lap-nat', start: 0.04, end: 0.5 },
              { type: 'packet', packet: 'pkt-lap', edge: 'e-lap-nat', start: 0.08, end: 0.85 },
              { type: 'edgeDraw', edge: 'e-phn-nat', start: 0.15, end: 0.6 },
              { type: 'packet', packet: 'pkt-phn', edge: 'e-phn-nat', start: 0.22, end: 0.92 },
            ],
          },
          {
            id: 'nat-out',
            duration: 3300,
            holdMs: 450,
            caption: "The router uses a different public port for each connection.",
            activeNodes: ['nat', 'nattable', 'wan'],
            edgeStates: { 'e-nat-wan': 'active', 'e-nat-tbl': 'active' },
            nodeStates: { nattable: { highlightRows: [0, 1] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-nat-wan', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-pub1', edge: 'e-nat-wan', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 'nat-back',
            duration: 3300,
            holdMs: 600,
            caption: "The reply uses that port so the router can send it to the right device.",
            activeNodes: ['wan', 'nat', 'laptop', 'nattable'],
            edgeStates: { 'e-wan-nat': 'active', 'e-nat-lap': 'active', 'e-nat-tbl': 'active' },
            nodeStates: { nattable: { highlightRows: [0, 2] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-wan-nat', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-ret', edge: 'e-wan-nat', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-nat-lap', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-ret', edge: 'e-nat-lap', start: 0.52, end: 0.95, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          zones: [
            { x0: -215, y0: -255, x1: -45, y1: -85, tone: 'blue', label: 'HOME LAN', labelWorld: [-185, -242] },
          ],
          nodes: {
            laptop: { x: -185, y: -155, labelPos: 'left', labelDx: -12 },
            phone: { x: -85, y: -175, labelPos: 'top' },
            nat: { x: -35, y: -35, labelPos: 'left', labelDx: -14 },
            wan: { x: 45, y: 55, labelPos: 'bottom', labelDy: 14 },
            nattable: { x: 175, y: 175 },
          },
          edges: {
            'e-lap-nat': { from: ['laptop', 'bottom'], to: ['nat', 'top'], tone: 'blue' },
            'e-phn-nat': { from: ['phone', 'bottom'], to: ['nat', 'top'], tone: 'blue' },
            'e-nat-wan': { from: ['nat', 'bottom'], to: ['wan', 'top'], tone: 'amber' },
            'e-wan-nat': { from: ['wan', 'top'], to: ['nat', 'bottom'], tone: 'mint', curveOffset: 34 },
            'e-nat-lap': { from: ['nat', 'left'], to: ['laptop', 'left'], tone: 'mint', curveOffset: -30 },
            'e-nat-tbl': { from: ['nat', 'right'], to: ['nattable', 'top'], tone: 'amber', dashed: true, arrow: 'none', pulse: false },
          },
        },
      },
    },

    /* =======================================================================
       STEP 08 - Why IPv4 Ran Out: CGNAT & IPv6
       =======================================================================*/
    {
      short: "Shared IPv4 and IPv6",
      part: 'PART 2',
      layer: 'IPv4 and IPv6',
      layerTone: 'amber',
      buildsOn: 'Builds on Step 07: even one IP per home was not enough for ~4.3B IPv4 addresses.',
      plainEnglish: "IPv4 addresses are scarce. Some providers share them across homes, while IPv6 provides far more addresses.",
      title: "Why the internet needs more addresses",
      body: [
        'An <b>IPv4</b> address is 32 bits (~4.3 billion combinations) - long exhausted. To stretch IPv4 further, ISPs run massive <b>CGNAT (Carrier-Grade NAT)</b>, sharing one public IP across many customer households.',
        '<b>IPv6</b> uses 128 bits (<code>2001:db8::42</code>), providing enough address space for networks to assign globally unique addresses without sharing one address through NAT.',
      ],
      metrics: { ipv4: '32-bit (~4.3B)', ipv6: '128-bit (No NAT)' },
      callout: {
        kind: 'insight',
        text: 'Both IPv4 (via NAT/CGNAT) and IPv6 run side by side today - your device simply picks whichever the network supports.',
      },
      terms: [
        {
          term: 'CGNAT (Carrier-Grade NAT)',
          summary: 'ISP-scale NAT sharing one public IPv4 address across multiple customer households.',
        },
      ],
      diagram: {
        ariaLabel: 'Two homes sharing one public IPv4 via ISP CGNAT compared with direct globally unique IPv6 addressing',
        endHoldMs: 750,
        nodes: [
          {
            id: 'home1',
            type: 'house',
            x: -135,
            y: 25,
            tone: 'blue',
            label: 'Home A',
            labelPos: 'top',
          },
          {
            id: 'home2',
            type: 'house',
            x: -85,
            y: 125,
            tone: 'blue',
            label: 'Home B',
            labelPos: 'bottom',
          },
          {
            id: 'cgnat',
            type: 'router',
            x: -10,
            y: 10,
            tone: 'amber',
            code: 'CGNAT',
            label: 'ISP CGNAT Pool',
            sublabel: '1 IPv4 -> Many Homes',
            labelPos: 'bottom',
          },
          {
            id: 'v4net',
            type: 'cloud',
            x: 105,
            y: -95,
            tone: 'amber',
            label: 'Public internet',
            labelPos: 'top',
          },
          {
            id: 'v6card',
            type: 'tableCard',
            x: 95,
            y: 85,
            tone: 'mint',
            title: 'IPv4 and IPv6',
            badge: 'Address space',
            rows: [
              { k: 'IPv4 (32-bit)', v: '198.51.100.42 (~4.3B)', tone: 'amber' },
              { k: 'IPv6 (128-bit)', v: '2001:db8::42', tone: 'mint' },
            ],
          },
        ],
        edges: [
          { id: 'e-h1-cg', from: ['home1', 'right'], to: ['cgnat', 'left'], tone: 'blue' },
          { id: 'e-h2-cg', from: ['home2', 'right'], to: ['cgnat', 'bottom'], tone: 'blue' },
          { id: 'e-cg-v4', from: ['cgnat', 'right'], to: ['v4net', 'left'], tone: 'amber' },
          { id: 'e-h1-v6', from: ['home1', 'top'], to: ['v4net', 'top'], tone: 'mint', curveOffset: -85 },
        ],
        packets: [
          { id: 'pkt-v4', label: 'Shared IPv4', tone: 'amber' },
          { id: 'pkt-v6', label: 'Direct IPv6', tone: 'mint' },
        ],
        phases: [
          {
            id: 'cgnat-share',
            duration: 3200,
            holdMs: 500,
            caption: "With carrier-grade NAT, several homes can share one public IPv4 address.",
            activeNodes: ['home1', 'home2', 'cgnat', 'v4net'],
            edgeStates: { 'e-h1-cg': 'active', 'e-h2-cg': 'active', 'e-cg-v4': 'active' },
            nodeStates: { v6card: { highlightRows: [0] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-h1-cg', start: 0.04, end: 0.4 },
              { type: 'edgeDraw', edge: 'e-h2-cg', start: 0.1, end: 0.45 },
              { type: 'edgeDraw', edge: 'e-cg-v4', start: 0.45, end: 0.85 },
              { type: 'packet', packet: 'pkt-v4', edge: 'e-cg-v4', start: 0.5, end: 0.94 },
            ],
          },
          {
            id: 'ipv6-future',
            duration: 3200,
            holdMs: 600,
            caption: "With IPv6 available, Home A can use its own IPv6 address and bypass the IPv4 translator.",
            activeNodes: ['home1', 'v4net', 'v6card'],
            edgeStates: { 'e-h1-v6': 'active' },
            nodeStates: { v6card: { highlightRows: [1] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-h1-v6', start: 0.08, end: 0.65 },
              { type: 'packet', packet: 'pkt-v6', edge: 'e-h1-v6', start: 0.12, end: 0.92 },
            ],
          },
        ],
        portrait: {
          nodes: {
            home1: { x: -195, y: -145, labelPos: 'left', labelDx: -12 },
            home2: { x: -115, y: -215, labelPos: 'right', labelDx: 14 },
            cgnat: { x: -45, y: -45, labelPos: 'left', labelDx: -14 },
            v4net: { x: 45, y: 45, labelPos: 'right', labelDx: 14 },
            v6card: { x: 165, y: 165 },
          },
          edges: {
            'e-h1-cg': { from: ['home1', 'bottom'], to: ['cgnat', 'top'], tone: 'blue' },
            'e-h2-cg': { from: ['home2', 'bottom'], to: ['cgnat', 'top'], tone: 'blue' },
            'e-cg-v4': { from: ['cgnat', 'bottom'], to: ['v4net', 'top'], tone: 'amber' },
            'e-h1-v6': { from: ['home1', 'left'], to: ['v4net', 'left'], curveOffset: 66 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 09 - Typing a URL & Checking Local Caches (Part 3 Step 1)
       =======================================================================*/
    {
      short: "Read the web address",
      part: 'PART 3',
      layer: 'URL and cache',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 08: your device is online; now you type https://www.example.com/photo?id=42.',
      plainEnglish: "Your browser separates the website name from the page you asked for and checks whether it knows the server address.",
      title: "What your browser reads from a URL",
      body: [
        'Nothing touches the network yet. Your browser splits <code>https://www.example.com/photo?id=42</code> into <b>Scheme</b> (<code>https</code>), <b>Host</b> (<code>www.example.com</code>), <b>Path</b> (<code>/photo</code>), and <b>Query</b> (<code>?id=42</code>).',
        'Because networks route by IP numbers, not names, your device checks the <b>Browser Cache</b> first and then the <b>OS Resolver Cache</b>. Only if both miss does a real DNS lookup leave your laptop.',
      ],
      metrics: { network: '0 packets sent', local: 'URL -> Cache', next: 'Recursive DNS' },
      callout: {
        kind: 'insight',
        text: 'Most lookups finish right here inside your browser or OS cache in microseconds.',
      },
      diagram: {
        ariaLabel: 'Browser dissecting URL locally and checking browser DNS cache then OS resolver cache before going out to network DNS',
        endHoldMs: 700,
        nodes: [
          {
            id: 'laptop',
            type: 'laptop',
            x: -115,
            y: 80,
            tone: 'blue',
            urlText: 'example.com/photo',
            label: 'Browser',
            labelPos: 'bottom',
          },
          {
            id: 'urlcard',
            type: 'tableCard',
            keepOnStage: true,
            x: -35,
            y: -75,
            tone: 'blue',
            title: 'URL Anatomy (Local)',
            badge: '0 Packets',
            rows: [
              { k: 'Scheme', v: 'https', tone: 'violet' },
              { k: 'Host', v: 'www.example.com', tone: 'blue' },
              { k: 'Path', v: '/photo', tone: 'mint' },
              { k: 'Query', v: '?id=42', tone: 'amber' },
            ],
          },
          {
            id: 'bcache',
            type: 'stageNode',
            x: 15,
            y: 45,
            tone: 'blue',
            code: 'BROWSER',
            label: '1. Browser Cache',
            sublabel: 'Miss',
            labelPos: 'bottom',
          },
          {
            id: 'oscache',
            type: 'stageNode',
            x: 85,
            y: -15,
            tone: 'amber',
            code: 'OS CACHE',
            label: '2. OS Resolver Cache',
            sublabel: 'Miss',
            labelPos: 'bottom',
          },
          {
            id: 'resolver',
            type: 'server',
            kind: 'dns',
            x: 145,
            y: -80,
            height: 28,
            tone: 'coral',
            label: 'DNS resolver',
            labelPos: 'top',
          },
        ],
        edges: [
          { id: 'e-lap-url', from: ['laptop', 'top'], to: ['urlcard', 'left'], tone: 'blue', dashed: true, arrow: 'none', pulse: false },
          { id: 'e-lap-bc', from: ['laptop', 'right'], to: ['bcache', 'left'], tone: 'blue' },
          { id: 'e-bc-os', from: ['bcache', 'right'], to: ['oscache', 'left'], tone: 'amber' },
          { id: 'e-os-res', from: ['oscache', 'right'], to: ['resolver', 'left'], tone: 'coral' },
        ],
        packets: [
          { id: 'pkt-chk', label: '? example.com', tone: 'blue' },
          { id: 'pkt-miss', label: 'Cache Miss ->', tone: 'amber' },
        ],
        phases: [
          {
            id: 'parse-url',
            duration: 3100,
            holdMs: 450,
            caption: "The browser reads HTTPS, the hostname, the page path, and the query.",
            activeNodes: ['laptop', 'urlcard'],
            edgeStates: { 'e-lap-url': 'active' },
            nodeStates: { urlcard: { highlightRows: [0, 1, 2, 3] } },
            tracks: [{ type: 'edgeDraw', edge: 'e-lap-url', start: 0.05, end: 0.7 }],
          },
          {
            id: 'browser-cache',
            duration: 2900,
            holdMs: 400,
            caption: "The browser checks its saved IP addresses for this hostname.",
            activeNodes: ['laptop', 'bcache'],
            edgeStates: { 'e-lap-bc': 'active' },
            nodeStates: { urlcard: { highlightRows: [1] } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-lap-bc', start: 0.05, end: 0.55 },
              { type: 'packet', packet: 'pkt-chk', edge: 'e-lap-bc', start: 0.1, end: 0.9 },
            ],
          },
          {
            id: 'os-cache-miss',
            duration: 3200,
            holdMs: 550,
            caption: "If the device has no saved answer, it asks a DNS resolver.",
            activeNodes: ['bcache', 'oscache', 'resolver'],
            edgeStates: { 'e-bc-os': 'active', 'e-os-res': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-bc-os', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-miss', edge: 'e-bc-os', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-os-res', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-miss', edge: 'e-os-res', start: 0.52, end: 0.95, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          nodes: {
            laptop: { x: -175, y: -175, labelPos: 'right', labelDx: 14 },
            urlcard: { x: -55, y: -55 },
            bcache: { x: 15, y: 75, labelPos: 'right', labelDx: 14 },
            oscache: { x: 145, y: 55, labelPos: 'left', labelDx: -14 },
            resolver: { x: 175, y: 185, labelPos: 'bottom' },
          },
          edges: {
            'e-lap-url': { from: ['laptop', 'bottom'], to: ['urlcard', 'top'], tone: 'blue', dashed: true, arrow: 'none', pulse: false },
            'e-lap-bc': { from: ['laptop', 'left'], to: ['bcache', 'left'], tone: 'blue', curveOffset: -30 },
            'e-bc-os': { from: ['bcache', 'right'], to: ['oscache', 'left'], tone: 'amber' },
            'e-os-res': { from: ['oscache', 'bottom'], to: ['resolver', 'top'], tone: 'coral' },
          },
        },
      },
    },

    /* =======================================================================
       STEP 10 - DNS Resolution (Hierarchy, Anycast Root, TTL, Records, DoT/DoH)
       =======================================================================*/
    {
      short: "Find the IP address (DNS)",
      part: 'PART 3',
      layer: 'DNS',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 09: local caches missed, so a DNS Librarian walks the global phone book.',
      plainEnglish: "DNS turns a name such as www.example.com into an IP address the browser can connect to.",
      title: "How DNS finds a website’s address",
      body: [
        'Your device queries its <b>Recursive Resolver</b> (ISP, <code>8.8.8.8</code>, or <code>1.1.1.1</code>). On a miss, it walks 3 tiers: <b>13 logical Root Servers (A-M)</b> served by many instances around the world -> <b>.com TLD Server</b> -> <b>Authoritative DNS</b>.',
        'Classic DNS uses cleartext <b>UDP port 53</b>, while modern apps encrypt queries with <b>DoT (port 853)</b> or <b>DoH (HTTPS port 443)</b>. Answers are cached for <b>TTL</b> seconds.',
      ],
      metrics: { ports: 'UDP 53 / DoT 853 / DoH 443', roots: '13 named identities', example: '198.51.100.42' },
      callout: {
        kind: 'tip',
        text: 'With anycast, multiple locations announce the same IP address. Network routing selects a path to one of them.',
      },
      table: {
        headers: ['Record', 'Purpose', 'Example'],
        rows: [
          ['A', 'Hostname -> IPv4', 'Sample address: 198.51.100.42'],
          ['AAAA', 'Hostname -> IPv6', 'Sample address: 2001:db8::42'],
          ['CNAME', 'Hostname alias', 'blog -> host.provider.net'],
          ['MX / NS / TXT', 'Mail / Auth NS / SPF-DKIM', '10 mail.example.com'],
        ],
      },
      diagram: {
        ariaLabel: 'DNS lookup from Browser through Recursive Resolver to Anycast Root, TLD .com, and Authoritative servers plus DNS record types',
        endHoldMs: 800,
        nodes: [
          {
            id: 'laptop',
            type: 'laptop',
            x: -115,
            y: 80,
            tone: 'blue',
            urlText: 'www.example.com',
            label: 'Browser',
            labelPos: 'bottom',
          },
          {
            id: 'resolver',
            type: 'server',
            kind: 'dns',
            x: -20,
            y: 10,
            height: 30,
            tone: 'blue',
            label: 'Recursive Resolver',
            sublabel: '8.8.8.8 / 1.1.1.1',
            labelPos: 'bottom',
          },
          {
            id: 'root',
            type: 'server',
            kind: 'web',
            x: 10,
            y: -115,
            height: 24,
            tone: 'blue',
            label: 'DNS root (.)',
            sublabel: 'Replicated worldwide',
            labelPos: 'right',
          },
          {
            id: 'tld',
            type: 'server',
            kind: 'web',
            x: 85,
            y: -55,
            height: 24,
            tone: 'blue',
            label: 'TLD Server (.com)',
            labelPos: 'right',
          },
          {
            id: 'auth',
            type: 'server',
            kind: 'web',
            x: 130,
            y: 15,
            height: 24,
            tone: 'mint',
            label: 'Authoritative DNS',
            sublabel: 'example.com',
            labelPos: 'right',
          },
          {
            id: 'dnscard',
            type: 'tableCard',
            x: 75,
            y: 105,
            tone: 'blue',
            title: 'DNS Records',
            badge: 'DoT/DoH',
            rows: [
              { k: 'A / AAAA', v: '198.51.100.42 / IPv6', tone: 'mint' },
              { k: 'CNAME / NS', v: 'Alias / Auth NS', tone: 'blue' },
              { k: 'MX / TXT', v: 'Mail / SPF-DKIM', tone: 'amber' },
            ],
          },
        ],
        edges: [
          { id: 'e-cli-res', from: ['laptop', 'right'], to: ['resolver', 'left'], tone: 'blue' },
          { id: 'e-res-cli', from: ['resolver', 'left'], to: ['laptop', 'right'], tone: 'mint', curveOffset: 26 },
          { id: 'e-res-root', from: ['resolver', 'top'], to: ['root', 'left'], tone: 'blue' },
          { id: 'e-root-res', from: ['root', 'left'], to: ['resolver', 'top'], tone: 'amber', curveOffset: 24 },
          { id: 'e-res-tld', from: ['resolver', 'right'], to: ['tld', 'left'], tone: 'blue' },
          { id: 'e-tld-res', from: ['tld', 'left'], to: ['resolver', 'right'], tone: 'amber', curveOffset: 24 },
          { id: 'e-res-auth', from: ['resolver', 'bottom'], to: ['auth', 'left'], tone: 'blue' },
          { id: 'e-auth-res', from: ['auth', 'left'], to: ['resolver', 'bottom'], tone: 'mint', curveOffset: 24 },
        ],
        packets: [
          { id: 'pkt-q', label: '? example.com', tone: 'blue' },
          { id: 'pkt-ref', label: 'Ask next ->', tone: 'amber' },
          { id: 'pkt-ip', label: 'A: 198.51.100.42', tone: 'mint' },
        ],
        phases: [
          {
            id: 'ask-resolver',
            duration: 2800,
            holdMs: 400,
            caption: "The browser asks a DNS resolver for the website’s IP address.",
            activeNodes: ['laptop', 'resolver'],
            edgeStates: { 'e-cli-res': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-cli-res', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-q', edge: 'e-cli-res', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 'ask-root',
            duration: 2900,
            holdMs: 400,
            caption: "On a cache miss, a root server can point the resolver to .com.",
            activeNodes: ['resolver', 'root'],
            edgeStates: { 'e-res-root': 'active', 'e-root-res': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-res-root', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-q', edge: 'e-res-root', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-root-res', start: 0.5, end: 0.9 },
              { type: 'packet', packet: 'pkt-ref', edge: 'e-root-res', start: 0.52, end: 0.94 },
            ],
          },
          {
            id: 'ask-tld',
            duration: 2900,
            holdMs: 400,
            caption: "The .com server points to the servers responsible for example.com.",
            activeNodes: ['resolver', 'tld'],
            edgeStates: { 'e-res-tld': 'active', 'e-tld-res': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-res-tld', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-q', edge: 'e-res-tld', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-tld-res', start: 0.5, end: 0.9 },
              { type: 'packet', packet: 'pkt-ref', edge: 'e-tld-res', start: 0.52, end: 0.94 },
            ],
          },
          {
            id: 'ask-auth-done',
            duration: 3300,
            holdMs: 600,
            caption: "The site’s DNS server returns the address. The resolver saves it and replies.",
            activeNodes: ['auth', 'resolver', 'laptop', 'dnscard'],
            edgeStates: { 'e-res-auth': 'active', 'e-auth-res': 'active', 'e-res-cli': 'active' },
            nodeStates: {
              resolver: { cached: true },
              laptop: { screenText: '198.51.100.42', loaded: true },
              dnscard: { highlightRows: [0] },
            },
            tracks: [
              { type: 'edgeDraw', edge: 'e-auth-res', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-auth-res', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-res-cli', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-res-cli', start: 0.52, end: 0.95, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          nodes: {
            laptop: { x: -165, y: -165, labelPos: 'right', labelDx: 12 },
            resolver: { x: -60, y: -40, labelPos: 'bottom', labelDy: 14 },
            root: { x: -20, y: -100, labelPos: 'top' },
            tld: { x: 25, y: -20, labelPos: 'bottom', labelDy: 14 },
            auth: { x: 70, y: 65, labelPos: 'bottom', labelDy: 16 },
            dnscard: { x: 175, y: 175 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 11 - Subnet Check & Finding Gateway Door (ARP Broadcast)
       =======================================================================*/
    {
      short: "Find your router (ARP)",
      part: 'PART 3',
      layer: 'ARP and IPv4',
      layerTone: 'coral',
      buildsOn: 'Builds on Step 10: you know IP 198.51.100.42; now find your Gateway\'s physical MAC.',
      plainEnglish: "For a destination outside your home network, the laptop sends the next local frame to the router.",
      title: "How your laptop finds the local router",
      body: [
        'Using the <b>Subnet Mask</b> (<code>/24</code>), your laptop compares Network vs. Host bits: <code>198.51.100.42</code> is outside <code>192.168.1.0/24</code>, so the packet must go to <b>Default Gateway 192.168.1.1</b>.',
        'Hardware only delivers by physical <b>MAC address</b>. Your laptop sends an <b>ARP Broadcast</b> to every device on the LAN; only the router answers directly with its MAC, which gets saved in the <b>ARP Table</b>.',
      ],
      metrics: { cidr: '/24 Split', scope: 'Local LAN only', cache: 'ARP Table' },
      callout: {
        kind: 'insight',
        text: 'ARP works at the boundary between Internet (IP) and Link (MAC) layers - only for your first local hop.',
      },
      diagram: {
        ariaLabel: 'Subnet check then ARP broadcast to all local devices with only the router replying with its MAC address',
        endHoldMs: 750,
        zones: [
          {
            x0: -145,
            y0: -105,
            x1: 55,
            y1: 120,
            tone: 'coral',
            label: 'LOCAL LAN BROADCAST',
            labelWorld: [-25, -96],
          },
        ],
        nodes: [
          {
            id: 'laptop',
            type: 'laptop',
            x: -105,
            y: 60,
            tone: 'blue',
            urlText: '192.168.1.15',
            label: 'Your Laptop',
            labelPos: 'bottom',
          },
          {
            id: 'phone',
            type: 'phone',
            x: -85,
            y: -60,
            tone: 'stone',
            urlText: '',
            label: 'Phone (.1.20)',
            sublabel: 'Ignores ARP',
            labelPos: 'top',
          },
          {
            id: 'tv',
            type: 'television',
            x: -5,
            y: 80,
            tone: 'stone',
            label: 'Smart TV',
            labelPos: 'bottom',
          },
          {
            id: 'gw',
            type: 'router',
            x: 20,
            y: -25,
            tone: 'coral',
            code: 'GW',
            topBadge: 'Router MAC',
            topBadgeTone: 'coral',
            label: 'Gateway',
            labelPos: 'right',
          },
          {
            id: 'arpcard',
            type: 'tableCard',
            x: 115,
            y: 55,
            tone: 'coral',
            title: 'Subnet & ARP Cache',
            badge: 'L2 <-> L3',
            rows: [
              { k: 'Mask /24', v: '198.51.100.42 = Remote', tone: 'amber' },
              { k: 'Next Hop', v: '192.168.1.1 (GW)', tone: 'blue' },
              { k: 'ARP Entry', v: 'Pending...', tone: 'coral' },
            ],
          },
        ],
        edges: [
          { id: 'e-bc-phn', from: ['laptop', 'top'], to: ['phone', 'bottom'], tone: 'coral', dashed: true },
          { id: 'e-bc-tv', from: ['laptop', 'right'], to: ['tv', 'left'], tone: 'coral', dashed: true },
          { id: 'e-bc-gw', from: ['laptop', 'right'], to: ['gw', 'left'], tone: 'coral' },
          { id: 'e-arp-rep', from: ['gw', 'left'], to: ['laptop', 'right'], tone: 'mint', curveOffset: 26 },
          { id: 'e-gw-card', from: ['gw', 'right'], to: ['arpcard', 'top'], tone: 'coral', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [
          { id: 'pkt-who', label: 'Who has .1.1?', tone: 'coral' },
          { id: 'pkt-mac', label: 'Router MAC', tone: 'mint' },
        ],
        phases: [
          {
            id: 'subnet-check',
            duration: 2800,
            holdMs: 400,
            caption: "The laptop checks the address and sees that the server is outside its local network.",
            activeNodes: ['laptop', 'arpcard'],
            nodeStates: { arpcard: { highlightRows: [0, 1] } },
            tracks: [],
          },
          {
            id: 'arp-bcast',
            duration: 3200,
            holdMs: 450,
            caption: "ARP asks which device on the local network has the router’s IPv4 address.",
            activeNodes: ['laptop', 'phone', 'tv', 'gw'],
            edgeStates: { 'e-bc-phn': 'active', 'e-bc-tv': 'active', 'e-bc-gw': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-bc-phn', start: 0.05, end: 0.6 },
              { type: 'edgeDraw', edge: 'e-bc-tv', start: 0.05, end: 0.6 },
              { type: 'edgeDraw', edge: 'e-bc-gw', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-who', edge: 'e-bc-gw', start: 0.08, end: 0.9 },
            ],
          },
          {
            id: 'arp-unicast',
            duration: 3200,
            holdMs: 550,
            caption: "The router replies with its hardware address, called a MAC address.",
            activeNodes: ['gw', 'laptop', 'arpcard'],
            dimNodes: ['phone', 'tv'],
            edgeStates: { 'e-arp-rep': 'active', 'e-gw-card': 'active' },
            nodeStates: {
              gw: { showExtra: true },
              arpcard: { highlightRows: [2], rowValues: { 2: '02:00:00:00:00:01' } },
            },
            tracks: [
              { type: 'edgeDraw', edge: 'e-arp-rep', start: 0.05, end: 0.65 },
              { type: 'packet', packet: 'pkt-mac', edge: 'e-arp-rep', start: 0.08, end: 0.92, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          zones: [
            { x0: -205, y0: -225, x1: 35, y1: 15, tone: 'coral', label: 'LAN BROADCAST', labelWorld: [-165, -215] },
          ],
          nodes: {
            phone: { x: -185, y: -155, labelPos: 'left', labelDx: -12 },
            laptop: { x: -115, y: -65, labelPos: 'left', labelDx: -14 },
            tv: { x: -55, y: 15, labelPos: 'left', labelDx: -12 },
            gw: { x: 35, y: -85, labelPos: 'bottom', labelDy: 18 },
            arpcard: { x: 165, y: 165 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 12 - Highway Routing Across ASes (BGP, TTL & ICMP)
       =======================================================================*/
    {
      short: "Route the packets (IP)",
      part: 'PART 3',
      layer: 'IP routing',
      layerTone: 'amber',
      buildsOn: 'Builds on Step 11: Gateway forwards your packet hop-by-hop across the internet.',
      plainEnglish: "Each router reads the destination IP address and chooses the next hop using its routing table.",
      title: "How routers pass packets along",
      body: [
        'Border routers exchange reachable IP ranges and full <b>AS Paths</b> over <b>BGP (TCP port 179)</b>. Because BGP trusts announcements between operators, misconfigurations cause <b>BGP hijacking</b>.',
        'Every hop swaps Link-layer MACs while keeping Destination IP fixed, decrementing <b>TTL</b> by 1 (<code>64 -> 63 -> 62</code>). If TTL hits <code>0</code>, the router drops it and sends an <b>ICMP</b> error - used by <code>traceroute</code> and <code>ping</code>.',
      ],
      metrics: { bgp: 'TCP 179 (Path-Vector)', ttl: '64 -> 0 Guard', icmp: 'ping / traceroute' },
      callout: {
        kind: 'insight',
        text: 'DNS TTL = seconds a name stays cached. IP TTL = router hops left before the packet self-destructs.',
      },
      diagram: {
        ariaLabel: 'Packet hopping across AS1, AS2, AS3 via BGP routes with TTL decrement and ICMP error branch',
        endHoldMs: 800,
        nodes: [
          { id: 'gw', type: 'router', x: -135, y: 75, tone: 'coral', code: 'GW', label: 'Gateway', labelPos: 'bottom' },
          { id: 'as1', type: 'router', x: -65, y: 25, tone: 'amber', code: 'AS 1', topBadge: 'TTL: 63', topBadgeTone: 'amber', label: 'Your ISP', labelPos: 'bottom' },
          { id: 'as2', type: 'router', x: 5, y: -25, tone: 'amber', code: 'AS 2', topBadge: 'TTL: 62', topBadgeTone: 'amber', label: 'Backbone', labelPos: 'bottom' },
          { id: 'as3', type: 'router', x: 75, y: -75, tone: 'amber', code: 'AS 3', topBadge: 'TTL: 61', topBadgeTone: 'amber', label: 'Destination ISP', labelPos: 'bottom' },
          { id: 'srv', type: 'server', kind: 'web', x: 140, y: -115, height: 28, tone: 'blue', label: '198.51.100.42', labelPos: 'top' },
          { id: 'icmp', type: 'stageNode', x: -5, y: 85, tone: 'coral', code: 'ICMP', label: 'TTL expired', sublabel: 'ICMP error', labelPos: 'bottom' },
          {
            id: 'hdrcard',
            type: 'tableCard',
            x: 95,
            y: 65,
            tone: 'amber',
            title: 'BGP & IP Header',
            badge: 'TCP 179',
            rows: [
              { k: 'AS Path', v: 'AS1 -> AS2 -> AS3', tone: 'amber' },
              { k: 'Dest IP', v: '198.51.100.42 (Fixed)', tone: 'blue' },
              { k: 'IP TTL', v: '64', tone: 'coral' },
            ],
          },
        ],
        edges: [
          { id: 'e-gw-as1', from: ['gw', 'right'], to: ['as1', 'left'], tone: 'amber' },
          { id: 'e-as1-as2', from: ['as1', 'right'], to: ['as2', 'left'], tone: 'amber' },
          { id: 'e-as2-as3', from: ['as2', 'right'], to: ['as3', 'left'], tone: 'amber' },
          { id: 'e-as3-srv', from: ['as3', 'right'], to: ['srv', 'left'], tone: 'blue' },
          { id: 'e-as2-icmp', from: ['as2', 'bottom'], to: ['icmp', 'top'], tone: 'coral', dashed: true },
          { id: 'e-icmp-gw', from: ['icmp', 'left'], to: ['gw', 'bottom'], tone: 'coral', curveOffset: -22 },
        ],
        packets: [
          { id: 'pkt-ip', label: 'IP -> .34', tone: 'amber' },
          { id: 'pkt-icmp', label: 'ICMP Time Exceeded', tone: 'coral' },
        ],
        phases: [
          {
            id: 'bgp-start',
            duration: 3000,
            holdMs: 450,
            caption: "Networks exchange route information using BGP. Routers use their tables to forward packets.",
            activeNodes: ['gw', 'as1', 'hdrcard'],
            edgeStates: { 'e-gw-as1': 'active' },
            nodeStates: { as1: { showExtra: true }, hdrcard: { highlightRows: [0, 2], rowValues: { 2: '63 (-1)' } } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-gw-as1', start: 0.05, end: 0.55 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-gw-as1', start: 0.1, end: 0.9 },
            ],
          },
          {
            id: 'hop-ttl',
            duration: 3100,
            holdMs: 450,
            caption: "Each IPv4 router lowers the hop limit, called TTL, by at least one.",
            activeNodes: ['as1', 'as2', 'as3', 'hdrcard'],
            edgeStates: { 'e-gw-as1': 'active', 'e-as1-as2': 'active', 'e-as2-as3': 'active' },
            nodeStates: {
              as1: { showExtra: true },
              as2: { showExtra: true },
              as3: { showExtra: true },
              hdrcard: { highlightRows: [1, 2], rowValues: { 2: '61 (-1/hop)' } },
            },
            tracks: [
              { type: 'edgeDraw', edge: 'e-as1-as2', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-as1-as2', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-as2-as3', start: 0.5, end: 0.9 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-as2-as3', start: 0.52, end: 0.94 },
            ],
          },
          {
            id: 'icmp-guard',
            duration: 3100,
            holdMs: 450,
            caption: "If the limit reaches zero, the router drops the packet and can report the error using ICMP.",
            activeNodes: ['as2', 'icmp', 'gw', 'hdrcard'],
            edgeStates: { 'e-as2-icmp': 'active', 'e-icmp-gw': 'active' },
            nodeStates: { hdrcard: { highlightRows: [2], rowValues: { 2: '0 -> ICMP Drop!' } } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-as2-icmp', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-icmp', edge: 'e-as2-icmp', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-icmp-gw', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-icmp', edge: 'e-icmp-gw', start: 0.52, end: 0.94 },
            ],
          },
          {
            id: 'arrive-srv',
            duration: 2900,
            holdMs: 550,
            caption: "A packet with hops remaining can reach the destination server.",
            activeNodes: ['as3', 'srv'],
            edgeStates: { 'e-as3-srv': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-as3-srv', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-as3-srv', start: 0.1, end: 0.92, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          nodes: {
            gw: { x: -195, y: -195, labelPos: 'right', labelDx: 14 },
            as1: { x: -135, y: -95, labelPos: 'right', labelDx: 14 },
            as2: { x: -65, y: -15, labelPos: 'left', labelDx: -14 },
            icmp: { x: 30, y: -70, labelPos: 'bottom', labelDy: 18 },
            as3: { x: -20, y: 70, labelPos: 'right', labelDx: 14 },
            srv: { x: 45, y: 120, labelPos: 'left', labelDx: -14 },
            hdrcard: { x: 195, y: 195 },
          },
          edges: {
            'e-gw-as1': { from: ['gw', 'bottom'], to: ['as1', 'top'], tone: 'amber' },
            'e-as1-as2': { from: ['as1', 'bottom'], to: ['as2', 'top'], tone: 'amber' },
            'e-as2-as3': { from: ['as2', 'bottom'], to: ['as3', 'top'], tone: 'amber' },
            'e-as3-srv': { from: ['as3', 'bottom'], to: ['srv', 'top'], tone: 'blue' },
            'e-as2-icmp': { from: ['as2', 'right'], to: ['icmp', 'left'], tone: 'coral', dashed: true },
            'e-icmp-gw': { from: ['icmp', 'top'], to: ['gw', 'right'], tone: 'coral', curveOffset: 24 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 13 - Ports, Sockets & TCP 3-Way Handshake
       =======================================================================*/
    {
      short: "Connect with TCP",
      part: 'PART 4',
      layer: 'TCP',
      layerTone: 'mint',
      buildsOn: 'Builds on Step 12: packets reach the server machine; now knock on Port 443 reliably.',
      plainEnglish: "The browser and server exchange three messages to agree on where their byte streams begin.",
      title: "How TCP opens a connection",
      body: [
        'A <b>Port</b> (0-65535) picks the right server program (<code>443</code> HTTPS, <code>80</code> HTTP, <code>22</code> SSH, <code>53</code> DNS). Five values - <code>(srcIP, srcPort, dstIP, dstPort, protocol)</code> - form a unique <b>5-tuple socket</b>.',
        'TCP runs a <b>3-way handshake</b> (<code>SYN -> SYN-ACK -> ACK</code>) taking <b>1 round trip</b>. Once open, TCP numbers every byte for ordered delivery, retransmits drops, and applies <b>flow</b> + <b>congestion control</b>.',
      ],
      metrics: { port: ':443 HTTPS', handshake: '1 RTT', guarantees: 'Ordered + Reliable' },
      callout: {
        kind: 'insight',
        text: 'This example uses TCP. HTTP/3 uses QUIC, which includes TLS in its own connection setup.',
      },
      diagram: {
        ariaLabel: 'TCP three-way handshake SYN, SYN-ACK, ACK sequence bridge with 5-tuple socket card',
        endHoldMs: 750,
        nodes: [
          { id: 'client', type: 'laptop', x: -95, y: 75, tone: 'mint', urlText: 'src :54321', label: 'Browser Socket', labelPos: 'bottom' },
          {
            id: 'bridge',
            type: 'sequenceBridge',
            from: [-58, 38],
            to: [42, -62],
            showLock: false,
            lanes: [
              { id: 'syn', z: 34, dir: 1, label: '1. Start (SYN)', tone: 'blue', labelDy: -16 },
              { id: 'synack', z: 21, dir: -1, label: '2. Reply (SYN-ACK)', tone: 'mint', labelDy: -16 },
              { id: 'ack', z: 8, dir: 1, label: '3. Confirm (ACK)', tone: 'blue', labelDy: -16 },
            ],
          },
          { id: 'server', type: 'server', kind: 'web', x: 80, y: -95, height: 36, tone: 'mint', topBadge: 'Port :443 Open', topBadgeTone: 'mint', label: 'Web server', sublabel: 'TCP port 443', labelPos: 'bottom' },
          {
            id: 'sockcard',
            type: 'tableCard',
            x: 78,
            y: 70,
            tone: 'mint',
            title: '5-Tuple Socket & TCP',
            badge: '1 RTT',
            rows: [
              { k: '5-Tuple', v: '.1.15:54321 -> .34:443 (TCP)', tone: 'mint' },
              { k: 'Reliability', v: 'Sequence + Retransmit', tone: 'blue' },
              { k: 'Pacing', v: 'Flow + Congestion Control', tone: 'amber' },
            ],
          },
        ],
        edges: [
          { id: 'e-srv-sock', from: ['server', 'bottom'], to: ['sockcard', 'top'], tone: 'mint', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [],
        phases: [
          {
            id: 'tcp-syn',
            duration: 2900,
            holdMs: 450,
            caption: "SYN. The browser asks to connect and shares its starting number.",
            activeNodes: ['client', 'bridge', 'sockcard'],
            nodeStates: { sockcard: { highlightRows: [0] } },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'syn', start: 0.05, end: 0.92 }],
          },
          {
            id: 'tcp-synack',
            duration: 3000,
            holdMs: 450,
            caption: "SYN-ACK. The server confirms that number and shares its own.",
            activeNodes: ['server', 'bridge'],
            nodeStates: { bridge: { completedLanes: ['syn'] } },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'synack', start: 0.05, end: 0.92 }],
          },
          {
            id: 'tcp-ack',
            duration: 2900,
            holdMs: 450,
            caption: "ACK. The browser confirms the server’s number.",
            activeNodes: ['client', 'server', 'bridge'],
            edgeStates: { 'e-srv-sock': 'active' },
            nodeStates: {
              bridge: { completedLanes: ['syn', 'synack'] },
              server: { showExtra: true },
              client: { screenText: 'TCP Open', loaded: true },
            },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'ack', start: 0.05, end: 0.92 }],
          },
          {
            id: 'tcp-guarantees',
            duration: 3000,
            holdMs: 550,
            caption: "TCP keeps bytes in order and retransmits missing data.",
            activeNodes: ['client', 'server', 'sockcard'],
            edgeStates: { 'e-srv-sock': 'active' },
            nodeStates: {
              bridge: { completedLanes: ['syn', 'synack', 'ack'] },
              server: { showExtra: true },
              client: { screenText: 'TCP Open', loaded: true },
              sockcard: { highlightRows: [1, 2] },
            },
            tracks: [],
          },
        ],
        portrait: {
          nodes: {
            client: { x: -120, y: -55, labelPos: 'bottom', labelDy: 18 },
            bridge: { from: [-85, -80], to: [-30, -135] },
            server: { x: 10, y: -155, labelPos: 'bottom', labelDy: 18 },
            sockcard: { x: 135, y: 135 },
          },
          edges: {
            'e-srv-sock': { from: ['server', 'bottom'], to: ['sockcard', 'top'], tone: 'mint', dashed: true, arrow: 'none', pulse: false },
          },
        },
      },
    },

    /* =======================================================================
       STEP 14 - Locking the Connection (TLS 1.3, CA Trust, ECDHE & QUIC)
       =======================================================================*/
    {
      short: "Secure the connection (TLS)",
      part: 'PART 4',
      layer: 'TLS',
      layerTone: 'violet',
      buildsOn: 'Builds on Step 13: raw TCP sends plain text; TLS 1.3 locks it so nobody can peek.',
      plainEnglish: "TLS lets the browser verify the server’s identity and encrypt messages in both directions.",
      title: "How HTTPS protects the request",
      body: [
        'In this example, the browser starts <b>TLS 1.3</b> over TCP. Its first message, <b>ClientHello</b>, lists the security options it supports and can include the website name so the server knows which certificate to present.',
        'The browser checks the server’s certificate and its proof of identity. Both sides derive keys for the connection so they can protect the traffic that follows.',
      ],
      metrics: { standard: 'TLS 1.3 (1 RTT)', math: 'ECDHE Hybrid', alpn: 'H1 / H2 / H3' },
      callout: {
        kind: 'tip',
        text: 'Asymmetric crypto verifies identity once during the handshake; fast symmetric keys encrypt all bulk traffic afterward.',
      },
      diagram: {
        ariaLabel: 'TLS 1.3 handshake with ClientHello, ServerHello, CA Certificate Chain, and ECDHE shared symmetric key lock',
        endHoldMs: 800,
        nodes: [
          { id: 'client', type: 'laptop', x: -95, y: 75, tone: 'violet', hideStatusPill: true, label: 'Browser', labelPos: 'bottom' },
          {
            id: 'bridge',
            type: 'sequenceBridge',
            from: [-58, 38],
            to: [42, -62],
            showLock: true,
            lanes: [
              { id: 'chello', z: 36, dir: 1, label: '1. Secure setup', tone: 'blue', labelDy: -16 },
              { id: 'shello', z: 25, dir: -1, label: '2. Setup reply', tone: 'mint', labelDy: -16 },
              { id: 'cert', z: 14, dir: -1, label: '3. Digital ID', tone: 'mint', labelDy: -16 },
              { id: 'fin', z: 3, dir: 1, label: '4. Confirm setup', tone: 'blue', labelDy: -16 },
            ],
          },
          { id: 'server', type: 'server', kind: 'web', x: 80, y: -95, height: 36, tone: 'violet', label: 'Web server', labelPos: 'bottom' },
          {
            id: 'cacard',
            type: 'tableCard',
            x: 78,
            y: 70,
            tone: 'violet',
            title: 'TLS Trust & Hybrid Keys',
            badge: '1 RTT / QUIC',
            rows: [
              { k: 'SNI / ALPN', v: 'example.com | h2/h3', tone: 'blue' },
              { k: 'CA Chain', v: 'Root -> Interm -> Leaf', tone: 'amber' },
              { k: 'ECDHE Key', v: 'Asymmetric -> Symmetric', tone: 'violet' },
            ],
          },
        ],
        edges: [
          { id: 'e-srv-ca', from: ['server', 'bottom'], to: ['cacard', 'top'], tone: 'violet', dashed: true, arrow: 'none', pulse: false },
        ],
        packets: [],
        phases: [
          {
            id: 'tls-clienthello',
            duration: 3000,
            holdMs: 450,
            caption: "The browser says which security options it supports and sends a key share.",
            activeNodes: ['client', 'bridge', 'cacard'],
            nodeStates: { cacard: { highlightRows: [0] } },
            tracks: [{ type: 'bridgeLane', node: 'bridge', lane: 'chello', start: 0.05, end: 0.92 }],
          },
          {
            id: 'tls-serverhello',
            duration: 3100,
            holdMs: 450,
            caption: "The server sends its own key share and proves its identity with a certificate.",
            activeNodes: ['server', 'bridge', 'cacard'],
            edgeStates: { 'e-srv-ca': 'active' },
            nodeStates: { bridge: { completedLanes: ['chello'] }, cacard: { highlightRows: [1] } },
            tracks: [
              { type: 'bridgeLane', node: 'bridge', lane: 'shello', start: 0.04, end: 0.5 },
              { type: 'bridgeLane', node: 'bridge', lane: 'cert', start: 0.42, end: 0.92 },
            ],
          },
          {
            id: 'tls-verify-ecdhe',
            duration: 3200,
            holdMs: 550,
            caption: "The browser verifies the certificate. Both sides derive matching encryption keys.",
            activeNodes: ['client', 'server', 'bridge', 'cacard'],
            edgeStates: { 'e-srv-ca': 'active' },
            nodeStates: {
              bridge: { completedLanes: ['chello', 'shello', 'cert'] },
              client: { loaded: true },
              server: { showExtra: true },
              cacard: { highlightRows: [1, 2] },
            },
            tracks: [
              { type: 'bridgeLane', node: 'bridge', lane: 'fin', start: 0.04, end: 0.65 },
              { type: 'bridgeLock', node: 'bridge', start: 0.45, end: 0.95 },
            ],
          },
        ],
        portrait: {
          nodes: {
            client: { x: -120, y: -55, labelPos: 'bottom', labelDy: 18 },
            bridge: { from: [-85, -80], to: [-30, -135] },
            server: { x: 10, y: -155, labelPos: 'bottom', labelDy: 18 },
            cacard: { x: 135, y: 135 },
          },
          edges: {
            'e-srv-ca': { from: ['server', 'bottom'], to: ['cacard', 'top'], tone: 'violet', dashed: true, arrow: 'none', pulse: false },
          },
        },
      },
    },

    /* =======================================================================
       STEP 15 - HTTP Request & CDN Edge Cache (Part 3 Steps 6 & 7a)
       =======================================================================*/
    {
      short: "Ask for the page (HTTP)",
      part: 'PART 4',
      layer: 'HTTP and CDN',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 14: inside the locked TLS tunnel, your browser sends GET /photo?id=42.',
      plainEnglish: "The browser asks for a page or file. A nearby CDN server may already have a copy.",
      title: "How a nearby server can answer",
      body: [
        'Only now does the browser send <code>GET /photo?id=42</code> over the secure connection. HTTP/1.1 and HTTP/2 commonly use TLS over TCP. HTTP/3 uses QUIC with TLS built into connection setup.',
        'If the item is static or cacheable, a nearby Anycast <b>CDN Edge Server</b> serves it immediately (<b>Cache Hit</b>). Dynamic requests (<b>Cache Miss</b>) continue onward to the origin data center.',
      ],
      metrics: { request: 'GET /photo?id=42', hit: 'Served from Edge', miss: 'Forwards to Origin' },
      callout: {
        kind: 'insight',
        text: 'CDNs use the same Anycast routing trick as DNS root servers to land your request at the closest city data center.',
      },
      diagram: {
        ariaLabel: 'Browser sending encrypted HTTP request to nearby CDN Edge server showing Cache Hit vs Cache Miss to origin',
        endHoldMs: 750,
        nodes: [
          { id: 'browser', type: 'laptop', x: -115, y: 75, tone: 'blue', urlText: 'GET /photo?id=42', label: 'Browser', labelPos: 'bottom' },
          { id: 'cdn', type: 'server', kind: 'cdn', x: 0, y: 0, height: 30, tone: 'mint', label: 'CDN Edge (Anycast)', sublabel: 'May have a saved copy', labelPos: 'bottom' },
          { id: 'origin', type: 'server', kind: 'web', x: 115, y: -85, tone: 'blue', label: 'Origin server', labelPos: 'bottom' },
        ],
        edges: [
          { id: 'e-br-cdn', from: ['browser', 'right'], to: ['cdn', 'left'], tone: 'violet' },
          { id: 'e-cdn-hit', from: ['cdn', 'left'], to: ['browser', 'right'], tone: 'mint', curveOffset: 36 },
          { id: 'e-cdn-orig', from: ['cdn', 'right'], to: ['origin', 'left'], tone: 'blue' },
        ],
        packets: [
          { id: 'pkt-req', label: 'GET /photo', tone: 'violet' },
          { id: 'pkt-hit', label: '200 OK (Cache Hit)', tone: 'mint' },
          { id: 'pkt-miss', label: 'Cache Miss ->', tone: 'blue' },
        ],
        phases: [
          {
            id: 'send-http',
            duration: 2900,
            holdMs: 450,
            caption: "The browser sends an encrypted request for the product page.",
            activeNodes: ['browser', 'cdn'],
            edgeStates: { 'e-br-cdn': 'encrypted' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-br-cdn', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-req', edge: 'e-br-cdn', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 'cdn-hit',
            duration: 3000,
            holdMs: 450,
            caption: "Cache hit. The nearby CDN server sends a saved copy.",
            activeNodes: ['cdn', 'browser'],
            edgeStates: { 'e-br-cdn': 'encrypted', 'e-cdn-hit': 'active' },
            nodeStates: { cdn: { hit: true }, browser: { loaded: true } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-cdn-hit', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-hit', edge: 'e-cdn-hit', start: 0.1, end: 0.92 },
            ],
          },
          {
            id: 'cdn-miss',
            duration: 3000,
            holdMs: 550,
            caption: "Cache miss. The CDN asks the website’s origin server for the content.",
            activeNodes: ['cdn', 'origin'],
            edgeStates: { 'e-cdn-orig': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-cdn-orig', start: 0.05, end: 0.6 },
              { type: 'packet', packet: 'pkt-miss', edge: 'e-cdn-orig', start: 0.1, end: 0.92, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          nodes: {
            browser: { x: -175, y: -175, labelPos: 'right', labelDx: 14 },
            cdn: { x: -10, y: -10, labelPos: 'right', labelDx: 14 },
            origin: { x: 175, y: 175, labelPos: 'bottom' },
          },
          edges: {
            'e-br-cdn': { from: ['browser', 'bottom'], to: ['cdn', 'top'], tone: 'violet' },
            'e-cdn-hit': { from: ['cdn', 'top'], to: ['browser', 'bottom'], tone: 'mint', curveOffset: 44 },
            'e-cdn-orig': { from: ['cdn', 'bottom'], to: ['origin', 'top'], tone: 'blue' },
          },
        },
      },
    },

    /* =======================================================================
       STEP 16 - Inside the Origin Data Center (LB, Reverse Proxy, App Fleet & DB)
       =======================================================================*/
    {
      short: "Build the reply",
      part: 'PART 4',
      layer: 'Web servers',
      layerTone: 'blue',
      buildsOn: 'Builds on Step 15: dynamic requests enter the origin data center to build a custom page.',
      plainEnglish: "A website can spread work across app servers. An app server may read a database to build the reply.",
      title: "What happens inside a website",
      body: [
        'Dynamic traffic arrives at a <b>Load Balancer</b> (operating at <b>L4</b> TCP IP/port or <b>L7</b> HTTP URLs) that spreads load across healthy machines, then hits a <b>Reverse Proxy</b> (Nginx/Envoy) handling <b>TLS termination</b>, compression, and caching.',
        '<b>App Servers</b> run business logic and query the <b>Database</b> for photo <code>id=42</code>. The <code>200 OK</code> response travels back out, gets encrypted, and your browser parses HTML/JS to paint pixels on screen.',
      ],
      metrics: { lb: 'L4 or L7', proxy: 'Nginx / Envoy', flow: 'App -> DB -> 200 OK' },
      callout: {
        kind: 'tip',
        text: 'Reverse proxies terminate TLS once at the door so internal backend app servers do not manage individual certificates.',
      },
      diagram: {
        ariaLabel: 'The load balancer and reverse proxy forward a request to one app server. The app server reads a database and returns a response through the proxy.',
        endHoldMs: 850,
        nodes: [
          { id: 'lb', type: 'server', kind: 'lb', x: -135, y: 75, height: 28, tone: 'blue', label: 'Load Balancer', sublabel: 'L4 or L7', labelPos: 'bottom' },
          { id: 'proxy', type: 'server', kind: 'proxy', x: -55, y: 15, height: 30, tone: 'violet', label: 'Reverse proxy', labelPos: 'bottom' },
          { id: 'app1', type: 'server', kind: 'web', x: 35, y: -45, height: 26, tone: 'blue', label: 'App Server 1', labelPos: 'top' },
          { id: 'app2', type: 'server', kind: 'web', x: 35, y: 55, height: 26, tone: 'blue', label: 'App Server 2', labelPos: 'bottom' },
          { id: 'db', type: 'database', x: 130, y: -15, tone: 'amber', label: 'Database', sublabel: 'id=42 rows', labelPos: 'right' },
        ],
        edges: [
          { id: 'e-lb-px', from: ['lb', 'right'], to: ['proxy', 'left'], tone: 'blue' },
          { id: 'e-px-app1', from: ['proxy', 'right'], to: ['app1', 'left'], tone: 'blue' },
          { id: 'e-px-app2', from: ['proxy', 'right'], to: ['app2', 'left'], tone: 'blue', dashed: true },
          { id: 'e-app1-db', from: ['app1', 'right'], to: ['db', 'top'], tone: 'amber' },
          { id: 'e-db-app1', from: ['db', 'bottom'], to: ['app1', 'bottom'], tone: 'mint', curveOffset: 24 },
          { id: 'e-app-px', from: ['app1', 'left'], to: ['proxy', 'right'], tone: 'mint', curveOffset: -25 },
          { id: 'e-px-lb', from: ['proxy', 'left'], to: ['lb', 'right'], tone: 'mint', curveOffset: -25 },
        ],
        packets: [
          { id: 'pkt-req', label: 'GET ?id=42', tone: 'blue' },
          { id: 'pkt-sql', label: 'Query id=42', tone: 'amber' },
          { id: 'pkt-rows', label: 'Photo details', tone: 'amber' },
          { id: 'pkt-ok', label: 'HTTP 200 OK', tone: 'mint' },
        ],
        phases: [
          {
            id: 'lb-to-proxy',
            duration: 3100,
            holdMs: 450,
            caption: "The load balancer and proxy pass the request to an app server.",
            activeNodes: ['lb', 'proxy', 'app1'],
            edgeStates: { 'e-lb-px': 'active', 'e-px-app1': 'active', 'e-px-app2': 'bypassed' },
            nodeStates: { proxy: { showExtra: true } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-lb-px', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-req', edge: 'e-lb-px', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-px-app1', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-req', edge: 'e-px-app1', start: 0.52, end: 0.94 },
            ],
          },
          {
            id: 'app-to-db',
            duration: 3000,
            holdMs: 450,
            caption: "The app server looks up the product in the database.",
            activeNodes: ['app1', 'db'],
            edgeStates: { 'e-app1-db': 'active' },
            tracks: [
              { type: 'serverCompute', node: 'app1', start: 0.05, end: 0.5 },
              { type: 'edgeDraw', edge: 'e-app1-db', start: 0.1, end: 0.55 },
              { type: 'packet', packet: 'pkt-sql', edge: 'e-app1-db', start: 0.12, end: 0.58 },
              { type: 'dbScan', node: 'db', start: 0.48, end: 0.95 },
            ],
          },
          {
            id: 'return-render',
            duration: 3200,
            holdMs: 650,
            caption: "The website sends a reply. The browser uses it to display the page.",
            activeNodes: ['db', 'app1', 'proxy', 'lb'],
            edgeStates: { 'e-db-app1': 'active', 'e-app-px': 'active', 'e-px-lb': 'active' },
            nodeStates: { db: { rowsReady: true } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-db-app1', start: 0.04, end: 0.31 },
              { type: 'packet', packet: 'pkt-rows', edge: 'e-db-app1', start: 0.06, end: 0.33 },
              { type: 'edgeDraw', edge: 'e-app-px', start: 0.34, end: 0.64 },
              { type: 'packet', packet: 'pkt-ok', edge: 'e-app-px', start: 0.36, end: 0.66 },
              { type: 'edgeDraw', edge: 'e-px-lb', start: 0.67, end: 0.94 },
              { type: 'packet', packet: 'pkt-ok', edge: 'e-px-lb', start: 0.69, end: 0.97 },
            ],
          },
        ],
        portrait: {
          nodes: {
            lb: { x: -175, y: -145, labelPos: 'left', labelDx: -14 },
            proxy: { x: -85, y: -75, labelPos: 'right', labelDx: 14 },
            app1: { x: -25, y: 45, labelPos: 'left', labelDx: -14 },
            app2: { x: 85, y: 5, labelPos: 'right', labelDx: 14 },
            db: { x: 165, y: 165, labelPos: 'bottom', labelDy: 18 },
          },
          edges: {
            'e-lb-px': { from: ['lb', 'right'], to: ['proxy', 'top'], tone: 'blue', curveOffset: 24 },
            'e-px-app1': { from: ['proxy', 'bottom'], to: ['app1', 'top'], tone: 'blue' },
            'e-px-app2': { from: ['proxy', 'right'], to: ['app2', 'top'], tone: 'blue', dashed: true },
            'e-app1-db': { from: ['app1', 'bottom'], to: ['db', 'top'], tone: 'amber' },
            'e-db-app1': { from: ['db', 'left'], to: ['app1', 'left'], tone: 'mint', curveOffset: -36 },
            'e-app-px': { from: ['app1', 'top'], to: ['proxy', 'bottom'], curveOffset: 20 },
            'e-px-lb': { from: ['proxy', 'top'], to: ['lb', 'bottom'], curveOffset: 20 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 17 - Network Hardware Mapped to TCP/IP Layers (Part 4)
       =======================================================================*/
    {
      short: "Network equipment",
      part: 'PART 5',
      layer: 'Network devices',
      layerTone: 'stone',
      buildsOn: 'Builds on Steps 01-16: knowing a device\'s layer tells you exactly what it can read.',
      plainEnglish: "Modems handle signals, switches connect local devices, and routers connect networks.",
      title: "What each network device does",
      body: [
        'At <b>Layer 1 (Physical)</b>, a <b>Hub</b> blindly repeats electrical signals to all ports, while a <b>Modem</b> (MOdulator-DEModulator) converts digital bits to/from ISP fiber/coax signals. At <b>Layer 2 (Link)</b>, a <b>Switch</b> and <b>Wi-Fi AP</b> learn <b>MAC</b> addresses.',
        'At <b>Layer 3 (Internet)</b>, a <b>Router</b> reads <b>IP</b> tables (plus NAT/DHCP). Above it, <b>Firewalls</b> inspect IP/Port up to HTTP, <b>Load Balancers</b> run at <b>L4</b> or <b>L7</b>, and <b>Reverse Proxies</b> read full HTTP URLs.',
      ],
      metrics: { l1: 'Hub / Modem', l2: 'Switch / AP', l3to7: 'Router / FW / LB / Proxy' },
      callout: {
        kind: 'insight',
        text: 'Interview rule of thumb: Signal = L1, MAC = L2, IP = L3, Port = L4, HTTP URLs/headers = L7.',
      },
      table: {
        headers: ['Device', 'Primary Layer', 'What It Reads'],
        rows: [
          ['Hub / Modem', 'Physical (L1)', 'Raw electrical/optical signals'],
          ['Switch / Wi-Fi AP', 'Link (L2)', 'MAC addresses per port'],
          ['Router', 'Internet (L3)', 'Destination IP + routing table (+NAT/DHCP)'],
          ['Firewall / LB / Proxy', 'L3-L7', 'IP/Ports (L4) up to HTTP URLs/headers (L7)'],
        ],
      },
      diagram: {
        ariaLabel: 'Network hardware devices arranged by TCP/IP layer from L1 Modem and Hub through L2 Switch and AP, L3 Router, to L4-L7 Firewall Load Balancer and Reverse Proxy',
        endHoldMs: 800,
        zones: [
          { x0: -165, y0: 10, x1: -20, y1: 155, tone: 'coral', label: 'L1-L2 PHYSICAL / LINK', labelWorld: [-125, 148] },
          { x0: -20, y0: -48, x1: 50, y1: 42, tone: 'amber', label: 'L3 INTERNET', labelWorld: [10, -40] },
          { x0: 45, y0: -145, x1: 175, y1: -10, tone: 'blue', label: 'L4-L7 TRANSPORT / APP', labelWorld: [120, 15] },
        ],
        nodes: [
          { id: 'modem', type: 'modem', x: -145, y: 78, tone: 'coral', label: 'Modem (L1)', sublabel: 'Signal convert', labelPos: 'left' },
          { id: 'hub', type: 'hub', x: -105, y: 132, tone: 'stone', label: 'Hub (L1)', sublabel: 'Floods all ports', labelPos: 'bottom' },
          { id: 'sw', type: 'switch', x: -85, y: 28, tone: 'coral', code: 'MAC', label: 'Switch (L2)', sublabel: 'MAC -> Port', labelPos: 'top' },
          { id: 'ap', type: 'router', x: -40, y: 95, tone: 'coral', code: 'AP', showArcs: true, label: 'Access point', labelPos: 'bottom' },
          { id: 'rtr', type: 'router', x: 10, y: 0, tone: 'amber', code: 'IP', label: 'Router (L3)', sublabel: 'IP + NAT/DHCP', labelPos: 'bottom' },
          { id: 'fw', type: 'firewall', x: 68, y: -48, tone: 'coral', label: 'Firewall', labelPos: 'bottom' },
          { id: 'lb', type: 'server', kind: 'lb', x: 118, y: -98, height: 26, tone: 'mint', label: 'Load balancer', labelPos: 'top' },
          { id: 'px', type: 'server', kind: 'proxy', x: 155, y: -28, height: 28, tone: 'blue', label: 'Reverse Proxy (L7)', labelPos: 'right' },
        ],
        edges: [
          { id: 'e-m-sw', from: ['modem', 'top'], to: ['sw', 'bottom'], tone: 'coral' },
          { id: 'e-h-sw', from: ['hub', 'top'], to: ['sw', 'bottom'], tone: 'stone', dashed: true },
          { id: 'e-sw-rtr', from: ['sw', 'right'], to: ['rtr', 'left'], tone: 'coral' },
          { id: 'e-ap-rtr', from: ['ap', 'top'], to: ['rtr', 'bottom'], tone: 'coral' },
          { id: 'e-rtr-fw', from: ['rtr', 'right'], to: ['fw', 'left'], tone: 'amber' },
          { id: 'e-fw-lb', from: ['fw', 'right'], to: ['lb', 'left'], tone: 'mint' },
          { id: 'e-lb-px', from: ['lb', 'right'], to: ['px', 'top'], tone: 'blue' },
        ],
        packets: [
          { id: 'pkt-mac', label: 'MAC Frame', tone: 'coral' },
          { id: 'pkt-ip', label: 'IP Packet', tone: 'amber' },
          { id: 'pkt-http', label: 'HTTP L7', tone: 'blue' },
        ],
        phases: [
          {
            id: 'hw-l1',
            duration: 3000,
            holdMs: 450,
            caption: "A modem works with signals. A hub repeats incoming bits to its other ports.",
            activeNodes: ['modem', 'hub'],
            edgeStates: { 'e-m-sw': 'active', 'e-h-sw': 'active' },
            tracks: [{ type: 'edgeDraw', edge: 'e-m-sw', start: 0.08, end: 0.85 }],
          },
          {
            id: 'hw-l2',
            duration: 3000,
            holdMs: 450,
            caption: "A switch or Wi-Fi access point forwards local traffic using hardware addresses.",
            activeNodes: ['sw', 'ap'],
            edgeStates: { 'e-sw-rtr': 'active', 'e-ap-rtr': 'active' },
            nodeStates: { sw: { portIdx: 3 } },
            tracks: [
              { type: 'wifiPulse', node: 'ap', cycles: 2 },
              { type: 'edgeDraw', edge: 'e-sw-rtr', start: 0.05, end: 0.65 },
              { type: 'packet', packet: 'pkt-mac', edge: 'e-sw-rtr', start: 0.1, end: 0.9 },
            ],
          },
          {
            id: 'hw-l3',
            duration: 2900,
            holdMs: 450,
            caption: "A router forwards packets between networks using IP addresses.",
            activeNodes: ['rtr'],
            edgeStates: { 'e-rtr-fw': 'active' },
            tracks: [
              { type: 'edgeDraw', edge: 'e-rtr-fw', start: 0.05, end: 0.65 },
              { type: 'packet', packet: 'pkt-ip', edge: 'e-rtr-fw', start: 0.1, end: 0.9 },
            ],
          },
          {
            id: 'hw-l4-l7',
            duration: 3200,
            holdMs: 600,
            caption: "Firewalls filter traffic. Load balancers and proxies decide where to send requests.",
            activeNodes: ['fw', 'lb', 'px'],
            edgeStates: { 'e-fw-lb': 'active', 'e-lb-px': 'active' },
            nodeStates: { fw: { showExtra: true } },
            tracks: [
              { type: 'edgeDraw', edge: 'e-fw-lb', start: 0.04, end: 0.45 },
              { type: 'packet', packet: 'pkt-http', edge: 'e-fw-lb', start: 0.06, end: 0.48 },
              { type: 'edgeDraw', edge: 'e-lb-px', start: 0.5, end: 0.92 },
              { type: 'packet', packet: 'pkt-http', edge: 'e-lb-px', start: 0.52, end: 0.95, persistAtEnd: true },
            ],
          },
        ],
        portrait: {
          zones: [
            { x0: -225, y0: -232, x1: -18, y1: -73, tone: 'coral', label: 'L1-L2 PHYSICAL / LINK', labelWorld: [-175, -225] },
            { x0: -95, y0: -60, x1: 95, y1: 35, tone: 'amber', label: 'L3 INTERNET', labelWorld: [-55, -52] },
            { x0: 3, y0: 49, x1: 206, y1: 209, tone: 'blue', label: 'L4-L7 TRANSPORT / APP', labelWorld: [36, 193] },
          ],
          nodes: {
            modem: { x: -210, y: -155, labelPos: 'bottom', labelDy: 16 },
            hub: { x: -135, y: -215, labelPos: 'bottom', labelDy: 16 },
            sw: { x: -135, y: -85, labelPos: 'bottom', labelDy: 16 },
            ap: { x: -54, y: -140, labelPos: 'bottom', labelDy: 16 },
            rtr: { x: -5, y: -5, labelPos: 'right', labelDx: 14 },
            fw: { x: 25, y: 95, labelPos: 'left', labelDx: -14 },
            lb: { x: 107, y: 65, labelPos: 'right', labelDx: 12 },
            px: { x: 185, y: 185, labelPos: 'bottom', labelDy: 18 },
          },
        },
      },
    },

    /* =======================================================================
       STEP 18 - The Complete End-to-End Journey (Color-Coded Summary)
       =======================================================================*/
    {
      short: "Tell the whole story",
      part: 'PART 5',
      layer: 'Recap',
      layerTone: 'mint',
      plainEnglish: 'Find the address, open a secure connection, ask for the page, and show the reply.',
      title: 'From a website name to a page',
      body: [
        '<b>Find it.</b> Your browser asks DNS which IP address goes with the website name.',
        '<b>Connect.</b> Routers carry traffic between you and the server. Your browser opens a connection and uses TLS to protect it.',
        '<b>Ask.</b> The browser sends an HTTP request. A CDN or the website’s own servers can answer.',
        '<b>Show it.</b> Page data comes back in packets. The browser reads it, fetches more files if needed, and draws the page.',
      ],
      callout: {
        kind: 'insight',
        text: 'A quick way to tell the story is to follow one request out and one response back.',
      },
      diagram: pageTrip,
    },
  ],
};

// The classroom sequence reuses the original drawings and their technical notes.
export function findInternetReferenceStep(number) {
  return internetLesson.steps.findIndex((step) => step.referenceScene === number);
}

const minimumCaptionMs = 4000;
const captionSettleMs = 900;
const captionMsPerWord = 300;
const beatHoldMs = 100;
const screenHoldMs = 200;

function readingDuration(caption) {
  return Math.max(minimumCaptionMs, captionSettleMs + caption.trim().split(/\s+/).length * captionMsPerWord);
}

export const internetLesson = {
  ...technicalReference,
  aspect: null,
  steps: classroomSteps.map(({ scene, title, plainEnglish, labels = {}, beats }) => {
    const original = technicalReference.steps[scene - 1];
    const basePhases = original.diagram.phases.map((phase, index) => {
      const [caption, voiceover] = beats[index] || [phase.caption, phase.caption];
      return {
        ...phase,
        caption,
        voiceover,
        duration: readingDuration(caption),
        holdMs: beatHoldMs,
      };
    });

    const enhanced = enhanceWalkthroughStep(scene, basePhases);

    return {
      ...original,
      referenceScene: scene,
      part: original.part || `Topic ${scene}`,
      layer: original.layer || 'Core Concept',
      layerTone: original.layerTone || 'blue',
      buildsOn: original.buildsOn || '',
      short: title,
      title,
      plainEnglish,
      metrics: enhanced.metrics || original.metrics || null,
      legend: enhanced.legend || ['req', 'res'],
      speaker: '',
      diagram: {
        ...original.diagram,
        endHoldMs: screenHoldMs,
        focusEdges: true,
        tablesInNotes: false,
        scene: enhanced.phases[0]?.scene || null,
        nodes: original.diagram.nodes.map((node) => ({
          ...node,
          label: labels[node.id] ?? node.label,
        })),
        phases: enhanced.phases,
      },
    };
  }),
};
