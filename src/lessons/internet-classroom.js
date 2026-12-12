// Each beat pairs the on-screen caption with a fuller explanation for Notes.
export const classroomSteps = [
  {
    scene: 1,
    title: 'How do you get a photo from far away?',
    plainEnglish: 'Imagine asking a library to mail you a photo.',
    beats: [
      [
        'Find the library’s street address so you know where to write.',
        'Imagine a library across town has a photo you want. You know its name, but the mail carrier needs a street address. Looking it up tells you where to send the request.',
      ],
      [
        'Ask for the photo so the library knows what to send.',
        'The address gets your letter to the library. The words inside tell the librarian what to send. On the web, the website’s address and the request have those same two jobs.',
      ],
      [
        'Add your return address so the library knows where to reply.',
        'The librarian finds the photo and mails a copy to your return address. Follow that same pattern online. Find where to send the request, ask for the photo, and get a reply.',
      ],
    ],
  },
  {
    scene: 6,
    title: 'Get an address on Wi-Fi',
    plainEnglish: 'Checking into a hotel gives you a room number and directions.',
    labels: { device: 'Your device', router: 'Home router' },
    beats: [
      [
        'Wi-Fi reaches the router. Your device still needs a local address.',
        'Think of joining Wi-Fi as walking into a hotel lobby. Your laptop can reach the front desk, but it needs an address for its own room. It calls out to ask who can give it network settings.',
      ],
      [
        'The router offers a local address and directions for reaching the internet.',
        'On this network, the router runs the service that lends out addresses. That service is the DHCP server. Its offer includes an available local address and the router’s address, which is the way out of the home network.',
      ],
      [
        'Your device picks an offer and requests the address before using it.',
        'An offer is like a room the front desk can give you. Your device sends a request so the chosen DHCP server knows which offer to confirm. If other servers offered settings, they learn which offer was picked.',
      ],
      [
        'DHCP confirms your device can use the address so replies can reach it.',
        'The DHCP server confirms the loan, called a lease. Your device now knows its own local address, where to send traffic leaving home, and usually which service to ask for website addresses.',
      ],
    ],
  },
  {
    scene: 9,
    title: 'Read the link before sending anything',
    plainEnglish: 'A web link gives you a library name and the item you want.',
    labels: { bcache: 'Browser’s saved addresses', oscache: 'Device’s saved addresses', resolver: 'DNS service' },
    beats: [
      [
        'The website name says where to ask. The link also names the page.',
        'You click a link for the photo. The browser separates the website name, example dot com, from the rest of the link, which identifies the photo page. It needs to know where the website is before it can ask for that page.',
      ],
      [
        'A saved address lets the browser skip a lookup it already did.',
        'Before calling the library, you might check your address book. The browser does the same with a cache, a short-term store of answers it already has. A usable saved address lets the browser skip the lookup.',
      ],
      [
        'If the device has no saved address either, the browser asks a DNS service.',
        'The device also keeps recent answers that other apps can reuse. In our example, both caches are empty, so the browser asks DNS. The service handling the lookup is called a resolver.',
      ],
    ],
  },
  {
    scene: 10,
    title: 'Turn the website name into an address',
    plainEnglish: 'Use a directory to find the address behind a name.',
    labels: { resolver: 'DNS resolver', root: 'Root directory', tld: '“.com” directory', auth: 'Website’s DNS' },
    beats: [
      [
        'The browser asks DNS for a destination address routers can use.',
        'People can remember example dot com. Routers forward traffic using a numeric destination called an IP address. The browser asks a DNS resolver to match the name to an address.',
      ],
      [
        'With no saved answer, the resolver asks the root where to find .com.',
        'Think of starting at a directory that tells you which section to search. With an empty cache, the resolver asks a root server. The root points it to the servers that handle names ending in dot-com.',
      ],
      [
        'The .com directory points to the service that keeps this website’s records.',
        'The dot-com servers tell the resolver who keeps the records for example dot com. That service is called the authoritative DNS server. The referrals narrow the search until the resolver reaches the source.',
      ],
      [
        'The answer gives the browser an IP address to connect to.',
        'The website’s DNS supplies the address record. The resolver sends the address back to the browser and can save the answer for later. Now the browser has a destination for its connection.',
      ],
    ],
  },
  {
    scene: 11,
    title: 'Find the first stop out of your home',
    plainEnglish: 'Rewind to the first handoff. The router is your local mail carrier.',
    labels: { laptop: 'Your device', gw: 'Home router', phone: 'Phone' },
    beats: [
      [
        'To reach an outside address, hand the message to the router first.',
        'We just followed the DNS lookup. Now zoom in on how any message leaves home, including a DNS query to an outside resolver. Your laptop can see that the destination is outside the local network, so it hands the message to the router.',
      ],
      [
        'Your device asks who has the router’s IP to identify its first stop.',
        'Your laptop knows the router’s IP address from its network settings. For this IPv4 example, the local delivery also needs the router’s MAC address, an identifier used on this link. If it has no saved answer, it asks the local network using ARP.',
      ],
      [
        'The router identifies itself locally. The website remains the final destination.',
        'The router answers with its MAC address. That is like knowing which carrier takes the letter from your door. It gets the packet to the first stop while the destination IP still tells later routers where the packet is headed.',
      ],
    ],
  },
  {
    scene: 7,
    title: 'Share a public address and sort the replies',
    plainEnglish: 'Think of apartments sharing one street address.',
    labels: { laptop: 'Laptop', phone: 'Phone', nat: 'Home router' },
    beats: [
      [
        'Different local addresses help the router tell the laptop and phone apart.',
        'Your laptop and phone have different private addresses, like apartment numbers in one building. Those addresses identify devices inside your home. Here, both devices use the same public IPv4 address when talking to the internet.',
      ],
      [
        'The router uses one public address and tracks each conversation separately.',
        'The router replaces the private sender address with its public address and tracks the conversation using a number called a port. Think of it as writing a claim number beside an outgoing request. This is a common form of network address translation, or NAT.',
      ],
      [
        'The router checks its record to send each reply to the right device.',
        'The reply is addressed to the router’s public address. The router checks the port and its saved translation, then restores the local destination. That is how the right laptop or phone gets the answer.',
      ],
    ],
  },
  {
    scene: 8,
    title: 'Make room for more internet addresses',
    plainEnglish: 'When a town runs low on street numbers, longer numbers make more room.',
    labels: { cgnat: 'Provider’s address sharing', v4net: 'Internet' },
    beats: [
      [
        'Some providers share public IPv4 addresses across homes because they’re scarce.',
        'IPv4 is the older address system in our example. It has a limited supply of public addresses. Some providers stretch that supply by sharing one public address across several homes and keeping track of the replies. That is carrier-grade NAT.',
      ],
      [
        'Longer IPv6 addresses make room for far more devices.',
        'IPv6 has room for vastly more addresses, so networks can give devices distinct addresses without depending on IPv4 address sharing. Both systems are in use. Back in our photo example, let’s look at what each message carries.',
      ],
    ],
  },
  {
    scene: 4,
    title: 'Split delivery into four jobs',
    plainEnglish: 'Writing a letter and delivering it take different kinds of work.',
    labels: { stack: '' },
    beats: [
      [
        'The app decides what the message means. Here, it requests a photo page.',
        'The top job is deciding what the message means. When our browser makes its request, it asks for the photo page. This is the application layer. It is like the words you write in a letter.',
      ],
      [
        'Transport helps the receiver match data to the right app or conversation.',
        'A computer can handle many conversations at once. The transport layer helps sort the data into the right one. TCP, the kind we’ll see later, also keeps data in order and resends missing pieces.',
      ],
      [
        'The internet layer gives routers the destination IP for the trip.',
        'A sorting depot needs a destination on the envelope. For internet traffic, that destination is the IP address. This lets every router do its part without having to read the browser’s request.',
      ],
      [
        'The link carries data one hop, like from laptop to router.',
        'The link layer handles one leg at a time. Wi-Fi gets data across the room. A different link can take it from the router to another device. Each leg does its own local delivery.',
      ],
    ],
  },
  {
    scene: 5,
    title: 'Wrap the message in delivery labels',
    plainEnglish: 'Picture a letter inside a parcel with labels for different people.',
    labels: { encap: 'Add the labels', wire: 'Send the signal', decap: 'Read the labels' },
    beats: [
      [
        'The device adds a transport label so the receiver can find the right conversation.',
        'The browser’s message is the letter. The device adds information such as a port number, which helps the receiving computer sort incoming data. That is the first wrapper in this diagram.',
      ],
      [
        'The IP label names the destination. The outer label gets the packet to the router.',
        'The IP label tells routers where the data is headed. The outer link label handles today’s first handoff to the home router. Adding these wrappers around the message is called encapsulation.',
      ],
      [
        'Radio, electrical, or light signals carry the wrapped message across each link.',
        'Putting an address on a parcel still leaves the job of carrying it. On each link, the device turns the bits into a signal. Wi-Fi uses radio, and fibre carries pulses of light.',
      ],
      [
        'Each stop uses its own link label. The final device opens the remaining wrappers.',
        'A router takes off the incoming link wrapper and adds a fresh one for the next leg. At the destination, the device reads the remaining labels so the data reaches the right app or conversation.',
      ],
    ],
  },
  {
    scene: 2,
    title: 'Hand off between different networks',
    plainEnglish: 'A local delivery company can pass a parcel to a long-distance carrier.',
    labels: { t3: 'Your local provider', t2: 'Regional network', t1a: 'Long-distance network', t1b: 'Another network' },
    beats: [
      [
        'Your provider carries traffic from home toward networks that can reach the website.',
        'Your internet provider connects your home to its network. If a website is on another network, your provider needs a handoff. A local delivery company faces the same problem when a parcel is headed outside its area.',
      ],
      [
        'A provider can pay a connected network to reach destinations farther away.',
        'Sometimes a provider buys access to routes through another network. That service is called transit. It gives traffic somewhere to go when the local provider cannot reach the destination directly.',
      ],
      [
        'Networks can agree to hand traffic directly to each other for destinations they serve.',
        'Two networks can also connect and exchange traffic for the destinations they serve. That arrangement is called peering. The route depends on which networks are connected and what they agree to carry.',
      ],
    ],
  },
  {
    scene: 3,
    title: 'See where networks meet and cables cross',
    plainEnglish: 'Think of a shared depot and a long route between cities.',
    beats: [
      [
        'Networks meet at an internet exchange to hand off traffic directly.',
        'A shared depot gives many delivery companies a place to meet. An internet exchange does something similar for networks. Each can connect at the exchange and pass traffic to networks it has an agreement with.',
      ],
      [
        'If the route crosses an ocean, undersea fibre can carry the bits as light.',
        'A handoff between networks is one part of the trip. A physical link carries the data between places. For a route across an ocean, that link might be a fibre cable on the seafloor.',
      ],
    ],
  },
  {
    scene: 12,
    title: 'Choose the next stop for each packet',
    plainEnglish: 'At each sorting centre, someone reads the address and sends the parcel onward.',
    labels: { gw: 'Home router', as1: 'Your provider', as2: 'Long-distance network', as3: 'Website’s network', srv: 'Web server', icmp: 'Hop limit reached' },
    beats: [
      [
        'The router reads the destination to choose the packet’s next stop.',
        'Follow one small piece of data, called a packet. The home router checks the packet’s destination IP against the routes it knows and passes it to the next stop, which is your provider here.',
      ],
      [
        'Each router chooses where to pass the packet using the routes it knows about.',
        'A sorting centre picks the next depot for the same parcel. Routers work in much the same way. A handoff from one router to another is called a hop.',
      ],
      [
        'A hop limit makes routers drop packets that would otherwise keep circling.',
        'A routing mistake can send a packet around in a loop. Each router lowers a counter before forwarding. If the counter runs out, the router drops the packet so it cannot keep circling.',
      ],
      [
        'The packet arrives. This route can carry the messages that start a connection.',
        'We have seen how one packet reaches its destination. The browser still needs the server to confirm that it can start an ordered conversation. Now follow the setup messages that use the route.',
      ],
    ],
  },
  {
    scene: 13,
    title: 'Make sure both sides are ready',
    plainEnglish: 'Think of starting a call with “Can you hear me?”',
    labels: { client: 'Browser' },
    beats: [
      [
        'The browser starts the handshake by sharing the first number it will use for data.',
        'A handshake is a short exchange that sets up a conversation. It is like checking that you can hear each other before talking. In TCP, the first message, SYN, also tells the server what number the browser will start counting its data from.',
      ],
      [
        'The server confirms the browser’s number and sends its own.',
        'Think of the server saying, “I heard your starting number. Here is mine.” That combined reply is called SYN-ACK. The browser now has the number it needs to track data coming from the server.',
      ],
      [
        'The browser confirms the server’s number to show the reply arrived.',
        'The server still needs to know that the browser heard its number. The browser sends the last confirmation, called ACK. Both sides now know where the other side’s data numbering begins.',
      ],
      [
        'TCP uses those numbers to put data in order and spot missing pieces.',
        'Think of numbering the pages of a long letter. If some pages come out of order, you can put them back. In TCP, the numbers and confirmations help each side keep track of what arrived and recover missing data.',
      ],
    ],
  },
  {
    scene: 14,
    title: 'Check the website’s identity and protect the request',
    plainEnglish: 'Check the recipient’s ID before handing over a sealed letter.',
    beats: [
      [
        'To protect the photo request, the browser starts a secure setup called TLS.',
        'Our TCP connection can carry data, but the browser still needs to check who is on the other side and protect the request in transit. It sends a greeting to start TLS, the protection used by HTTPS.',
      ],
      [
        'The server shows a digital ID so the browser can verify the website.',
        'The server presents a certificate, a digital ID for the website, and proves it can use the matching private key. The browser checks that the ID is trusted and matches the name it meant to visit.',
      ],
      [
        'Both sides establish encryption keys to keep the request and reply private.',
        'The browser and server use information from the exchange to work out keys for this connection. They can use those keys to encrypt the request and reply. That lets the two ends read the messages and detect changes made along the way.',
      ],
    ],
  },
  {
    scene: 15,
    title: 'Send the request for the photo page',
    plainEnglish: 'It is like asking a nearby library branch for a copy.',
    labels: { cdn: 'Nearby copy (CDN)', origin: 'Website’s main server' },
    beats: [
      [
        'With the connection protected, the browser asks for the exact page in the link.',
        'The browser has an address and has set up a protected connection for this example. It can now send the actual request. HTTP is the format it uses to say which page it wants.',
      ],
      [
        'A nearby server can answer quickly if it already has a copy.',
        'Some websites keep copies of their files on servers near viewers. This group of servers is a content delivery network, or CDN. A nearby server with a usable copy can send it back, much like a library branch that has the item in stock.',
      ],
      [
        'Here, there is no saved copy, so the request goes to the main website.',
        'The diagram shows the quick-copy option, then the route our request takes. This time the nearby server has no usable copy. It asks the website’s main server, called the origin, to supply the answer.',
      ],
    ],
  },
  {
    scene: 17,
    title: 'What did the request pass through?',
    plainEnglish: 'Pause the trip to see who carries, sorts, and checks the delivery.',
    labels: { modem: 'Modem', hub: 'Hub', sw: 'Switch', rtr: 'Router', px: 'Website’s front desk' },
    beats: [
      [
        'A modem helps carry bits over a link. A hub repeats signals across its ports.',
        'Recall the trip from your device to the website. Different pieces of equipment have different jobs. A modem helps send and receive data over a particular kind of line. A hub is a simple repeater that sends what it hears to its other ports.',
      ],
      [
        'A switch or Wi-Fi access point helps messages reach devices on the same local network.',
        'For delivery inside a network, a switch learns which port leads to which device so it can usually send traffic where it belongs. A Wi-Fi access point connects wireless devices to the local network.',
      ],
      [
        'A router takes over when the destination is on a different network.',
        'Think of the router as the sorting centre between delivery areas. It deals with the packet’s destination IP and chooses the next network path. That is how a request can travel beyond its starting network.',
      ],
      [
        'The website screens incoming traffic and directs each request to a server.',
        'At the website’s entrance, a firewall can check whether traffic is allowed. Other systems spread the work and forward requests to the right service. Now we can return to our photo request and watch the site prepare the answer.',
      ],
    ],
  },
  {
    scene: 16,
    title: 'Why the website passes the request around',
    plainEnglish: 'A front desk can send your order to an available worker.',
    labels: { lb: 'Traffic distributor', proxy: 'Front desk', app1: 'App server 1', app2: 'App server 2' },
    beats: [
      [
        'The website routes the request to a server that can do the work.',
        'Our request has reached the website. A load balancer spreads traffic across available machines so one machine does not have to handle it all. A reverse proxy acts like a front desk, forwarding the request to an app server.',
      ],
      [
        'The app server checks the database for the photo’s details.',
        'Think of a worker checking the library catalogue. The app server looks up the photo’s details in a database. With that information, it can prepare the page the browser asked for.',
      ],
      [
        'The app server sends the answer back through the website’s front desk.',
        'The app server packages the result as a reply. It goes back through the systems that received the request, so it can be returned to the browser. Now follow the answer back across the internet.',
      ],
    ],
  },
  {
    scene: 18,
    title: 'Turn the reply into the photo you see',
    plainEnglish: 'It is like reading the library’s reply and opening the photo it sent.',
    beats: [
      [
        'Routers forward the answer back to you in small pieces called packets.',
        'The website’s reply is broken into pieces and sent toward your device. Routers use the return destination to forward them. TCP puts the data back in order in this example, and the browser reads the protected reply.',
      ],
      [
        'The browser reads the page instructions, fetches missing files, and shows the photo.',
        'A web page is a set of instructions and resources. The browser reads the instructions, asks for any additional files it needs, and draws what you see. You found the address, asked for the photo, and got the answer.',
      ],
    ],
  },
];
