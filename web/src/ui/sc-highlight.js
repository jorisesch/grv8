// Tiny SuperCollider syntax colouring for the SC view.
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function highlightSc(src) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*")|(\\\w+|'[^']*')|(\b[A-Z]\w*)|(\b\d+(?:\.\d+)?(?:pi)?\b)|(\b(?:var|arg|nil|true|false)\b)/g;
  let out = '';
  let last = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(last, m.index));
    const cls = m[1] ? 'c-com' : m[2] ? 'c-str' : m[3] ? 'c-sym' : m[4] ? 'c-class' : m[5] ? 'c-num' : 'c-key';
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last)) + '\n';
}
