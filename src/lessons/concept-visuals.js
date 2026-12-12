// Each item names the spoken/written phrase that reveals an example in the stage.
// "=" separates the phrase from its visual label; "|" separates successive reveals.
export const conceptVisuals = {
  1: [[
    'letter@sender=Physical letter|house@sender=Your house|front door@recipient=Target front door',
    'mailbox@mailbox=Local mailbox|postal hubs@postoffice=Shared sorting hubs',
    'Destination@recipient=Destination address (To)|Return@sender=Return address (From)',
    'IP address@sender=Unique network IP|byte@mailbox=First data byte',
  ]],
  6: [
    [
      'Wi-Fi@device=Your device|radio@router=Radio signal|access point@router=Wi-Fi access point',
      'Joining=Local link connected|settings=Address + network settings',
      'IP address@device=192.168.1.15|room number=Like room 15 in a hotel',
      'IP=Internet Protocol|rules=Shared communication rules',
      'address=192.168.1.15|available=Available on this network',
    ],
    [
      'hand=Enter settings manually|DHCP=Automatic network setup',
      'DHCP=DHCP|Dynamic=Dynamic Host|Configuration=Configuration Protocol',
      'Dynamic=Dynamic → can change|host=Host → device|Configuration=Configuration → settings',
      'server@router=Service that answers requests|router@router=Runs inside the home router',
      'laptop@device=Your laptop|client@device=Client → asks for settings',
      'address=192.168.1.15|limited time=Assigned temporarily|lease=Lease → renew before it expires',
    ],
    [
      'local IP=Your device: 192.168.1.15|replies=Replies return to this address',
      'subnet mask=255.255.255.0|local network=192.168.1.x is local in this example',
      'gateway@router=Home router: 192.168.1.1|outside=Next stop for outside destinations',
      'DNS=DNS server: 192.168.1.1|website=example.com → IP address',
      'ask=Ask → Offer|choose=Choose → Confirm',
    ],
  ],
  9: [[
    'browser=Browser|requests=Request a page|displays=Display the response',
    'server=Web server|requests=Request in → content out',
    'URL=Uniform Resource Locator|request=https://example.com/photo',
    'domain name=example.com → website|path=/photo → resource',
    'cache=Saved answer|skipped=Reuse it while valid',
  ]],
  10: [[
    'name=example.com|IP address=198.51.100.42',
    'DNS=Domain Name System|records=example.com → 198.51.100.42',
    'resolver=DNS resolver|behalf=Looks up the answer for you',
    'saved=Check the cache|referrals=Root → .com → website’s DNS',
    'authoritative=Website’s DNS service|publishes=Publishes the domain’s records',
  ]],
  11: [[
    'local=Your device → home router|before=This handoff also carries DNS queries',
    'destination IP=Final destination|across=198.51.100.42',
    'MAC address=Local delivery identifier|local link=Router: 02:00:00:00:00:01',
    'MAC=Media Access Control|next device=Identify the next device on this link',
    'ARP=Address Resolution Protocol|MAC=192.168.1.1 → router’s MAC',
    'saved=Check saved mapping|asks=Who has 192.168.1.1?',
  ]],
  7: [[
    'private=192.168.1.15 inside this home|reuse=Another home can use 192.168.1.15 too',
    'public=Public address|internet=Reachable through internet routing',
    'NAT=Network Address Translation|rewrites=Private sender → public sender|replies=Keep a record for the reply',
    'port=Address + port|conversations=192.168.1.15:54321',
    'ports=Laptop → public port 40001|several=Phone → public port 40002|share=One public IP, two conversations',
  ]],
  8: [[
    'IPv4=Internet Protocol version 4|limited=32-bit addresses → limited supply',
    'sharing=Many devices|supply=Share a public address',
    'CGNAT=Carrier-Grade NAT|provider=Provider shares addresses across homes',
    'IPv6=Internet Protocol version 6|larger=128-bit addresses → much more room',
    'alternative=IPv4 or IPv6|network=Use the versions your network supports',
  ]],
  4: [[
    'layer=One group of jobs|communication=Meaning • transport • addressing • link',
    'browser=Browser asks for a page|fibre=Fibre carries the bits',
    'Application=Application → meaning|Transport=Transport → app-to-app conversation',
    'Internet=Internet → destination|Link=Link → one local hop',
    'same=One web request|many=Wi-Fi → fibre → another network',
  ]],
  5: [[
    'Data=Information|bits=0 1 0 0 1 1 0 1',
    'packet=Data + delivery information|networks=An IP packet travels between networks',
    'header=Header |addresses=Destination + other delivery details|data=Header + data',
    'segment=TCP header + conversation data|IP packet=IP header + TCP segment',
    'Encapsulation=Data|wrappers=TCP → IP → link wrappers',
    'frame=Link header + IP packet|next link=New link → new local wrapper',
  ]],
  2: [[
    'network=Connected devices|exchange=Exchange data',
    'ISP=Internet Service Provider|connection=Connects your home',
    'internet=Your provider’s network|other=Connected networks → website',
    'Transit=Provider buys onward reach|another=Provider → transit network',
    'Peering=Direct exchange agreement|directly=Network A ⇄ Network B',
  ]],
  3: [[
    'IXP=Internet Exchange Point|shared=Shared meeting point for networks',
    'agreement=Network A + Network B|traffic=Agree which traffic to exchange',
    'Fibre=Thin glass|light=Bits encoded in light pulses',
    'Undersea=Fibre on the ocean floor|crossing=Coast → ocean cable → coast',
  ]],
  12: [[
    'router=Connect networks|destination=Read destination → choose next stop',
    'routing table=Destination → next stop|next stops=198.51.100.0/24 → provider',
    'configuration=Configured routes|protocols=Learned routes from other routers',
    'AS=Autonomous System|common=Networks with a common routing policy',
    'BGP=Border Gateway Protocol|announce=“I can reach these destinations”',
    'hop=Router A → router B|own=Each router selects its next stop',
    'TTL=Time To Live|limits=64 → 63 → 62 → … → 0',
    'ICMP=Internet Control Message Protocol|error=Hop limit reached → feedback',
  ]],
  13: [[
    'TCP=Transmission Control Protocol|ordered=Parts 1, 3, 2 → ordered 1, 2, 3',
    'connection=One tracked conversation|arrived=Sent → received → acknowledged',
    'source=Browser endpoint: port 54321|destination=Website service: port 443',
    '443=443 → HTTPS service|socket=Socket → application endpoint',
    'handshake=Opening exchange|need=Share setup information',
    'numbers=Number the data|order=Put pieces in order|missing=Detect a missing piece',
    'share=Browser’s start + server’s start|confirm=Each side confirms the other',
    'SYN=SYN → synchronize|ACK=ACK → acknowledge receipt',
    'TCP=This example: TCP + TLS|QUIC=HTTP/3: QUIC with TLS',
  ]],
  14: [[
    'connection=A route for data|protection=Protect its contents and detect changes',
    'TLS=Transport Layer Security|authenticates=Verify identity|protects=Protect the data',
    'Authentication=Check the website’s identity|certificate=Website name + public key',
    'proves=Proof using the private key|secret=Private key stays with the server',
    'authority=Certificate authority signs the ID|chain=Website certificate → trusted authority',
    'Encryption=Readable data|keys=Key → encrypted data|recover=Other endpoint’s key → readable data',
    'handshake=Check identity + establish keys|request=Then send the protected request',
    'Blue=Browser → server|Green=Server → browser',
  ]],
  15: [[
    'HTTP=Hypertext Transfer Protocol|requests=Request|responses=Response',
    'GET=GET /photo|retrieve=Please send the photo page',
    'HTTPS=HTTP over a secure connection|protected=Protected request ⇄ protected response',
    'CDN=Content Delivery Network|near=Copies on servers near viewers',
    'hit=Cache hit → use saved copy|miss=Cache miss → fetch a copy',
    'origin=Website’s source server|route=Nearby server → origin',
  ]],
  17: [[
    'trip=Your request’s journey|equipment=Look at the jobs along the way',
    'modem=Data bits|signals=Convert to suitable line signals',
    'hub=Hub → repeat to other ports|switch=Switch → forward to learned destination',
    'access point=Access point → wireless link|router=Router → between networks',
    'firewall=Traffic rules|allow=Allowed → pass|block=Blocked → stop',
    'home router=One home router box|routing=Router + Wi-Fi|DHCP=Firewall + DHCP service',
  ]],
  16: [[
    'app server=Application logic|photo=Find the photo information',
    'database=Organized information|retrieve=Query → matching records',
    'load balancer=Incoming requests|distributes=Server A • Server B • Server C',
    'reverse proxy=Website’s front desk|forwards=Request → appropriate service',
    'combined=One system can have several roles|separates=Here, each job has its own figure',
  ]],
  18: [[
    'HTML=Hypertext Markup Language|structure=Heading • paragraph • image',
    'CSS=CSS → appearance|JavaScript=JavaScript → behavior',
    'Images=Photo file|separate=Page instructions + separate resources',
    'Rendering=Read instructions|pixels=Build the pixels you see',
    'reuse=Reuse connections|cached=Reuse saved files|needs=Fetch what is still missing',
  ]],
};

export function visualCues(scene, introIndex, beatIndex, caption) {
  const authored = conceptVisuals[scene]?.[introIndex]?.[beatIndex];
  if (!authored) throw new Error('Missing visual for concept ' + scene + '/' + introIndex + '/' + beatIndex);
  return authored.split('|').map((item, index) => {
    const split = item.indexOf('=');
    const [phrase, node] = item.slice(0, split).split('@');
    const label = item.slice(split + 1).trim();
    const position = caption.toLowerCase().indexOf(phrase.toLowerCase());
    if (position < 0) throw new Error('Visual phrase missing from caption: ' + phrase);
    const word = index === 0 ? 0 : caption.slice(0, position).trim().split(/\s+/).filter(Boolean).length;
    return { word, label, node };
  });
}
