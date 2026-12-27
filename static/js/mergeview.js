// mergeview.js — merge sorting on the play screen (BACKLOG B-265, M8e;
// PROGRESSION.md "Games"; merge.js is its pure part): the round's board in
// the bench's place (#merge-board: the bench's own box, under the rail and
// above the console; game.css keyed on body[data-game="merge"] shows it and
// hides the bench's blocks and the lever), its five places holding the
// piles, each a card or a crate of cards, which the kid drags onto one
// another.
//
// A subscriber after card.js (renderMerge); it never mutates state and
// keeps only a DOM cache (`built`: the board's places and a pile element
// per pile, with its Draggable). The places (MERGEVIEW, boardLayout): two
// columns splitting the bench's width, 8px in from its sides; two rows over
// the robot's head sharing the height above the left column's bottom,
// MERGEVIEW.clear over the bench's bottom; the fifth place the right
// column's bottom, beside his head. His corner, the left column's bottom,
// holds none, so at rest nothing covers him. A pile stands on its place's
// bottom line, centred. A pile let go with its centre over another pile's
// place (placeAt) calls `taps.onJoin(from, to)` (main.js, through its
// `tap`), else it slides back to its place; a press with no move is a tap,
// `taps.onCard(place)` (its front card's word). While a pile is held over
// another pile's place, that pile lifts 3px with a cream edge glow (a drop
// cue that judges nothing). The robot's eyes follow the pile while it is
// dragged (character.js followBlock), as they follow a block.
//
// The look (DECISIONS 2026-12-26, starting values): drawn in code (inline
// SVG and CSS, lit from the upper left, in the palette), a new scene object
// until a design pass. A card is the sorting card (sortview.js: a cream
// enamel sign, a brass rim, two rivets, its word in Andika Bold, `--ink`),
// as wide as its place less 8px, its word at sortview.js cardFit's size for
// that width. A crate is the sorting bin's wood and brass (its back, the
// cards standing in it, its front 24px tall), as wide as the card: its
// cards stand in it, 4px in from its sides, the newest in front and each
// one before it raised MERGEVIEW.raise behind it, their words in their top
// band so every word shows. Its lamp at its top right: dark; teal after a
// right join into it (and on a full bin); red after a wrong one, until the
// next join (a loose card's border red instead); amber, pulsing on the
// dome's 1.2 s, on his hint's partner; amber, still, after the reveal. The
// full bin: the crate's front taller, its cream label plate holding its
// theme's picture (the theme card's, 34px, rounded), its cards deeper in
// it, only their tops showing. The hint: the hinted card and its partner
// pile glow amber, pulsing together. No text but the words on the cards
// (DESIGN "Words on screen"); labels are aria only. Its own motion is
// plain (the pick-up, the slide back, the drop cue); the feel's one-shots
// are mergefx.js's (BACKLOG B-266: the deal, the joins, the full bin, the
// reveal's flight), which draws its copies of the piles with drawPile.

import { followBlock } from './character.js';
import { motionFor } from './motion.js';
import { cardFit } from './sortview.js';
import { partnerOf } from './merge.js';

const $ = (id) => document.getElementById(id);

// The numbers (starting values the human tunes, DECISIONS 2026-12-26):
//   inset    the places from the bench's sides (px)
//   gap      between the two columns (px)
//   clear    the left column's bottom over the bench's bottom (px; the
//            sorting bins' SORTVIEW.clear: his cap at rest is 78px over
//            the console's top, the bench ends 4px over it)
//   less     a card is its place's width less this (px)
//   card     a card's height (px; the sorting card's)
//   pad      the word's room inside a card's sides, its rivets (px)
//   front    a crate's front (px)
//   back     its back wall over the front, its dark inside showing (px)
//   floor    its cards stand this far over its bottom (px)
//   inner    and this far in from its sides (px)
//   raise    each card behind the front one stands this much higher:
//            full size, small (a bench too short for two rows of crates
//            at full size, as at 360x640) (px)
//   packed   the font of a card standing in a crate at most, its word in
//            its top band: full size, small (px)
//   bin      the full bin: its front (px), the label's picture (px), how
//            much of its front card shows over the front (px) and each card
//            behind raised (full size, small; px)
//   lamp     the crate's lamp (px)
//   backMs   a pile let go away from another pile slides back (ms)
//   lift     the drop cue: the pile under the dragged one lifts (px)
export const MERGEVIEW = {
    inset: 8,
    gap: 4,
    clear: 82,
    less: 8,
    card: 46,
    pad: 12,
    front: 24,
    back: 6,
    floor: 4,
    inner: 4,
    raise: [24, 18],
    packed: [22, 18],
    bin: { front: 42, pic: 34, peek: 12, raise: [10, 6] },
    lamp: 9,
    backMs: 200,
    lift: 3,
};

// The height of a crate of `n` cards (pure), at the `raise` behind each:
// its front card on its floor, the ones before it higher.
export function crateHeight(n, raise) {
    const m = MERGEVIEW;
    return m.floor + m.card + Math.max(0, n - 1) * raise;
}

// The height of a full bin of `n` cards (pure): its front, its front card's
// top over it, the ones before it higher.
export function binHeight(n, raise) {
    const b = MERGEVIEW.bin;
    return b.front + b.peek + Math.max(0, n - 1) * raise;
}

// The board in the bench's box, `width` x `height` px (pure): { full,
// raise, binRaise, packed, card, places }. Two columns split the width
// (MERGEVIEW.inset in from the sides, MERGEVIEW.gap between them); rows 1
// and 2 share the height above the left column's bottom (MERGEVIEW.clear
// over the box's bottom), and the fifth place is the right column's
// bottom, down to the box's bottom. `places`: [{ left, top, width, height
// }], 0 and 1 the top row (left, right), 2 and 3 the second, 4 the bottom
// right. `full`: the rows hold a crate of two at MERGEVIEW.raise's full
// size, else its small one (`raise`, `binRaise`, `packed` the size's).
// `card` is a card's width (a place's less MERGEVIEW.less).
export function boardLayout(width, height) {
    const m = MERGEVIEW;
    const w = Number.isFinite(width) && width > 0 ? width : 0;
    const h = Number.isFinite(height) && height > 0 ? height : 0;
    const col = Math.max(0, (w - 2 * m.inset - m.gap) / 2);
    const row = Math.max(0, (h - m.clear) / 2);
    const full = row >= crateHeight(2, m.raise[0]);
    const k = full ? 0 : 1;
    const left = [m.inset, m.inset + col + m.gap];
    const places = [
        { left: left[0], top: 0, width: col, height: row },
        { left: left[1], top: 0, width: col, height: row },
        { left: left[0], top: row, width: col, height: row },
        { left: left[1], top: row, width: col, height: row },
        { left: left[1], top: 2 * row, width: col, height: Math.max(0, h - 2 * row) },
    ];
    return { full, raise: m.raise[k], binRaise: m.bin.raise[k], packed: m.packed[k], card: Math.max(0, col - m.less), places };
}

// The place a pile let go at (x, y) lands on (pure): the index of the
// place of `places` ([{ left, top, width, height }], in the same
// coordinates) whose box holds the point, else -1 (his corner, the gap,
// past the board).
export function placeAt(x, y, places) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Array.isArray(places)) return -1;
    return places.findIndex((p) => !!p && x >= p.left && x < p.left + p.width && y >= p.top && y < p.top + p.height);
}

// A pile's box and its parts in px, in a layout `layout` (boardLayout's;
// pure): { kind: 'card' | 'crate' | 'bin', width, height, crate (the
// crate's box height: its back and front), front (its front's height),
// cards: [{ word, bottom, left, width, font, packed }] (oldest first, the
// last in front) }. A loose card: the card. A crate: its cards MERGEVIEW
// .inner in from its sides, the front one on its floor, each one before it
// `raise` higher. A full bin (`pile.full`): its front MERGEVIEW.bin.front,
// its front card's top MERGEVIEW.bin.peek over it, each before it
// `binRaise` higher.
export function pileBox(pile, layout) {
    const m = MERGEVIEW;
    const cards = pile && Array.isArray(pile.cards) ? pile.cards : [];
    const n = cards.length;
    const width = layout.card;
    const fit = (word, w) => cardFit(word, w - 2 * m.pad).font;
    if (n <= 1) {
        return { kind: 'card', width, height: m.card, crate: 0, front: 0,
            cards: cards.map((word) => ({ word, bottom: 0, left: 0, width, font: fit(word, width), packed: false })) };
    }
    const inner = width - 2 * m.inner;
    const full = !!pile.full;
    const front = full ? m.bin.front : m.front;
    const raise = full ? layout.binRaise : layout.raise;
    const base = full ? m.bin.front + m.bin.peek - m.card : m.floor;
    return {
        kind: full ? 'bin' : 'crate',
        width,
        height: full ? binHeight(n, raise) : crateHeight(n, raise),
        crate: m.back + front,
        front,
        cards: cards.map((word, i) => ({ word, bottom: base + (n - 1 - i) * raise, left: m.inner, width: inner,
            font: Math.min(layout.packed, fit(word, inner)), packed: true })),
    };
}

// Where pile `box` (pileBox's) stands in place `place` (pure): on its
// bottom line, centred. { left, top }.
export function pileSpot(box, place) {
    return { left: place.left + (place.width - box.width) / 2, top: place.top + place.height - box.height };
}

// A pile's look on `board` (pure): { lamp, hint, wrong }. `hint`: his hint
// shows on it (it holds the hinted card, or it is that card's partner pile,
// merge.js partnerOf); `wrong`: it was in the last join, a wrong one (until
// the next join), and has no hint; `lamp` (a crate's): 'is-wrong' then,
// 'is-hint' on the partner, 'is-revealed' on the reveal's pile until the
// next join, 'is-right' on the last right join's pile and on a full bin,
// else '' (dark).
export function pileLook(board, pile) {
    const none = { lamp: '', hint: false, wrong: false };
    if (!board || !pile || !Array.isArray(pile.cards)) return none;
    const hinted = board.hint !== null && board.hint !== undefined;
    const partner = hinted ? partnerOf(board, board.hint) : null;
    const hint = hinted && (pile.cards.includes(board.hint) || (!!partner && partner.place === pile.place));
    const last = board.last || null;
    const at = (kind) => !!last && last.kind === kind && last.to === pile.place;
    const wrong = !hint && !!last && last.kind === 'wrong' && (last.from === pile.place || last.to === pile.place);
    const crate = pile.cards.length > 1;
    let lamp = '';
    if (crate) {
        if (wrong) lamp = 'is-wrong';
        else if (hint) lamp = 'is-hint';
        else if (at('reveal')) lamp = 'is-revealed';
        else if (pile.full || at('right')) lamp = 'is-right';
    }
    return { lamp, hint, wrong };
}

// Whether a pile can be dragged now (pure): the board takes joins (not
// `over`, not every pile full) and it is not a full bin.
export function canDrag(board, pile) {
    if (!board || board.over === true || !pile || pile.full) return false;
    return Array.isArray(board.piles) && board.piles.some((p) => !p.full);
}

// The key of the board drawn (pure): a new round draws it again.
export const boardKey = (round) => `merge:${round}`;

// DOM cache: what renderMerge built for the round's board, `{ host, key,
// piles: Map(id -> { el, inner, drag, sig, place }) }`; rebuilt for a new
// round (boardKey), its piles' places, contents and classes updated in
// place on every render. Never read to decide game logic.
let built = null;

function reducedMotion() {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function make(tag, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    return el;
}

const f1 = (v) => (Math.round(v * 10) / 10).toString();

// A crate's back (behind its cards), `w` wide, `lip` its front's top:
// its back wall's top and its dark inside, seen at its sides and over the
// front's lip (the sorting bin's drawing, its own size: no stretch).
function crateBack(w, lip) {
    const h = lip + 8;
    return `<svg viewBox="0 0 ${f1(w)} ${h}" width="${f1(w)}" height="${h}" aria-hidden="true">`
        + `<rect class="bn-back" x="1" y="0.5" width="${f1(w - 2)}" height="${h - 1}" rx="3"/>`
        + `<path class="bn-rim" d="M4 1.8h${f1(w - 8)}"/>`
        + `<rect class="bn-in" x="3.5" y="2.5" width="${f1(w - 7)}" height="${h - 3}" rx="2"/>`
        + '</svg>';
}

// A crate's front (over its cards), `w` x `front` px: its planks' seams,
// the grain, the lip lit from the upper left, the brass corner brackets and
// their rivets (no rivet at the top right, the lamp's place).
function crateFront(w, front) {
    const t = 4;
    const a = 9;
    const H = front - 1;
    const R = w - 1;
    const seams = front > 30 ? [front / 3, (2 * front) / 3] : [front / 2];
    const corner = `M1 ${a}V3a3 3 0 0 1 3-3h${a - 3}v${t}H${1 + t}V${a}z`
        + `M${f1(R)} ${a}V3a3 3 0 0 0-3-3h-${a - 3}v${t}H${f1(R - t)}V${a}z`
        + `M1 ${H - a}V${H - 3}a3 3 0 0 0 3 3h${a - 3}v-${t}H${1 + t}V${H - a}z`
        + `M${f1(R)} ${H - a}V${H - 3}a3 3 0 0 1-3 3h-${a - 3}v-${t}H${f1(R - t)}V${H - a}z`;
    return `<svg viewBox="0 0 ${f1(w)} ${front}" width="${f1(w)}" height="${front}" aria-hidden="true">`
        + `<rect class="bn-wood" x="1" y="0.5" width="${f1(w - 2)}" height="${front - 1}" rx="3"/>`
        + `<path class="bn-seam" d="${seams.map((y) => `M2 ${f1(y)}h${f1(w - 4)}`).join('')}"/>`
        + `<path class="bn-grain" d="M${f1(w * 0.18)} ${f1(seams[0] / 2 + 1)}h7M${f1(w * 0.62)} ${f1(seams[0] / 2 + 2)}h6M${f1(w * 0.4)} ${f1(front - 5)}h8"/>`
        + `<path class="bn-lip" d="M4 1.8h${f1(w - 8)}"/>`
        + `<path class="bn-brass" d="${corner}"/>`
        + `<circle class="bn-rivet" cx="3.4" cy="3.4" r="1.1"/><circle class="bn-rivet" cx="3.4" cy="${H - 2.4}" r="1.1"/>`
        + `<circle class="bn-rivet" cx="${f1(R - 2.4)}" cy="${H - 2.4}" r="1.1"/>`
        + '</svg>';
}

// A card's sign at `spec` (pileBox's card): its word at its fitted size,
// as wide as its place in the pile; a card in a crate has its word in its
// top band (`is-packed`, game.css).
function cardEl(spec, z) {
    const el = make('span', spec.packed ? 'merge-card sort-sign is-packed' : 'merge-card sort-sign');
    const word = make('span', 'mc-word');
    word.textContent = spec.word;
    el.appendChild(word);
    el.style.setProperty('--card-font', `${spec.font}px`);
    el.style.width = `${f1(spec.width)}px`;
    el.style.left = `${f1(spec.left)}px`;
    el.style.bottom = `${f1(spec.bottom)}px`;
    el.style.zIndex = String(z);
    return el;
}

// The pile's drawing into `inner` (its box `box`, pileBox's; its theme's
// picture `image`): a card alone, or a crate's back, its cards and its
// front (with the full bin's label plate), and the crate's lamp. (Also
// mergefx.js's copies of a pile, BACKLOG B-266.)
export function drawPile(inner, box, image) {
    inner.innerHTML = '';
    if (box.kind !== 'card') {
        const back = make('span', 'mp-back');
        back.style.height = `${box.crate}px`;
        back.innerHTML = crateBack(box.width, MERGEVIEW.back);
        inner.appendChild(back);
    }
    const cards = make('span', 'mp-cards');
    box.cards.forEach((spec, i) => cards.appendChild(cardEl(spec, i + 1)));
    inner.appendChild(cards);
    if (box.kind === 'card') return;
    const front = make('span', 'mp-front');
    front.style.height = `${box.front}px`;
    front.innerHTML = crateFront(box.width, box.front);
    inner.appendChild(front);
    if (box.kind === 'bin') {
        const plate = MERGEVIEW.bin.pic + 4;
        const label = make('span', 'mp-label bin-label');
        label.style.width = `${plate}px`;
        label.style.height = `${plate}px`;
        label.style.left = `${f1((box.width - plate) / 2)}px`;
        label.style.bottom = `${f1((box.front - plate) / 2)}px`;
        const img = make('img', 'bin-pic');
        img.alt = '';
        if (image) img.src = image;
        label.appendChild(img);
        inner.appendChild(label);
    }
    const lamp = make('span', 'mp-lamp bin-lamp');
    const size = MERGEVIEW.lamp;
    lamp.style.width = `${size}px`;
    lamp.style.height = `${size}px`;
    lamp.style.left = `${f1(box.width - 8 - size / 2)}px`;
    lamp.style.bottom = `${f1(box.front - 7 - size / 2)}px`;
    inner.appendChild(lamp);
}

function centreOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// The place under the centre of pile element `el` now (placeAt over the
// board's places, measured on screen), or -1.
function placeUnder(el) {
    if (!built) return -1;
    const box = built.host.getBoundingClientRect();
    const layout = boardLayout(box.width, box.height);
    const at = centreOf(el);
    return placeAt(at.x - box.left, at.y - box.top, layout.places);
}

// The drop cue (a motion-only class no script reads): the pile in place
// `place` lifts with a cream edge glow while the dragged one is over it.
function cue(place, from) {
    if (!built) return;
    for (const p of built.piles.values()) p.el.classList.toggle('is-target', place !== -1 && place !== from && p.place === place);
}

function lift(el, scale) {
    const m = motionFor('pickup', reducedMotion());
    if (m.duration === 0) gsap.set(el, { scale });
    else gsap.to(el, { scale, duration: m.duration, ease: m.ease });
}

// (`is-moving`, from the pick-up until the pile is back: game.css clips the
// play screen meanwhile, so a pile dragged past the edge never widens or
// lengthens the page, and hides the first-time demo's mitten and ghost
// card, BACKLOG B-267; a motion-only class no script reads)
function slideBack(el) {
    const done = () => el.classList.remove('is-moving');
    if (reducedMotion()) {
        gsap.set(el, { x: 0, y: 0 });
        done();
    } else gsap.to(el, { x: 0, y: 0, duration: MERGEVIEW.backMs / 1000, ease: 'power2.out', onComplete: done });
}

// A pile's element: a GSAP Draggable once (the pick-up's scale and lifted
// shadow, the robot's eyes on it, the drop cue, a let-go over another
// pile's place a join, else back to its place; a press with no move a tap),
// and a native click while it cannot be dragged (a full bin: still a tap).
function buildPile(host, id, place, taps) {
    const el = make('div', 'merge-pile');
    el.dataset.pile = id;
    el.setAttribute('role', 'button');
    const inner = make('span', 'mp-in');
    el.appendChild(inner);
    host.appendChild(el);
    const pile = { el, inner, drag: null, sig: null, place };
    el.addEventListener('click', () => {
        if (!pile.drag || !pile.drag.enabled()) taps.onCard(pile.place);
    });
    if (typeof Draggable === 'undefined' || typeof gsap === 'undefined') return pile;
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    [pile.drag] = Draggable.create(el, {
        type: 'x,y',
        inertia: false,
        zIndexBoost: false,
        cursor: 'grab',
        allowContextMenu: false,
        onPress(e) {
            if (e.pointerType === 'touch') e.preventDefault();
            gsap.killTweensOf(el, 'x,y,scale');
            el.classList.add('is-lifted', 'is-moving');
            lift(el, motionFor('pickup', reducedMotion()).scale);
        },
        onDrag() {
            followBlock(centreOf(el));
            cue(placeUnder(el), pile.place);
        },
        onClick() {
            taps.onCard(pile.place);
        },
        onRelease() {
            el.classList.remove('is-lifted');
            lift(el, 1);
            followBlock(null);
            cue(-1, pile.place);
            const to = placeUnder(el);
            if (to !== -1 && to !== pile.place) taps.onJoin(pile.place, to);
            // still on the board (a wrong join, or no pile there): back to
            // its place
            if (el.isConnected) slideBack(el);
            else el.classList.remove('is-moving');
        },
    });
    return pile;
}

// A pile's element gone from the board (joined into another): its
// Draggable let go after the gesture that joined it has ended.
function dropPile(pile) {
    pile.el.remove();
    if (pile.drag) setTimeout(() => pile.drag.kill(), 0);
}

export function renderMerge(state, taps) {
    const host = $('merge-board');
    if (!host) return;
    const { current, round } = state;
    const board = round ? round.board : null;
    const on = state.screen === 'play' && !!round && round.game === 'merge' && !!board && Array.isArray(board.piles) && !!current.merge;
    if (!on) return;
    const key = boardKey(state.roundsStarted);
    if (!built || built.host !== host || built.key !== key) {
        if (built) for (const p of built.piles.values()) dropPile(p);
        host.innerHTML = '';
        built = { host, key, piles: new Map() };
    }
    const images = Object.fromEntries((state.themes || []).map((t) => [t.name, t.image]));
    const rect = host.getBoundingClientRect();
    const layout = boardLayout(rect.width, rect.height);
    const ids = new Set(board.piles.map((p) => p.id));
    for (const [id, p] of built.piles) {
        if (ids.has(id)) continue;
        dropPile(p);
        built.piles.delete(id);
    }
    for (const pile of board.piles) {
        let el = built.piles.get(pile.id);
        if (!el) {
            el = buildPile(host, pile.id, pile.place, taps);
            built.piles.set(pile.id, el);
        }
        el.place = pile.place;
        el.el.dataset.place = String(pile.place);
        el.el.setAttribute('aria-label', pile.cards[pile.cards.length - 1]);
        const box = pileBox(pile, layout);
        const sig = `${pile.cards.join(',')}|${pile.full}|${f1(box.width)}|${layout.full}`;
        if (el.sig !== sig) {
            el.sig = sig;
            drawPile(el.inner, box, images[pile.theme]);
        }
        const place = layout.places[pile.place];
        if (place) {
            const spot = pileSpot(box, place);
            el.el.style.left = `${f1(spot.left)}px`;
            el.el.style.top = `${f1(spot.top)}px`;
        }
        el.el.style.width = `${f1(box.width)}px`;
        el.el.style.height = `${f1(box.height)}px`;
        const look = pileLook(board, pile);
        el.el.classList.toggle('is-crate', box.kind !== 'card');
        el.el.classList.toggle('is-full', box.kind === 'bin');
        el.el.classList.toggle('is-hint', look.hint);
        el.el.classList.toggle('is-wrong', look.wrong);
        for (const cls of ['is-right', 'is-wrong', 'is-hint', 'is-revealed']) el.inner.classList.toggle(`lamp-${cls.slice(3)}`, look.lamp === cls);
        if (el.drag) el.drag.enabled(canDrag(board, pile));
    }
}
