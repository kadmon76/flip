// gameicons.js — each game's icon (BACKLOG B-237): the stage map's shelf
// of game icons (stagemap.js) and the icon a new game's crate brings
// (crate.js). Drawn in code (inline SVG, DESIGN "Exceptions": no image
// file), one per game id of games.js GAMES; the parts are classes game.css
// colours from the palette (`.game-icon .gi-*`). No text and no letter
// (DESIGN "Words on screen"): a block or a bolt head is blank, lit on its
// top left edge. Classic: a cream letter block over a dark slot in a brass
// rail, an amber arrow between them. The screw puzzle: a brass plate held
// by a charcoal hex bolt and a cream letter bolt. The runner (BACKLOG
// B-239): a small gate, a brass frame on two posts striped amber and
// charcoal (hazard stripes), its cream sign three ink dashes (a word, no
// letter). The sorting bins (BACKLOG B-257): a small wooden bin with brass
// corners, its dark inside showing, and a blank cream card with a brass rim
// dropping into it, three ink dashes on it (a word, no letter). The
// runner's letters mode (BACKLOG B-261): the runner's gate, narrower, with a
// blank cream letter block hanging from its bar on two brass rods in place
// of the sign, and two cream speed dashes trailing behind it (on its right:
// the gates roll left). Merge sorting (BACKLOG B-265): two blank cream
// cards with brass rims, three ink dashes on each (a word, no letter),
// tilted toward each other over a small open wooden crate with brass
// corners, its dark inside showing. A later game adds its own.
//
// No state, no module globals: each call makes a new element.

// The icons, each a 32x32 drawing.
export const ICONS = {
    classic: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<rect class="gi-rail" x="3" y="24" width="26" height="7" rx="2"/>'
        + '<rect class="gi-slot" x="9" y="25.6" width="14" height="3.8" rx="1.4"/>'
        + '<path class="gi-arrow" d="M13 19.2l3 2.6 3-2.6"/>'
        + '<g transform="rotate(-8 16 10)">'
        + '<rect class="gi-block" x="8.5" y="1.5" width="15" height="15" rx="3.2"/>'
        + '<path class="gi-bevel" d="M10.6 13V5.6a2 2 0 0 1 2-2h7.6"/>'
        + '</g></svg>',
    screw: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<g transform="rotate(-7 16 16)">'
        + '<rect class="gi-plate" x="3" y="6" width="26" height="20" rx="3"/>'
        + '<path class="gi-shine" d="M5.4 8.4h21"/>'
        + '<circle class="gi-hole" cx="10" cy="16" r="5"/>'
        + '<path class="gi-hex" d="M10 11.6l3.8 2.2v4.4L10 20.4l-3.8-2.2v-4.4z"/>'
        + '<path class="gi-cut" d="M8 16h4"/>'
        + '<circle class="gi-hole" cx="22" cy="16" r="5"/>'
        + '<circle class="gi-head" cx="22" cy="16" r="4.4"/>'
        + '<path class="gi-bevel" d="M19.4 15.2a2.8 2.8 0 0 1 2-2.2"/>'
        + '</g></svg>',
    runner: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<rect class="gi-post" x="3.5" y="6" width="5" height="24" rx="1.2"/>'
        + '<rect class="gi-post" x="23.5" y="6" width="5" height="24" rx="1.2"/>'
        + '<path class="gi-stripe" d="M3.5 10.5l5 -3v2.6l-5 3zM3.5 16.5l5 -3v2.6l-5 3zM3.5 22.5l5 -3v2.6l-5 3zM23.5 10.5l5 -3v2.6l-5 3zM23.5 16.5l5 -3v2.6l-5 3zM23.5 22.5l5 -3v2.6l-5 3z"/>'
        + '<rect class="gi-frame" x="2" y="3" width="28" height="5" rx="1.6"/>'
        + '<rect class="gi-sign" x="6" y="10" width="20" height="11" rx="2.4"/>'
        + '<path class="gi-dash" d="M10 15.5h2.6M14.7 15.5h2.6M19.4 15.5h2.6"/>'
        + '</svg>',
    sort: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<rect class="gi-inside" x="4.5" y="14" width="23" height="6" rx="1.4"/>'
        + '<g transform="rotate(-9 16 10)">'
        + '<rect class="gi-sign" x="7" y="3" width="18" height="12" rx="2.4"/>'
        + '<path class="gi-dash" d="M10.6 9h2.4M14.8 9h2.4M19 9h2.4"/>'
        + '</g>'
        + '<rect class="gi-wood" x="3" y="17" width="26" height="13" rx="2"/>'
        + '<path class="gi-seam" d="M4 23.5h24"/>'
        + '<path class="gi-corner" d="M3 22v-3a2 2 0 0 1 2-2h4v2.4H5.4V22zM29 22v-3a2 2 0 0 0-2-2h-4v2.4h3.6V22zM3 25v3a2 2 0 0 0 2 2h4v-2.4H5.4V25zM29 25v3a2 2 0 0 1-2 2h-4v-2.4h3.6V25z"/>'
        + '</svg>',
    letters: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<path class="gi-speed" d="M24.6 15.2h5.4M25.8 20.6h4.2"/>'
        + '<rect class="gi-post" x="2.5" y="6" width="4.4" height="24" rx="1.1"/>'
        + '<rect class="gi-post" x="17.1" y="6" width="4.4" height="24" rx="1.1"/>'
        + '<path class="gi-stripe" d="M2.5 10.4l4.4 -2.6v2.4l-4.4 2.6zM2.5 16.4l4.4 -2.6v2.4l-4.4 2.6zM2.5 22.4l4.4 -2.6v2.4l-4.4 2.6zM17.1 10.4l4.4 -2.6v2.4l-4.4 2.6zM17.1 16.4l4.4 -2.6v2.4l-4.4 2.6zM17.1 22.4l4.4 -2.6v2.4l-4.4 2.6z"/>'
        + '<rect class="gi-frame" x="1" y="3" width="22" height="5" rx="1.6"/>'
        + '<path class="gi-hang" d="M9.6 8v4M14.4 8v4"/>'
        + '<rect class="gi-block" x="7" y="11.5" width="10" height="10" rx="2.2"/>'
        + '<path class="gi-bevel" d="M8.6 19.6v-5.6a1.4 1.4 0 0 1 1.4-1.4h5.2"/>'
        + '</svg>',
    merge: '<svg viewBox="0 0 32 32" aria-hidden="true">'
        + '<rect class="gi-inside" x="5" y="18" width="22" height="5" rx="1.4"/>'
        + '<g transform="rotate(-14 9.5 13)">'
        + '<rect class="gi-sign" x="2.5" y="7" width="14" height="10" rx="2.2"/>'
        + '<path class="gi-dash" d="M5.2 12h2M8.5 12h2M11.8 12h2"/>'
        + '</g>'
        + '<g transform="rotate(14 22.5 13)">'
        + '<rect class="gi-sign" x="15.5" y="7" width="14" height="10" rx="2.2"/>'
        + '<path class="gi-dash" d="M18.2 12h2M21.5 12h2M24.8 12h2"/>'
        + '</g>'
        + '<rect class="gi-wood" x="3.5" y="20.5" width="25" height="10" rx="2"/>'
        + '<path class="gi-seam" d="M4.5 25.5h23"/>'
        + '<path class="gi-corner" d="M3.5 24.6v-2.1a2 2 0 0 1 2-2h3.4v2.2H5.7v1.9zM28.5 24.6v-2.1a2 2 0 0 0-2-2h-3.4v2.2h3.2v1.9zM3.5 26.4v2.1a2 2 0 0 0 2 2h3.4v-2.2H5.7v-1.9zM28.5 26.4v2.1a2 2 0 0 1-2 2h-3.4v-2.2h3.2v-1.9z"/>'
        + '</svg>',
};

// The icon of game `id` (a span holding its drawing; classic's for an id
// with none), `data-game` its id.
export function gameIcon(id) {
    const el = document.createElement('span');
    const own = Object.prototype.hasOwnProperty.call(ICONS, id);
    el.className = 'game-icon';
    el.dataset.game = own ? id : 'classic';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = ICONS[own ? id : 'classic'];
    return el;
}
