// Optional AI help: asks Claude to write or change a part (in the live-code
// notation) or a SynthDef (in SuperCollider). The API key stays in this
// browser's localStorage and is sent only to api.anthropic.com.

import { storage } from '../storage.js';
import { MACHINES } from '../model/machines.js';
import { trackSlug } from '../model/notation.js';

const KEY = 'grv8.anthropicKey';
const MODEL = 'claude-opus-5-5';

export const getKey = () => storage.get(KEY) ?? '';
export const setKey = (k) => (k ? storage.set(KEY, k.trim()) : storage.remove(KEY));

const NOTATION_GUIDE = `Notation, one line per track, one token per 16th-note step:
  @len 16                       part length in steps (1-64)
  kick:  x... x... x... x...    drum chars: x hit, X accent, o ghost, . rest; "?" after a hit = 50% chance
  bass:  . a1 . a1  . c2 . g1   notes like c4, f#2, eb3; "!" accent, "'" ghost, "?" 50% chance
  pad:   a3+c4+e4 _ _ _  . . . .   chords join with +; "_" holds the previous step (longer note)
A line shorter than the part repeats to fill it. Lines may be omitted to leave a track empty.
Whitespace inside a drum line is only for readability.`;

export const NO_KEY = 'No API key yet. Press KEY and paste a key from console.anthropic.com (a Claude.ai login or subscription does not include one).';

async function client() {
  const apiKey = getKey();
  if (!apiKey) throw new Error(NO_KEY);
  const { default: Anthropic } = await import('@anthropic-ai/sdk'); // loaded only when used
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });
}

/** Turns a failed request into a sentence that says what went wrong and what to do next. */
export function explain(err) {
  const status = err?.status;
  const api = err?.error?.error ?? {};
  const text = String(api.message ?? err?.message ?? err ?? '');
  if (text.startsWith('No API key yet')) return text;
  if (status === 401) return 'The API key was rejected. Press KEY and paste it again; it starts with sk-ant- and comes from console.anthropic.com.';
  if (/credit balance/i.test(text) || api.type === 'billing_error') return 'Your Anthropic API account has no credit. Add some under Billing at console.anthropic.com, then ask again.';
  if (status === 403) return `This API key is not allowed to do this (${text.slice(0, 120)}). Check the key's workspace and model access at console.anthropic.com.`;
  if (status === 404) return `The model ${MODEL} is not available to this key. Check model access at console.anthropic.com.`;
  if (status === 429) return 'Too many requests or the rate limit is reached. Wait a minute and ask again.';
  if (status === 529 || status >= 500) return 'Claude is overloaded right now. Wait a moment and ask again.';
  if (status === 400) return `The request was refused: ${text.slice(0, 160)}`;
  if (status == null && /connection|network|fetch|load failed|timed? ?out/i.test(`${err?.name} ${text}`)) {
    return navigator.onLine === false
      ? 'You are offline. The AI needs an internet connection.'
      : 'Could not reach api.anthropic.com. Check the internet connection, and whether a content blocker, VPN or company network blocks that address.';
  }
  return text || 'Something went wrong; ask again.';
}

async function ask(system, prompt, schema) {
  const api = await client();
  const body = {
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content: prompt }],
  };
  let res;
  try {
    try {
      res = await api.beta.messages.create({ ...body, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
    } catch (err) {
      // If the request itself is refused (not the key or the credit), try once more in its plainest form.
      const text = String(err?.error?.error?.message ?? '');
      if (err?.status !== 400 || /credit balance/i.test(text)) throw err;
      res = await api.messages.create(body);
    }
  } catch (err) {
    throw new Error(explain(err));
  }
  if (res.stop_reason === 'refusal') throw new Error('Claude declined this request. Try wording it differently.');
  if (res.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Try a smaller ask.');
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('The answer could not be read. Ask again.');
  }
}

/** Returns { notation, note } for the current part. */
export async function assistPart({ project, part, notation, request }) {
  const tracks = project.tracks.map((t, i) =>
    `${i + 1}. ${trackSlug(t)}: ${MACHINES[t.machine].label} (${t.pitched ? 'pitched, use notes' : 'drum, use x/X/o'})`).join('\n');
  const system = `You help write patterns for GRV-8, a browser groovebox for EDM built on SuperCollider.
The user edits a song made of parts (intro, build, drop, break, fill, outro...). You write or change one part.
${NOTATION_GUIDE}

Tracks:
${tracks}

Tempo ${project.bpm} BPM. Other parts in the song: ${project.parts.map((p) => p.name).join(', ')}.
Return the complete notation for the part (every track you want to sound), musically idiomatic for EDM,
and a one-sentence note on what you did. Keep tracks the user did not ask about unchanged unless the request implies otherwise.`;
  const prompt = `Part "${part.name}", current notation:\n\n${notation}\n\nRequest: ${request}`;
  return ask(system, prompt, {
    type: 'object',
    properties: { notation: { type: 'string' }, note: { type: 'string' } },
    required: ['notation', 'note'],
    additionalProperties: false,
  });
}

/** Returns { code, note }: SuperCollider SynthDef code. */
export async function assistSynth({ code, request }) {
  const system = `You write SuperCollider SynthDefs for GRV-8, a groovebox whose engine is scsynth (also in WebAssembly).
Rules for every SynthDef:
- It must be a plain SynthDef(...).add; expression; no server boot, no Routines, no GUI, no Buffers or samples.
- Arguments: out=16, rev=20, dly=22, amp=0.5, pan=0, revSend=0, dlySend=0, freq=220 (for pitched sounds), sus=0.2 (note length in seconds), plus your own sound controls with sensible defaults.
- Write the signal to Out.ar(out, sig), Out.ar(rev, sig * revSend) and Out.ar(dly, sig * dlySend), stereo (use Pan2 or Balance2).
- Free itself when done (an envelope with doneAction: 2).
- Use only core UGens from SuperCollider 3.13 (no sc3-plugins).
- Name it with a gbx_ prefix.
Return the full code (you may keep other SynthDefs from the user's code) and a one-sentence note.`;
  return ask(system, `Current code:\n\n${code}\n\nRequest: ${request}`, {
    type: 'object',
    properties: { code: { type: 'string' }, note: { type: 'string' } },
    required: ['code', 'note'],
    additionalProperties: false,
  });
}
