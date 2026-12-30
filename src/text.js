export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const rich = (s) => esc(s).replace(/\[(.+?)\]/g, '<mark>$1</mark>'); // [words] become highlighted
export const tag = (on) => (on ? '<span class="tag">Sample</span>' : '');
export const hit = (l) => { const a = document.createElement('a'); a.href = l.href; if (/^http/.test(l.href)) { a.target = '_blank'; a.rel = 'noopener'; } a.click(); };
