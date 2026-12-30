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
The music is `public/music/track.mp3`: "Spring At Last" by HoliznaCC0, [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/spring-at-last/), compressed to 128 kbps. The site works without that file, and picks it up on the next build when it is there. This repository is public, so only add a track whose licence allows sharing the file, such as CC0. `src/audio.js` loads and loops it at medium volume. It tries to start as soon as the site loads, and where the browser blocks that the opening ends on an Enter button whose click starts it (links straight to a section skip the opening, so there it starts at the first click, tap or key); a visitor who mutes it stays muted next time.
Every object is modelled in code (`src/room.js`) and every picture is drawn in code (`src/art.js`), so there are no model files.
Soft light is calculated once and stored in `src/light.txt`. After moving furniture, lights or changing room colours, run `npm run dev` and, in a second terminal, `npm run bake`.
`npm run check` walks through the built site like a visitor (start `npm run preview` first; needs Chrome).

Speed: `PACE` at the top of `src/main.js` (0.9; 1 is 2.4 seconds a move, higher is faster).

The nine interactions run live in their project pages. Their code is in `src/effects`, copied from the "Ashutosh Portfolio" Framer project (compiled there, then formatted). `play.js` shows them, `specs.js` holds the starting values and slider ranges, and their pictures are in `public/effects`. React is only downloaded when an interaction is opened.
