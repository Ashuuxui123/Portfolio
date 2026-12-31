# Ashutosh Ramteke, design engineer

A portfolio set in one small 3D room at night. Eight stops, one scroll each.

- `npm install`, then `npm run dev`
- Put it live: import the repository in Vercel. It detects Vite; build `npm run build`, output `dist`.

## Make it yours
All text is in `src/content.js`, and the projects are in `src/projects.js`. Add `sample: true` to anything unfinished to show a small "Sample" tag on it.
- Résumé: put the PDF in `public/` and set `site.resume` to `./resume.pdf`. Until then the button goes to "Say hi".
- Links: fill in each `href` in `links`.
- Photos: put files in `public/photos/` and set each `src`.
- Projects: edit `src/projects.js`. Pictures are in `public/work`. Each project has its own link, such as `/#work/protium`.

## How it is made
The music is `public/music/track.mp3`: "Spring At Last" by HoliznaCC0, [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/spring-at-last/), compressed to 128 kbps. The site works without that file, and picks it up on the next build when it is there. This repository is public, so only add a track whose licence allows sharing the file, such as CC0. `src/audio.js` loads and loops it at medium volume. The loader runs first, alone, and fetches the track too. When it is done the visitor picks "With music" or "Without music", and only then does the opening play. The sound button changes it later.
Every object is modelled in code (`src/room.js`) and every picture is drawn in code (`src/art.js`), so there are no model files.
Soft light is calculated once and stored in `src/light.txt`. After moving furniture, lights or changing room colours, run `npm run dev` and, in a second terminal, `npm run bake` for the night and `npm run bake 64 noon` for the day, which goes to `src/day.txt`.

The switch at the bottom changes night to day. One number, 0 for night and 1 for day, drives all of it: the sky, clouds, birds and the sleeping person in `src/day.js`, the moon and sun light in `src/lights.js`. `DAWN` in `src/main.js` is how many seconds the change takes. Add `?day` to the address to open in daytime.
`npm run check` walks through the built site like a visitor (start `npm run preview` first; needs Chrome).

Speed: `PACE` at the top of `src/main.js` (0.9; 1 is 2.4 seconds a move, higher is faster).

The nine interactions run live in their project pages. Their code is in `src/effects`, copied from the "Ashutosh Portfolio" Framer project (compiled there, then formatted). `play.js` shows them, `specs.js` holds the starting values and slider ranges, and their pictures are in `public/effects`. React is only downloaded when an interaction is opened.

The loader recovers by itself: the small script at the top of `index.html` reloads the page, twice at most, if a file is missing or nothing happens for 20 to 30 seconds, and then offers a "Try again" button. `scripts/check-loader.mjs` tests it.

The cat on the first screen is `src/cat.js`: its poses, colours and habits are all in that file, and where it sits is `spot` in `src/main.js`. By day it naps by the plants (`nook` in `src/main.js`) and gets cross when woken. It needs no light bake. `grumble.mp3` is the same meow made lower and rougher, and `hiss.mp3` is generated noise. The other sounds are real recordings, both CC0: `public/sounds/meow.mp3` is ["Meow"](https://opengameart.org/content/meow) by IgnasD and `purr.mp3` is from ["Cat Purr/Meow"](https://opengameart.org/content/cat-purr-meow) by Kerzoven. They stay silent for a visitor who chose no music.
