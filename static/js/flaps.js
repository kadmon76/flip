// flaps.js — writes a number like "4 / 5" into `el` as split-flap
// characters (DESIGN "Type": Courier Prime Bold, cream on charcoal flaps;
// styles are game.css's .flap). One flap per character, spaces dropped,
// the slash on a narrower flap; the full text goes on aria-label. Used by
// the round-end score (main.js), the sticker book counts (gallery.js),
// the stage map's station digits (stagemap.js), the gear counters'
// digits (cogs.js, BACKLOG B-218) and the lab screen's price plates
// (labview.js, BACKLOG B-253).
// No state; the element is rebuilt on every call.

export function renderFlaps(el, text) {
    el.setAttribute('aria-label', text);
    el.innerHTML = '';
    for (const ch of text.replace(/\s+/g, '')) {
        const flap = document.createElement('span');
        flap.className = ch === '/' ? 'flap flap-slash' : 'flap';
        flap.textContent = ch;
        el.appendChild(flap);
    }
}
