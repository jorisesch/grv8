# GRV-8 local engine: native scsynth + sclang (SuperCollider 3.13, built
# without Qt, with PortAudio so sound goes out through PulseAudio), a small
# bridge that speaks OSC over WebSocket to the browser, and the web app.
#
# Build from the repo root:  docker compose build

ARG SC_VERSION=3.13.0

# ---------------------------------------------------------------- SuperCollider
FROM ubuntu:24.04 AS sc
ARG SC_VERSION
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential cmake ca-certificates curl pkg-config \
      libsndfile1-dev libfftw3-dev portaudio19-dev libasound2-dev \
      libreadline-dev libncurses-dev libudev-dev libboost-dev \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN curl -fsSL "https://github.com/supercollider/supercollider/releases/download/Version-${SC_VERSION}/SuperCollider-${SC_VERSION}-Source.tar.bz2" \
      | tar xj --strip-components=1 \
    # 3.13.0 misses this include with current GCC
    && sed -i '1i #include <cstdint>' common/SC_PaUtils.cpp
RUN mkdir build && cd build && cmake .. \
      -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=/opt/sc \
      -DAUDIOAPI=portaudio -DSC_QT=OFF -DSC_IDE=OFF -DSC_EL=OFF -DSC_VIM=OFF -DSC_ED=OFF \
      -DSUPERNOVA=OFF -DNO_X11=ON -DNO_AVAHI=ON -DSC_ABLETON_LINK=OFF -DSC_HIDAPI=OFF \
      -DINSTALL_HELP=OFF -DSC_USE_QTWEBENGINE=OFF -DNATIVE=OFF \
    && make -j"$(nproc)" && make install

# ---------------------------------------------------------------- web app
FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---------------------------------------------------------------- bridge deps
FROM node:22-slim AS bridge
WORKDIR /bridge
COPY docker/bridge/package.json docker/bridge/package-lock.json ./
RUN npm ci --omit=dev

# ---------------------------------------------------------------- runtime
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      libsndfile1 libfftw3-single3 libfftw3-double3 libportaudio2 libasound2t64 libasound2-plugins \
      libreadline8t64 libncurses6 libudev1 pulseaudio-utils ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=node:22-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=sc /opt/sc /opt/sc
ENV PATH=/opt/sc/bin:$PATH
# ALSA's default device goes to PulseAudio (PULSE_SERVER says where).
COPY docker/asound.conf /etc/asound.conf
COPY --from=bridge /bridge/node_modules /app/bridge/node_modules
COPY docker/bridge/ /app/bridge/
COPY synthdefs/ /app/synthdefs/
COPY --from=web /web/dist /app/web
COPY docker/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh \
    && printf '#!/bin/sh\nexec sclang /app/synthdefs/compile.scd "$@"\n' > /usr/local/bin/sclang-compile \
    && chmod +x /usr/local/bin/sclang-compile \
    && useradd -m grv && mkdir -p /home/grv/.local/share/SuperCollider/synthdefs && chown -R grv /home/grv
USER grv
EXPOSE 8080
ENTRYPOINT ["/app/entrypoint.sh"]
