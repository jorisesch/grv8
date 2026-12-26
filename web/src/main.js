import { Store } from './store.js';
import { App } from './ui/app.js';
import { songFromSearch } from './model/songs.js';
import { unlockAudio } from './engine/unlock.js';
import { bringFromLink } from './ui/move.js';
import { storage } from './storage.js';

const song = songFromSearch(location.search);
const store = new Store(song);
const app = new App(document.getElementById('app'), store);
storage.remove('grv8.anthropicKey'); // left by the AI help GRV8 once had
window.grv8 = { store, app }; // handy from the devtools console

if (song) {
  const updateTitle = () => { document.title = store.project.name + ' · GRV8'; };
  updateTitle();
  store.addEventListener('change', updateTitle);

  // Browsers that allow autoplay can start now. Otherwise the usual power
  // gesture unlocks audio and starts the song in a single tap.
  const audio = unlockAudio();
  if (audio.state === 'running') app.powerOn();
  else audio.addEventListener('statechange', () => {
    if (audio.state === 'running') app.powerOn();
  }, { once: true });
}

bringFromLink(app); // songs saved at the address GRV8 had before

// Offline cache for home-screen installs. Not in dev, and not inside a frame.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
