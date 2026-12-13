// screwview.js — draws the screw puzzle (BACKLOG B-236, M8a; screw.js is its
// pure part) from state: the panel in the bench's place (#screw-panel:
// under the rail, above the console, the bench's own box; game.css keyed
// on body[data-game="screw"] shows it and hides the bench and the lever)
// and the cup on the console at the lever's place (#screw-cup), where the
// plain bolts go. A subscriber after card.js; it never mutates state and
// keeps only a DOM cache (`built`), rebuilt for each new word and updated
// in place from state on every render (and on resize: the panel scales
// with its box). The motion of a bolt, a plate or a letter is screwfx.js's.
//
// The look (DECISIONS 2026-12-12, starting values): brass plates drawn in
// code (inline SVG, lit from the upper left, every other layer a deeper
// brass so overlapping plates read apart, a soft contact shadow), a dark
// hole under each bolt that shows once the bolt is out; a letter bolt is a
// round cream head on a brass-dark washer with its letter in Andika Bold,
// a plain bolt a charcoal hex head with a slot on the same washer. A bolt
// under a plate above it is drawn under that plate, dimmed, and takes no
// tap. Every bolt's tap area is at least VIEW.hit px square, centred on its
// head. No text but the letters of the word and its extras (DESIGN "Words
// on screen"); labels are aria only.

import { PANEL, isIn, covered } from './screw.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';

// The panel's drawing numbers (starting values the human tunes):
//   x0, y0, w, h  the part of the panel's box (screw.js PANEL.box, units)
//                 that plates can reach: the bolt sites and a plate's
//                 widest edge past them (PANEL.sites, PANEL.pad.max)
//   inset         px at most between the panel's top and the plates (the
//                 rest of the spare height stays under them, by the robot)
//   hit           a bolt's tap area, px square at least (DESIGN: 48)
//   font          a letter's size, as a share of its head's width
//   hole          a plate's hole under a bolt, as a share of its head
//   cupMax        bolts drawn in the cup at most (more still count)
const S = PANEL.sites;
export const VIEW = {
    x0: S.x - PANEL.pad.max,
    y0: S.y - PANEL.pad.max,
    w: (S.cols - 1) * S.dx + 2 * PANEL.pad.max,
    h: (S.rows - 1) * S.dy + 2 * PANEL.pad.max,
    inset: 4,
    hit: 48,
    font: 0.62,
    hole: 0.6,
    cupMax: 6,
};

// How the panel's view (VIEW) fits a box of `width` x `height` px: the
// largest scale (px per unit) at which it fits, centred across and as high
// as VIEW.inset allows; null for an empty box.
export function fit(width, height) {
    if (!(width > 0) || !(height > 0)) return null;
    const scale = Math.min(width / VIEW.w, height / VIEW.h);
    const w = VIEW.w * scale;
    const h = VIEW.h * scale;
    return { scale, left: (width - w) / 2, top: Math.min(VIEW.inset, height - h), w, h };
}

// Where the point (x, y) of the panel (units) is in the panel's box (px).
export function placeOf(fitted, x, y) {
    return { x: fitted.left + (x - VIEW.x0) * fitted.scale, y: fitted.top + (y - VIEW.y0) * fitted.scale };
}

// A plate's stacking order in the panel: over every plate and bolt of a
// lower layer; its own bolts over it (boltZ).
export const plateZ = (layer) => 2 * layer + 1;
export const boltZ = (layer) => 2 * layer + 2;

// A plate's tone: every other layer a deeper brass.
export const toneOf = (layer) => (layer % 2 === 0 ? 'brass' : 'deep');

// Where the k-th bolt sits in the cup (in % of the cup's box), for the
// first VIEW.cupMax of them: two staggered rows in the dish.
export const CUP_SPOTS = [[30, 46], [50, 50], [70, 46], [40, 36], [60, 36], [50, 30]];

// DOM cache: the word the panel was built for (its bolt ids, fresh per
// word), its elements by id, and the cup's bolts. Rebuilt from state for
// each new word; never read to decide anything.
const built = { key: null, board: null, plates: new Map(), bolts: new Map(), pips: new Map() };

// A word's panel as one key: its bolt ids (fresh for every word, so a new
// word is always a new key, even the same word again).
export function panelKey(panel) {
    return panel && panel.bolts ? Object.keys(panel.bolts).join(',') : null;
}

export function renderScrew(state, { onBolt } = {}) {
    const host = $('screw-panel');
    const cup = $('screw-cup');
    if (!host || !cup) return;
    const { current } = state;
    const on = state.screen === 'play' && !!current && !!current.word && !!current.panel;
    if (!on) {
        if (built.key !== null) clear(host, cup);
        return;
    }
    const { panel } = current;
    const key = panelKey(panel);
    if (built.key !== key) build(host, cup, panel, onBolt, key);
    const fitted = fit(host.clientWidth, host.clientHeight);
    if (fitted) lay(panel, fitted);
    const playing = current.status === 'playing' || current.status === 'wrong';
    panel.plates.forEach((p) => {
        const el = built.plates.get(p.id);
        if (el) el.classList.toggle('fallen', panel.fallen.includes(p.id));
    });
    Object.keys(panel.bolts).forEach((id) => {
        const el = built.bolts.get(id);
        if (!el) return;
        const inPanel = isIn(panel, id);
        const under = inPanel && covered(panel, id);
        el.classList.toggle('out', !inPanel);
        el.classList.toggle('covered', under);
        el.disabled = !inPanel || under || !playing;
    });
    renderCup(cup, panel);
}

// --- Building a word's panel ---

function clear(host, cup) {
    host.replaceChildren();
    const pips = cup.querySelector('.cup-pips');
    if (pips) pips.replaceChildren();
    built.key = null;
    built.board = null;
    built.plates.clear();
    built.bolts.clear();
    built.pips.clear();
}

function build(host, cup, panel, onBolt, key) {
    clear(host, cup);
    built.key = key;
    host.appendChild(defs());
    const board = document.createElement('div');
    board.className = 'screw-board';
    panel.plates.forEach((p) => {
        const el = plateEl(p, panel);
        built.plates.set(p.id, el);
        board.appendChild(el);
    });
    Object.values(panel.bolts).forEach((b) => {
        const plate = panel.plates.find((p) => p.id === b.plate);
        const el = boltEl(b, plate ? plate.layer : 0, onBolt);
        built.bolts.set(b.id, el);
        board.appendChild(el);
    });
    built.board = board;
    host.appendChild(board);
    if (!cup.querySelector('.cup-dish')) cup.appendChild(cupDish());
    if (!cup.querySelector('.cup-pips')) {
        const pips = document.createElement('div');
        pips.className = 'cup-pips';
        cup.appendChild(pips);
    }
}

// Every plate's and bolt's place and size from the box's fit: in px, so a
// resize (main.js renders again) re-lays them.
function lay(panel, fitted) {
    const s = fitted.scale;
    const board = built.board;
    board.style.setProperty('--head', `${(2 * PANEL.radius * s).toFixed(2)}px`);
    panel.plates.forEach((p) => {
        const el = built.plates.get(p.id);
        if (!el) return;
        const at = placeOf(fitted, p.x, p.y);
        el.style.left = `${at.x.toFixed(2)}px`;
        el.style.top = `${at.y.toFixed(2)}px`;
        el.style.width = `${(p.w * s).toFixed(2)}px`;
        el.style.height = `${(p.h * s).toFixed(2)}px`;
    });
    const hit = Math.max(VIEW.hit, 2 * PANEL.radius * s);
    Object.values(panel.bolts).forEach((b) => {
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
// panel; game.css colours their stops from the palette.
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
    linear('screw-deep', [[0, 'st-brass'], [0.5, 'st-brass-dark'], [1, 'st-brass-dark-lo']]);
    radial('screw-cream', [[0, 'st-cream-hi'], [0.6, 'st-cream'], [1, 'st-cream-lo']]);
    radial('screw-hex', [[0, 'st-charcoal-hi'], [1, 'st-charcoal']]);
    radial('screw-washer', [[0, 'st-brass'], [1, 'st-brass-dark']]);
    root.appendChild(d);
    return root;
}

// A plate: its face, rim and highlight, and a hole under each of its
// bolts (seen once the bolt is out), in the plate's own units.
function plateEl(p, panel) {
    const el = document.createElement('div');
    el.className = `screw-plate tone-${toneOf(p.layer)}`;
    el.dataset.plate = p.id;
    el.style.zIndex = String(plateZ(p.layer));
    const pic = svg('svg', { viewBox: `0 0 ${p.w} ${p.h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    const r = Math.min(2.4, p.w / 4, p.h / 4);
    pic.appendChild(svg('rect', { class: 'plate-face', x: 0.3, y: 0.3, width: p.w - 0.6, height: p.h - 0.6, rx: r, fill: `url(#screw-${toneOf(p.layer)})` }));
    pic.appendChild(svg('rect', { class: 'plate-rim', x: 0.3, y: 0.3, width: p.w - 0.6, height: p.h - 0.6, rx: r, fill: 'none' }));
    pic.appendChild(svg('path', { class: 'plate-shine', d: `M ${r + 0.6} 1 H ${p.w - r - 0.6} M 1 ${r + 0.6} V ${p.h - r - 0.6}`, fill: 'none' }));
    p.bolts.forEach((id) => {
        const b = panel.bolts[id];
        pic.appendChild(svg('circle', { class: 'plate-hole', cx: b.x - p.x, cy: b.y - p.y, r: PANEL.radius * VIEW.hole }));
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
// bolt a cream dome with its letter, a plain one a charcoal hex with a
// slot, both on a brass-dark washer.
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
    pic.appendChild(svg('circle', { class: 'bolt-face', r: 8.2, fill: 'url(#screw-cream)' }));
    pic.appendChild(svg('circle', { class: 'bolt-edge', r: 8.2, fill: 'none' }));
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

// The bolts in the cup (state: panel.cup), the first VIEW.cupMax drawn
// small in the dish, each keyed by its bolt id (screwfx.js holds a new one
// back until its bolt lands).
function renderCup(cup, panel) {
    const pips = cup.querySelector('.cup-pips');
    if (!pips) return;
    const shown = panel.cup.slice(0, VIEW.cupMax);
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
        pip.appendChild(headEl(panel.bolts[id].letter === null ? null : ''));
        built.pips.set(id, pip);
        pips.appendChild(pip);
    });
    cup.dataset.count = String(panel.cup.length);
}
