// Page counts with GoatCounter (https://www.goatcounter.com): no cookies, no personal data.
// Only the public site counts. Local dev, the native iPhone/iPad/Mac apps (capacitor://localhost)
// and offline use load nothing, and a failed load is ignored, so GRV-8 keeps working on planes.
(() => {
  const SITE = 'mathgalileo'; // the GoatCounter site code: https://mathgalileo.goatcounter.com
  if (!/(^|\.)esch\.nyc$/.test(location.hostname) || !navigator.onLine) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${SITE}.goatcounter.com/count`;
  s.onerror = () => s.remove();
  document.head.appendChild(s);
})();
