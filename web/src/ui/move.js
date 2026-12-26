// Asks before songs from another address are added (see model/move.js).

import { applyMove, isMoveLink, moveText, planMove, readMoveLink } from '../model/move.js';
import { storage } from '../storage.js';
import { pick } from './dialog.js';
import { NO_ROOM } from './sets.js';

/** Adds the songs of a move to this device, after a yes, and starts the app again with them. */
export async function bringOver(app, move) {
  const plan = planMove(move, storage);
  const text = moveText(plan.added);
  if (!plan.writes.size) { app.say('ALL OF THESE SONGS ARE HERE ALREADY', false, 4000); return; }
  const missing = plan.skipped ? `, ${plan.skipped} could not be read` : '';
  if (!await pick('SONGS FROM ANOTHER ADDRESS. ADD THEM HERE?', [
    { label: 'ADD', detail: `${(text || 'the open song and settings').toLowerCase()}${missing}`, value: true },
  ])) return;
  if (!applyMove(plan, storage)) { app.say(NO_ROOM, true, 6000); return; }
  location.replace(location.pathname);
}

/** Opened through the link that the page at the old address makes: grv8.music/#move=... */
export async function bringFromLink(app) {
  const { hash } = location;
  if (!isMoveLink(hash)) return;
  history.replaceState(null, '', location.pathname); // a reload or a bookmark must not ask again
  try { await bringOver(app, await readMoveLink(hash)); } catch (e) {
    console.warn('could not read the songs in the link', e);
    app.say('THE SONGS DID NOT COME THROUGH. GO BACK AND SAVE THEM TO A FILE', true, 8000);
  }
}
