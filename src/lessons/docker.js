import { beat, lesson } from './short-lesson.js';

const shot = (name, seconds, caption, voice) =>
  beat('docker-' + name, seconds, caption, voice, 'docker-' + name);

const phases = [
  shot('rack', 8, [
    [0, .23, 'A Linux server runs a nightly export on Node 22.'],
    [.53, .89, 'The new audit API requires Node 24.'],
  ], 'Our nightly export needs Node 22. How do we run an audit API that needs Node 24 on the same Linux server?'),
  shot('conflict', 9, [
    [0, .2, 'Both scripts start with /usr/bin/node.'],
    [.36, .53, 'We replace that binary with Node 24.'],
    [.65, .96, 'The exporter rejects the new version on restart.'],
  ], 'Both programs use the same Node installation. We upgrade to 24. The API works, but the exporter checks for 22 and stops.'),
  shot('paths', 8, [
    [0, .28, 'We install each Node version in its own directory.'],
    [.55, .94, 'Both services still use the same operating system.'],
  ], 'We install both versions in separate folders. That fixes Node, but upgrading the operating system still affects both programs.'),
  shot('vm', 9, [
    [0, .2, 'The teams need to upgrade their systems independently.'],
    [.34, .58, 'We give each service virtual hardware and a guest OS.'],
    [.7, .97, 'Each stack is a virtual machine.'],
  ], 'Each team could have its own operating system, virtual CPU, memory and disk. That’s a virtual machine, or VM. Each team can upgrade independently.'),
  shot('hypervisor', 9, [
    [0, .24, 'Each VM sees its own CPUs and memory.'],
    [.42, .93, 'The hypervisor maps those resources to the physical server.'],
  ], 'Each VM sees its own hardware. Behind the scenes, a hypervisor shares the physical server’s CPU time and memory between them.'),
  shot('guests', 9, [
    [0, .31, 'Each guest boots a kernel to manage processes and memory.'],
    [.45, .94, 'The exporter can upgrade its kernel independently.'],
  ], 'The kernel is the part of the operating system that manages running programs and memory. Each VM has its own, so upgrades stay separate.'),
  shot('boot', 9, [
    [0, .31, 'A new VM boots its OS before the API can start.'],
    [.55, .95, 'Each guest also uses memory for its own OS.'],
  ], 'Before a new VM can run our API, it boots the kernel and starts system services. Both take time and memory.'),
  shot('containers', 9, [
    [0, .24, 'Both services can use the same Linux kernel.'],
    [.34, .63, 'We keep their processes, runtimes and files separate.'],
    [.71, .97, 'Each isolated environment is a container.'],
  ], 'Our services can share a Linux kernel. They just need separate files, running processes and versions of Node. Each isolated environment is a container.'),
  shot('compare', 9, [
    [0, .23, 'Two VMs boot two guest kernels.'],
    [.37, .6, 'The containers share a running kernel.'],
    [.69, .94, 'Starting a process usually takes less time than booting a VM.'],
  ], 'On the left, 2 VMs boot 2 kernels. On the right, both containers use 1 running kernel. That’s why containers usually start faster.'),
  shot('namespace', 9, [
    [0, .29, 'Each service sees its own process as PID 1.'],
    [.51, .68, 'The host sees two distinct processes.'],
    [.74, .96, 'Linux gives each container its own PID namespace.'],
  ], 'Why do both services show process ID 1? Linux gives each container its own PID namespace. The host sees 2 different IDs.'),
  shot('limits', 9, [
    [0, .22, 'We cap the exporter at half a CPU on average.'],
    [.36, .48, 'It uses 50 ms of CPU time in this 100 ms period.'],
    [.66, .96, 'A control group enforces the limit.'],
  ], 'Our exporter gets 50 milliseconds of CPU time every 100 milliseconds. A control group enforces this limit. Use it up and the exporter waits.'),
  shot('boundary', 8, [
    [0, .16, 'A cloud provider gives us a Linux VM.'],
    [.32, .63, 'We run both containers inside that guest.'],
    [.66, .96, 'Both containers share the guest kernel.'],
  ], 'We can combine them. Run both containers inside a cloud VM and they share that VM’s Linux kernel.'),
  beat('docker-engine', 9, [
    [0, .16, 'We use Docker to package and run the API.'],
    [.35, .51, 'The CLI sends a request to the Docker daemon.'],
    [.66, .95, 'The daemon uses a runtime to start the container.'],
  ], 'Let’s package the API with Docker. A command goes to a background service called the Docker daemon. It uses a runtime to start containers.'),
  shot('api', 9, [
    [0, .27, 'The API assigns an ID to each new event.'],
    [.39, .57, 'POST appends the event to a log file.'],
    [.68, .94, 'GET reads the saved records.'],
  ], 'On port 3000, POST saves each event with a unique ID. GET reads the log. We’ll use that ID to check our data.'),
  shot('file', 11, [
    [0, .28, 'The Dockerfile starts from Node 24 on Alpine Linux.'],
    [.34, .6, 'We create a writable directory and copy the server code.'],
    [.68, .97, 'The node user will run the startup command.'],
  ], 'Our Dockerfile starts with Node 24 on Alpine Linux. Set the working folder, allow data writes and copy the code. Choose user node. CMD sets the startup command.'),
  shot('build', 8, [
    [0, .25, 'We build from the directory containing both files.'],
    [.33, .57, 'The tag identifies this build as audit:v1.'],
    [.72, .96, 'The build produces an image. The server hasn’t started.'],
  ], 'Run docker build in this folder. Name the image audit:v1. The final dot tells Docker where to find the files.'),
  shot('layers', 9, [
    [0, .04, 'The base image supplies Alpine Linux and Node.js.'],
    [.32, .56, 'The build adds the data directory and server code.'],
    [.69, .96, 'The image stores the startup command as configuration.'],
  ], 'Read the image from the bottom up. Alpine and Node, then our data folder and code. The startup command hasn’t run yet.'),
  shot('run', 10, [
    [0, .31, 'We start a container from audit:v1.'],
    [.46, .66, 'The container gets a writable layer for its own changes.'],
    [.73, .96, 'The --rm flag removes this container when it exits.'],
  ], 'With docker run, Node starts inside a container. Changes go into a writable layer, leaving the image intact. With --rm, Docker removes the container on exit.'),
  shot('ports', 9, [
    [0, .28, 'We publish port 8080 on the host’s loopback address.'],
    [.46, .64, 'The API listens on port 3000 inside the container.'],
    [.72, .96, 'Docker forwards local traffic between those ports.'],
  ], 'Inside the container, our API listens on port 3000. Docker forwards local requests from port 8080 on the host to that port.'),
  beat('docker-route', 8, [
    [0, .18, 'A second terminal sends POST /events to port 8080.'],
    [.37, .57, 'The API appends one record to events.ndjson.'],
    [.7, .94, 'Once the write succeeds, the API returns HTTP 201.'],
  ], 'Send POST /events from another terminal. The API saves the event to a file, then replies with 201 Created.'),
  shot('replace', 9, [
    [0, .27, 'The first container saves the event in its writable layer.'],
    [.37, .51, 'We stop it and run the same image again.'],
    [.69, .98, 'The log is empty. Removing the container deleted that layer.'],
  ], 'Stop that container and start another from the same image. The log is empty. Removing the first container also removed the layer holding our event.'),
  shot('volume', 10, [
    [0, .29, 'We mount a named volume at /app/data.'],
    [.46, .7, 'The API now writes new records into the volume.'],
    [.75, .98, 'This change won’t recover the earlier record.'],
  ], 'Let’s keep the records separately. Mount a named volume at /app/data. Future events go there and survive container removal. The deleted event is already gone.'),
  shot('verify', 9, [
    [0, .29, 'We save a new event and copy its ID.'],
    [.4, .62, 'The replacement mounts the same volume.'],
    [.77, .98, 'GET returns the same event ID.'],
  ], 'Save another event. Replace the container, reconnect the volume and run GET. The event ID matches. Our data survived.'),
  shot('deploy', 9, [
    [0, .23, 'We push the tested image to a registry.'],
    [.33, .57, 'The deployment host pulls the image and starts the API.'],
    [.66, .98, 'The exporter still runs on Node 22. The API runs on Node 24.'],
  ], 'The registry distributes our image. The volume stays on its host. Now the exporter runs Node 22 alongside the API on Node 24.'),
];

export const docker = {
  ...lesson('docker', 'Developer Tools', 'Docker', phases, [
    { term: 'Deployment problem', summary: 'The version pins are example team requirements. Side-by-side runtime installs, separate hosts, VMs and containers solve different problems. Using a VM for each service gives separate guest kernels. Linux containers on one host share the host kernel. Docker Desktop may supply that Linux host in a VM.' },
    { term: 'Isolation and budgets', summary: 'PID, mount and network namespaces provide distinct views. Control groups account for resource use and can enforce limits. For example, <code>--cpus=0.5</code> limits CPU time and <code>--memory=256m</code> sets a memory limit. Neither guarantees reserved capacity. The kernel, configuration and privileges affect isolation.' },
    { term: 'Build locally', summary: 'With Docker running in Linux container mode, download <a href="/examples/docker/Dockerfile" download="Dockerfile">Dockerfile</a> and <a href="/examples/docker/server.mjs" download="server.mjs">server.mjs</a> into one empty folder. Run <code>docker build -t audit:v1 .</code> there. This demo uses Node 24 built-ins. Choose another tag if this one is in use.' },
    { term: 'First run', summary: 'Run <code>docker run --rm -p 127.0.0.1:8080:3000 audit:v1</code>. The app listens on 0.0.0.0 inside the container. Publishing on the host loopback address keeps the demo local. In the visuals a trailing backslash continues a Bash command. Use the single-line commands here in PowerShell.' },
    { term: 'Exercise the API', summary: 'In another terminal run <code>curl -X POST http://127.0.0.1:8080/events</code> and <code>curl http://127.0.0.1:8080/events</code>. Use curl.exe on Windows. POST appends a generated event. GET returns newline-delimited JSON. Stop with Ctrl+C. Without a mount, replacing this auto-removed container gives an empty log. Stopping alone normally preserves a container until removal.' },
    { term: 'Preserve the next event', summary: 'Use a fresh named volume. Run <code>docker run --rm -p 127.0.0.1:8080:3000 -v audit-data:/app/data audit:v1</code>. POST again, keep the ID, exit, repeat the same run command and GET. A local named volume outlives this container on this host. Back it up separately.' },
    { term: 'Deployment', summary: 'Build once, test and push to a registry. Deploy by digest when you need the exact image. Configure storage, access control, secrets and network policy per environment. The unauthenticated lab server reads the whole log and is for local testing only.' },
    { term: 'References', summary: '<a href="https://www.redhat.com/en/topics/virtualization/what-is-a-hypervisor" target="_blank" rel="noreferrer">Hypervisors</a> · <a href="https://docs.docker.com/engine/security/" target="_blank" rel="noreferrer">Isolation</a> · <a href="https://docs.docker.com/engine/containers/resource_constraints/" target="_blank" rel="noreferrer">Limits</a> · <a href="https://docs.docker.com/reference/dockerfile/" target="_blank" rel="noreferrer">Dockerfile</a> · <a href="https://docs.docker.com/engine/storage/volumes/" target="_blank" rel="noreferrer">Volumes</a>' },
  ]),
  subtitle: 'A nightly export on a Linux server',
  singleTake: true,
};
