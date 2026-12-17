# Local engine (Docker)

The image runs native **scsynth** and **sclang** (SuperCollider 3.13, built with
PortAudio and without Qt), a bridge that relays OSC between the browser and
scsynth over a WebSocket, and the web app itself on port 8080.

scsynth sends its sound to **PulseAudio**, so the container needs a PulseAudio
server to talk to. Pick your platform:

## macOS

```sh
brew install pulseaudio
pulseaudio --load="module-native-protocol-tcp auth-ip-acl=127.0.0.1;172.16.0.0/12;192.168.0.0/16 auth-anonymous=1" \
           --exit-idle-time=-1 --daemon
docker compose up --build
```

## Linux (PulseAudio or PipeWire)

```sh
HOST_UID=$(id -u) HOST_GID=$(id -g) docker compose -f docker-compose.yml -f docker-compose.linux.yml up --build
```

## Windows (WSL2)

WSLg ships a PulseAudio server. From a WSL shell:

```sh
PULSE_SERVER=unix:/mnt/wslg/PulseServer docker compose up --build
```
(and add `- /mnt/wslg:/mnt/wslg` under `volumes:` in `docker-compose.yml`.)

## Use it

Open http://localhost:8080 and press **LOCAL**, or keep using `npm run dev` on
:5173 and press **LOCAL** there. The status light turns green when scsynth answers.

The port is published on 127.0.0.1 only, and the bridge accepts WebSocket
connections only from pages on localhost, because the compile endpoint runs
SuperCollider code. To allow another origin, set `ALLOWED_ORIGINS`.

## Without sound

`docker logs` shows scsynth's output. If it can't open the audio device, check
that `PULSE_SERVER` points at a running server (`pactl info` inside the
container: `docker compose exec groovebox pactl info`).
