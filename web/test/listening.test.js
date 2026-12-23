import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listeningTimer } from '../src/ui/listening.js';

test('only playing time counts, input resets the hour and a single question waits for Yes or No', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const hour = 3600000;
  const tick = (ms) => t.mock.timers.tick(ms);
  let answer, asked = 0, stopped = 0;
  const timer = listeningTimer((callback) => {
    asked++;
    answer = callback;
    return () => { answer = null; };
  }, () => stopped++);
  timer.input();
  tick(hour);
  assert.equal(asked, 0);
  timer.start();
  tick(hour - 1);
  timer.input();
  tick(hour - 1);
  assert.equal(asked, 0);
  tick(1);
  timer.input();
  tick(hour);
  assert.equal(asked, 1);
  answer(true);
  assert.equal(stopped, 0);
  tick(hour);
  assert.equal(asked, 2);
  answer(false);
  assert.equal(stopped, 1);
  tick(hour);
  assert.equal(asked, 2);
  timer.start();
  tick(hour);
  timer.clear();
  assert.equal(answer, null);
});
