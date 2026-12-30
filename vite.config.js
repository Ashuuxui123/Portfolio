import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
// Relative paths, so the build works on Vercel and in any sub-folder.
// The site plays music only when the track is in public/music; without it, only the small clicks sound.
export default defineConfig({ base: './', define: { __HAS_TRACK__: existsSync(new URL('./public/music/track.mp3', import.meta.url)) }, build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
