// Copyright (C) 2026 Joris Esch
// SPDX-License-Identifier: AGPL-3.0-or-later

// Four-bar, 120 BPM renders of GRV-8's synthesized kits. The audio clock owns
// the whole rotation, so throttling the page's animation never delays a beat.
const $ = (selector) => document.querySelector(selector);
const play = $('#play');
const volume = $('#volume');
const kits = ['808', '909'];
const steps = Array.from({ length: 16 }, (_, i) => {
  const step = document.createElement('span');
  step.textContent = String(i + 1).padStart(2, '0');
  $('.steps').append(step);
  return step;
});

let context, master, buffers, loading;
let sources = [];
let mode = 'auto';
let playing = false;
let epoch = 0;
let frame;

// Blend the last 20 ms before each downbeat into the next kit's own
// wraparound tail. No cut through the 808 bass and no shift in the attack.
function rotation(first, second) {
  const { length, sampleRate } = first;
  const result = context.createBuffer(1, 2 * length, sampleRate);
  const out = result.getChannelData(0);
  const fade = Math.round(sampleRate * 0.02);
  for (const [i, buffer] of [first, second].entries()) {
    const next = (i ? first : second).getChannelData(0);
    out.set(buffer.getChannelData(0), i * length);
    for (let j = 0; j < fade; j++) {
      const pos = (i + 1) * length - fade + j;
      out[pos] += (next[length - fade + j] - out[pos]) * (j + 1) / fade;
    }
  }
  return result;
}

async function load() {
  const [a, b] = await Promise.all(kits.map(async (kit) => {
    const response = await fetch(kit + '.wav');
    if (!response.ok) throw new Error('Could not load ' + kit);
    return context.decodeAudioData(await response.arrayBuffer());
  }));
  buffers = { 808: a, 909: b, auto: rotation(a, b) };
  display(true);
}

function setVolume() {
  $('#level').textContent = volume.value + '%';
  if (master) master.gain.setTargetAtTime(Number(volume.value) / 100, context.currentTime, 0.008);
}

function fadeTo(selected) {
  const now = context.currentTime;
  for (const { key, gain } of sources) {
    const level = gain.gain;
    level.cancelScheduledValues(now);
    level.setValueAtTime(level.value, now);
    level.linearRampToValueAtTime(key === selected ? 1 : 0, now + 0.02);
  }
}

function status(message) {
  const active = playing && context.state === 'running';
  $('#status').textContent = message;
  document.body.classList.toggle('playing', active);
  $('#play span').textContent = active ? 'Pause' : 'Play';
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = active ? 'playing' : 'paused';
}

// A phone call or a device sleeping can interrupt Web Audio. Keep the
// existing loop if the OS resumes it, and offer one-tap recovery otherwise.
function checkPlayback() {
  if (!playing) return;
  status(context.state === 'running' ? 'On air' : 'Interrupted');
}

function start() {
  if (playing || !buffers || context.state !== 'running') return;
  // Tune in to the current point in a 16-second cycle, even after a reload.
  const when = context.currentTime + 0.035;
  const offset = (Date.now() / 1000 + 0.035) % buffers.auto.duration;
  epoch = when - offset;
  sources = Object.entries(buffers).map(([key, buffer]) => {
    const node = context.createBufferSource();
    const gain = context.createGain();
    node.buffer = buffer;
    node.loop = true;
    node.connect(gain).connect(master);
    gain.gain.value = 0;
    if (key === mode) {
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(1, when + 0.012);
    }
    node.start(when, offset % buffer.duration);
    return { node, gain, key };
  });
  playing = true;
  status('On air');
  animate();
}

function pause() {
  if (!playing) return;
  fadeTo(null);
  for (const { node } of sources) node.stop(context.currentTime + 0.025);
  sources = [];
  playing = false;
  cancelAnimationFrame(frame);
  status('Paused');
}

async function listen(automatic = false) {
  try {
    if (!context) {
      context = new AudioContext({ sampleRate: 48000 });
      context.addEventListener('statechange', checkPlayback);
      master = context.createGain();
      master.connect(context.destination);
      setVolume();
    }
    if (!buffers) {
      status('Loading');
      loading ??= load().finally(() => { loading = null; });
    }
    // Resume directly inside the tap event on browsers with autoplay restrictions.
    if (!automatic) await context.resume();
    await loading;
    if (playing) checkPlayback();
    else if (context.state === 'running') start();
    else status('Ready');
  } catch (error) {
    console.error(error);
    status('Retry play');
  }
}

function toggle() {
  if (playing && context.state === 'running') pause();
  else listen();
}

play.addEventListener('click', toggle);
volume.addEventListener('input', setVolume);
document.querySelectorAll('[data-mode]').forEach((button) => {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b === button));
    if (playing) fadeTo(mode);
    display(true);
  });
});
document.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && !event.repeat && event.target === document.body) {
    event.preventDefault();
    toggle();
  }
});

// The three large digits use the seven segments of a drum machine display.
function digits(kit) {
  $('#kit').textContent = kit;
  const segments = [
    'M5 0H49L41 8H13Z', 'M54 3V39L46 35V11Z', 'M54 85V49L46 53V77Z',
    'M5 88H49L41 80H13Z', 'M0 85V49L8 53V77Z', 'M0 3V39L8 35V11Z', 'M4 44L12 40H42L50 44L42 48H12Z',
  ];
  $('#led').innerHTML = [...kit].map((digit, i) => {
    const off = { 8: -1, 0: 6, 9: 4 }[digit];
    return '<g transform="translate(' + (i * 57) + ',0)">' +
      segments.map((d, j) => '<path fill="currentColor" opacity="' + (j === off ? 0.07 : 1) + '" d="' + d + '"/>').join('') +
      '</g>';
  }).join('');
}

const canvas = $('canvas');
const pen = canvas.getContext('2d');
function drawWave(kit, bar) {
  if (!buffers) return;
  const audio = buffers[kit].getChannelData(0);
  const size = audio.length / 4;
  const scale = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  const { width, height } = canvas;
  const columns = Math.max(1, Math.floor(width / (2.5 * scale)));
  pen.fillStyle = '#ff8048';
  for (let i = 0; i < columns; i++) {
    const start = bar * size + Math.floor(i * size / columns);
    const end = bar * size + Math.floor((i + 1) * size / columns);
    let peak = 0;
    for (let k = start; k < end; k++) peak = Math.max(peak, Math.abs(audio[k]));
    const h = Math.max(scale, Math.sqrt(peak) * height);
    pen.fillRect(i * width / columns, (height - h) / 2, 1.7 * scale, h);
  }
}

let lastKit, lastBar, lastStep;
function display(force = false) {
  const length = buffers?.[808].duration ?? 8;
  const pos = playing ? (context.currentTime - epoch + length * 2) % (length * 2) : 0;
  const kit = mode === 'auto' ? kits[Math.floor(pos / length)] : mode;
  const bars = (pos % length) * 4 / length;
  const bar = Math.floor(bars);
  if (kit !== lastKit) digits(kit);
  if (force || kit !== lastKit || bar !== lastBar) {
    $('#bar').textContent = 'Bar 0' + (bar + 1) + ' / 04';
    drawWave(kit, bar);
    lastKit = kit;
    lastBar = bar;
  }
  const step = Math.floor((bars - bar) * 16);
  if (step !== lastStep) {
    steps[lastStep]?.classList.remove('on');
    steps[step].classList.add('on');
    lastStep = step;
  }
  $('#needle').style.left = (bars - bar) * 100 + '%';
}
function animate() {
  display();
  frame = requestAnimationFrame(animate);
}

window.addEventListener('resize', () => display(true));
window.addEventListener('pageshow', () => display(true));
document.addEventListener('visibilitychange', () => {
  if (playing && !document.hidden && context.state !== 'running') listen();
});
if ('audioSession' in navigator) navigator.audioSession.type = 'playback';
if ('mediaSession' in navigator && 'MediaMetadata' in window) {
  navigator.mediaSession.metadata = new MediaMetadata({
    title: '8v9', artist: 'GRV-8 Drum Radio', artwork: [{ src: '../icon-512.png', sizes: '512x512', type: 'image/png' }],
  });
  navigator.mediaSession.setActionHandler?.('play', () => listen());
  navigator.mediaSession.setActionHandler?.('pause', pause);
}
// Full songs use GRV-8's sequencer. Never start the drum loop over a song.
if (new URLSearchParams(location.search).get('song')?.trim()) {
  location.replace('../' + location.search + location.hash);
} else {
  display();
  listen(true);
}
