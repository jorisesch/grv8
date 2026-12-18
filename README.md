# GRV-8

A groovebox for EDM, built on SuperCollider. Songs are made of parts (intro, build, drop,
fill, outro…) that you edit on a step grid or as live code and chain into a song. It runs in
the browser, as an iPad and Mac app, and with a Novation Launchkey MK4.

**Play it now: [www.esch.nyc/grv8](https://www.esch.nyc/grv8/)** (works offline after the first visit). The manual: [www.esch.nyc/grv8/manual](https://www.esch.nyc/grv8/manual/).

## Run it

```sh
cd web
npm install
npm run dev          # http://localhost:5173
```

Sound comes from scsynth compiled to WebAssembly, right in the page. For native SuperCollider
instead, run `docker compose up --build` and press **LOCAL** in the top bar
(setup in [docker/README.md](docker/README.md)).

## More

* [The manual](https://www.esch.nyc/grv8/manual/) (source: `web/public/manual/`), and [docs/manual.md](docs/manual.md) with developer notes
* [ipad/README.md](ipad/README.md): the iPad and Mac app
* [docs/launchkey/](docs/launchkey/GRV-8-Launchkey-manual.pdf): the Launchkey manual
* Songs live in `web/src/model/songs*.js`, sounds in `synthdefs/groovebox.scd`

## Sounds and songs

Every sound in GRV-8 is synthesized: the drum and synth machines in `synthdefs/groovebox.scd`
and the 15 sampler sounds in `synthdefs/samples.scd`. No samples are taken from records. The
built-in songs are original compositions; where a song or album is written in the style of
an act, that act is named by an alias and nothing is copied from its records.

## Licence

Copyright (C) 2026 Joris Esch.

GRV-8 is free software under the [GNU Affero General Public License v3.0](LICENSE), or (at your
option) any later version. It is built on SuperCollider (GPL-3.0) and SuperSonic, scsynth
compiled to WebAssembly (AGPL-3.0).
