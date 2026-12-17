import { Store } from './store.js';
import { App } from './ui/app.js';

const store = new Store();
const app = new App(document.getElementById('app'), store);
window.grv8 = { store, app }; // handy from the devtools console

// Offline cache for home-screen installs. Not in dev, and not inside a frame.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
