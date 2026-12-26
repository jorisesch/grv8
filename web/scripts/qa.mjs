// The QA build (deploy.yml sets GRV8_QA for the branch `qa`) calls itself GRV8 QA in the tab and on the
// Home Screen, so that it is never taken for the live one. Any other build is left alone.
import { readFileSync, writeFileSync } from 'node:fs';

if (process.env.GRV8_QA) {
  const change = (name, pairs) => {
    const path = new URL(`../dist/${name}`, import.meta.url);
    let text = readFileSync(path, 'utf8');
    for (const [from, to] of pairs) {
      if (!text.includes(from)) throw new Error(`Missing ${from} in ${name}`);
      text = text.replace(from, to);
    }
    writeFileSync(path, text);
  };
  change('index.html', [['<title>GRV8', '<title>QA · GRV8'], ['apple-mobile-web-app-title" content="GRV8"', 'apple-mobile-web-app-title" content="GRV8 QA"']]);
  change('manifest.webmanifest', [['"name": "GRV8"', '"name": "GRV8 QA"'], ['"short_name": "GRV8"', '"short_name": "GRV8 QA"']]);
}
