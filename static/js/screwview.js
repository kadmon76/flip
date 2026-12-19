// screwview.js — draws the screw puzzle (BACKLOG B-248, which replaces
// B-236's panel per word; screw.js is its pure part) from state: the
// round's board (state.round.board) in the bench's place (#screw-panel:
// under the rail, above the console, the bench's own box; game.css keyed
// on body[data-game="screw"] shows it and hides the bench and the lever)
// and the cup on the console at the lever's place (#screw-cup), where the
// plain bolts go. The tray is the round's bulbs on the TV's plate
// (card.js). A subscriber after card.js; it never mutates state and keeps
// only a DOM cache (`built`), rebuilt for each new board and updated in
// place from state on every render (and on resize: the board scales with
// its box). The motion of a bolt, a plate or a letter is screwfx.js's.
//
// The look (DECISIONS 2026-12-18, starting values): the plates are
// see-through tinted acrylic drawn in code (inline SVG: a translucent
// teal or amber sheet by its height in the pile, `tier`, so plates that
// overlap read apart, a brighter rim, a cream shine along its top and left
// edges, a soft shadow), a dark ring where a bolt held it once the bolt is
// out; a letter bolt is a round light cream head with its letter big in
// dark ink (Andika Bold), a plain bolt a charcoal hex head with a slot,
// both on a brass-dark washer. A bolt under a plate above its own is drawn
// under that plate, seen through it, dimmed, and takes no tap; no plate's
// edge crosses a bolt's head (screw.js BOARD.inset). Every bolt's tap area
// is at least VIEW.hit px square, centred on its head. No text but the
// letters of the round's words (DESIGN "Words on screen"); labels are aria
// only.

import { BOARD, VIEW as UNITS, heightOf, isIn, covered, boardKey, spelled } from './screw.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';

// The board's drawing numbers (starting values the human tunes):
//   hit     a bolt's tap area, px square at least (DESIGN: 48)
//   font    a letter's size, as a share of its head's width
//   hole    the ring a bolt leaves in its plate, as a share of its head
//   cupMax  bolts drawn in the cup at most (more still count)
export const VIEW = {
    hit: 48,
    font: 0.66,
    hole: 0.55,
    cupMax: 6,
};

// How the board's box (screw.js VIEW: its width in units, and the height
// of its `rows` rows) fits a box of `width` x `height` px: the largest
// scale (px per unit) at which it fits, centred across, its bottom on the
// box's bottom (by the console and the robot, so a word whose rail takes
// two rows, and leaves the bench shorter, moves nothing); null for an
// empty box.
export function fit(width, height, rows) {
    if (!(width > 0) || !(height > 0)) return null;
    const h = heightOf(rows);
    const scale = Math.min(width / UNITS.w, height / h);
    return { scale, left: (width - UNITS.w * scale) / 2, top: height - h * scale, w: UNITS.w * scale, h: h * scale };
}

// The least height (px) of the board's box for a frame of `rows` rows:
// the height at which its rows' sites stand VIEW.hit px apart (screw.js
// BOARD.sites.dy units each), so a bolt's tap area never overlaps the next
// row's on a short phone (renderScrew sets it on #screw-panel; a window too
// short for it pans, as classic's bench does for a long word). The width
// never limits it on a phone: 97 units at that scale is 321px, under the
// bench's 332px at 360 wide. DECISIONS 2026-12-19: 240px for 5 rows, 192px
// for 4.
export function minHeightOf(rows) {
    return Math.ceil((heightOf(rows) * VIEW.hit) / BOARD.sites.dy);
}

// Where the point (x, y) of the board (units) is in the board's box (px).
export function placeOf(fitted, x, y) {
    return { x: fitted.left + (x - UNITS.x0) * fitted.scale, y: fitted.top + y * fitted.scale };
}

// A plate's stacking order on the board: over every plate and bolt of a
// lower layer; its own bolts over it (boltZ).
export const plateZ = (layer) => 2 * layer + 1;
export const boltZ = (layer) => 2 * layer + 2;

// A plate's tint by its height in the pile: teal and amber by turns, so a
// plate and the one it lies on differ.
export const toneOf = (tier) => (tier % 2 === 0 ? 'teal' : 'amber');

// Where the k-th bolt sits in the cup (in % of the cup's box), for the
// first VIEW.cupMax of them: two staggered rows in the dish.
export const CUP_SPOTS = [[30, 46], [50, 50], [70, 46], [40, 36], [60, 36], [50, 30]];

// DOM cache: the board it was built for (its key: its bolt ids, fresh per
// board), its elements by id, and the cup's bolts. Rebuilt from state for
// each new board; never read to decide anything.
const built = { key: null, board: null, plates: new Map(), bolts: new Map(), pips: new Map() };

// The board's key (screw.js boardKey; screwfx.js keys its motion on it).
export const panelKey = boardKey;

export function renderScrew(state, { onBolt } = {}) {
    const host = $('screw-panel');
    const cup = $('screw-cup');
    if (!host || !cup) return;
    const { current, round } = state;
    const board = round ? round.board : null;
    const on = state.screen === 'play' && !!current && !!current.word && !!current.screw && !!board;
    if (!on) {
        if (built.key !== null) clear(host, cup);
        return;
    }
    const key = boardKey(board);
    if (built.key !== key) build(host, cup, board, onBolt, key);
    host.style.minHeight = `${minHeightOf(board.rows)}px`;
    const fitted = fit(host.clientWidth, host.clientHeight, board.rows);
    if (fitted) lay(board, fitted);
    const playing = current.status === 'playing' && !spelled(current);
    board.plates.forEach((p) => {
        const el = built.plates.get(p.id);
        if (el) el.classList.toggle('fallen', board.fallen.includes(p.id));
    });
    Object.keys(board.bolts).forEach((id) => {
        const el = built.bolts.get(id);
        if (!el) return;
        const there = isIn(board, id);
        const under = there && covered(board, id);
        el.classList.toggle('out', !there);
        el.classList.toggle('covered', under);
        el.disabled = !there || under || !playing;
    });
    renderCup(cup, board);
}

// --- Building a board ---

function clear(host, cup) {
    host.replaceChildren();
    host.style.minHeight = '';
    const pips = cup.querySelector('.cup-pips');
    if (pips) pips.replaceChildren();
    built.key = null;
    built.board = null;
    built.plates.clear();
    built.bolts.clear();
    built.pips.clear();
}

function build(host, cup, board, onBolt, key) {
    clear(host, cup);
    built.key = key;
    host.appendChild(defs());
    const el = document.createElement('div');
    el.className = 'screw-board';
    board.plates.forEach((p) => {
        const plate = plateEl(p, board);
        built.plates.set(p.id, plate);
        el.appendChild(plate);
    });
    Object.values(board.bolts).forEach((b) => {
        const plate = board.plates.find((p) => p.id === b.plate);
        const bolt = boltEl(b, plate ? plate.layer : 0, onBolt);
        built.bolts.set(b.id, bolt);
        el.appendChild(bolt);
    });
    built.board = el;
    host.appendChild(el);
    if (!cup.querySelector('.cup-dish')) cup.appendChild(cupDish());
    if (!cup.querySelector('.cup-pips')) {
        const pips = document.createElement('div');
        pips.className = 'cup-pips';
        cup.appendChild(pips);
    }
}

// Every plate's and bolt's place and size from the box's fit: in px, so a
// resize (main.js renders again) re-lays them.
function lay(board, fitted) {
    const s = fitted.scale;
    built.board.style.setProperty('--head', `${(2 * BOARD.radius * s).toFixed(2)}px`);
    board.plates.forEach((p) => {
        const el = built.plates.get(p.id);
        if (!el) return;
        const at = placeOf(fitted, p.x, p.y);
        el.style.left = `${at.x.toFixed(2)}px`;
        el.style.top = `${at.y.toFixed(2)}px`;
        el.style.width = `${(p.w * s).toFixed(2)}px`;
        el.style.height = `${(p.h * s).toFixed(2)}px`;
    });
    const hit = Math.max(VIEW.hit, 2 * BOARD.radius * s);
    Object.values(board.bolts).forEach((b) => {
        const el = built.bolts.get(b.id);
        if (!el) return;
        const at = placeOf(fitted, b.x, b.y);
        el.style.left = `${(at.x - hit / 2).toFixed(2)}px`;
        el.style.top = `${(at.y - hit / 2).toFixed(2)}px`;
        el.style.width = `${hit.toFixed(2)}px`;
        el.style.height = `${hit.toFixed(2)}px`;
    });
}

function svg(tag, attrs = {}) {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
}

// The shared gradients (lit from the upper left), one hidden SVG per
// board; game.css colours their stops from the palette.
function defs() {
    const root = svg('svg', { class: 'screw-defs', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
    const d = svg('defs');
    const linear = (id, stops) => {
        const g = svg('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 });
        stops.forEach(([offset, cls]) => g.appendChild(svg('stop', { offset, class: cls })));
        d.appendChild(g);
    };
    const radial = (id, stops) => {
        const g = svg('radialGradient', { id, cx: 0.38, cy: 0.34, r: 0.72 });
        stops.forEach(([offset, cls]) => g.appendChild(svg('stop', { offset, class: cls })));
        d.appendChild(g);
    };
    linear('screw-brass', [[0, 'st-brass-hi'], [0.45, 'st-brass'], [1, 'st-brass-dark']]);
    radial('screw-cream', [[0, 'st-cream-hi'], [0.6, 'st-cream-hi'], [1, 'st-cream']]);
    radial('screw-hex', [[0, 'st-charcoal-hi'], [1, 'st-charcoal']]);
    radial('screw-washer', [[0, 'st-brass'], [1, 'st-brass-dark']]);
    root.appendChild(d);
    return root;
}

// A plate: its see-through face, rim and shine, and a ring under each of
// its bolts (seen once the bolt is out), in the plate's own units.
function plateEl(p, board) {
    const el = document.createElement('div');
    el.className = `screw-plate tone-${toneOf(p.tier || 0)}`;
    el.dataset.plate = p.id;
    el.style.zIndex = String(plateZ(p.layer));
    const pic = svg('svg', { viewBox: `0 0 ${p.w} ${p.h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    const r = Math.min(2.2, p.w / 4, p.h / 4);
    pic.appendChild(svg('rect', { class: 'plate-face', x: 0.3, y: 0.3, width: p.w - 0.6, height: p.h - 0.6, rx: r }));
    pic.appendChild(svg('rect', { class: 'plate-rim', x: 0.3, y: 0.3, width: p.w - 0.6, height: p.h - 0.6, rx: r, fill: 'none' }));
    pic.appendChild(svg('path', { class: 'plate-shine', d: `M ${r + 0.8} 1.1 H ${p.w - r - 0.8} M 1.1 ${r + 0.8} V ${p.h - r - 0.8}`, fill: 'none' }));
    p.bolts.forEach((id) => {
        const b = board.bolts[id];
        pic.appendChild(svg('circle', { class: 'plate-hole', cx: b.x - p.x, cy: b.y - p.y, r: BOARD.radius * VIEW.hole }));
    });
    el.appendChild(pic);
    return el;
}

// A bolt: a button (its tap area) with its head drawn in the middle.
function boltEl(b, layer, onBolt) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = b.letter === null ? 'screw-bolt plain' : 'screw-bolt letter';
    el.dataset.bolt = b.id;
    el.style.zIndex = String(boltZ(layer));
    el.setAttribute('aria-label', b.letter === null ? 'bolt' : b.letter);
    el.addEventListener('click', () => {
        if (onBolt) onBolt(b.id);
    });
    el.appendChild(headEl(b.letter));
    return el;
}

// A bolt's head (also the cup's bolts and screwfx.js's copies): a letter
// bolt a light cream dome with its letter, a plain one a charcoal hex with
// a slot, both on a brass-dark washer.
export function headEl(letter) {
    const head = document.createElement('span');
    head.className = 'bolt-head';
    const pic = svg('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true', focusable: 'false' });
    pic.appendChild(svg('circle', { class: 'bolt-washer', r: 9.6, fill: 'url(#screw-washer)' }));
    if (letter === null) {
        const hex = Array.from({ length: 6 }, (_, k) => {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            return `${(7.6 * Math.cos(a)).toFixed(2)},${(7.6 * Math.sin(a)).toFixed(2)}`;
        }).join(' ');
        pic.appendChild(svg('polygon', { class: 'bolt-hex', points: hex, fill: 'url(#screw-hex)' }));
        pic.appendChild(svg('path', { class: 'bolt-slot', d: 'M -4.2 -1.4 L 4.2 1.4', fill: 'none' }));
        head.appendChild(pic);
        return head;
    }
    pic.appendChild(svg('circle', { class: 'bolt-face', r: 8.6, fill: 'url(#screw-cream)' }));
    pic.appendChild(svg('circle', { class: 'bolt-edge', r: 8.6, fill: 'none' }));
    head.appendChild(pic);
    const ch = document.createElement('span');
    ch.className = 'bolt-letter';
    ch.textContent = letter;
    head.appendChild(ch);
    return head;
}

// --- The cup ---

// The cup's dish, drawn in code (a shallow brass dish lit from the upper
// left), once.
function cupDish() {
    const pic = svg('svg', { class: 'cup-dish', viewBox: '0 0 60 40', 'aria-hidden': 'true', focusable: 'false' });
    pic.appendChild(svg('ellipse', { class: 'cup-shadow', cx: 31, cy: 33, rx: 25, ry: 5 }));
    pic.appendChild(svg('path', { class: 'cup-body', d: 'M 4 16 Q 6 34 30 34 Q 54 34 56 16 Z', fill: 'url(#screw-brass)' }));
    pic.appendChild(svg('ellipse', { class: 'cup-inside', cx: 30, cy: 16, rx: 26, ry: 8 }));
    pic.appendChild(svg('ellipse', { class: 'cup-rim', cx: 30, cy: 16, rx: 26, ry: 8, fill: 'none' }));
    return pic;
}

// The bolts in the cup (state: board.cup), the first VIEW.cupMax drawn
// small in the dish, each keyed by its bolt id (screwfx.js holds a new one
// back until its bolt lands).
function renderCup(cup, board) {
    const pips = cup.querySelector('.cup-pips');
    if (!pips) return;
    const shown = board.cup.slice(0, VIEW.cupMax);
    for (const [id, el] of built.pips) {
        if (!shown.includes(id)) {
            el.remove();
            built.pips.delete(id);
        }
    }
    shown.forEach((id, k) => {
        if (built.pips.has(id)) return;
        const pip = document.createElement('span');
        pip.className = 'cup-pip';
        pip.dataset.bolt = id;
        const [x, y] = CUP_SPOTS[k];
        pip.style.left = `${x}%`;
        pip.style.top = `${y}%`;
        pip.appendChild(headEl(null));
        built.pips.set(id, pip);
        pips.appendChild(pip);
    });
}
