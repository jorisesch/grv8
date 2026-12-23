import { h } from './dom.js';

const HOUR = 60 * 60 * 1000;

// One deadline per transport session. Song and episode boundaries never reset it.
export function listeningTimer(ask, stop, clock = globalThis) {
  let timer, dismiss;
  function clear() {
    clock.clearTimeout(timer);
    timer = undefined;
    dismiss?.();
    dismiss = undefined;
  }
  function start() {
    clear();
    timer = clock.setTimeout(() => {
      timer = undefined;
      dismiss = ask((yes) => {
        clear();
        if (yes) start();
        else stop();
      });
    }, HOUR);
  }
  return { start, clear, input() { if (timer !== undefined) start(); } };
}

function askListener(answer) {
  const dialog = h('dialog.dialog.listener', { 'aria-labelledby': 'listener-title' },
    h('strong#listener-title', 'Are you still there?'),
    h('div.dialog-actions',
      h('button.small', { on: { click: () => answer(false) } }, 'No'),
      h('button.small.primary', { autofocus: true, on: { click: () => answer(true) } }, 'Yes')));
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  document.body.append(dialog);
  dialog.showModal();
  return () => { dialog.close(); dialog.remove(); };
}

export function bindListening(seq, stop) {
  const timer = listeningTimer(askListener, stop);
  seq.addEventListener('transport', () => seq.playing ? timer.start() : timer.clear());
  for (const type of ['pointerdown', 'keydown', 'wheel', 'input', 'click']) {
    window.addEventListener(type, timer.input, { capture: true, passive: true });
  }
  return timer;
}
