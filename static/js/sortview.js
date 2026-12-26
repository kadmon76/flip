// sortview.js — the sorting bins on the play screen (BACKLOG B-257, M8c;
// PROGRESSION.md "Games"; sort.js is its pure part): the round's bins in one
// row on the bench (#sort-bins: the bench's own box, under the rail and
// above the console; game.css keyed on body[data-game="sort"] shows it and
// hides the bench and the lever) and the word's card on the rail
// (#sort-card), which the kid drags into a bin.
//
// A subscriber after card.js (renderSort); it never mutates state and
// keeps only a DOM cache (`built`: the bins it drew for the round, the
// cards standing in them, the card on the rail and its Draggable). A bin's
// tap and drop area is its column of the bench (SORTVIEW, columnsOf), from
// the rail's bottom to the console's top: a tap on a column puts the card
// in its bin, and so does the card let go over one (binAt, its centre);
// anywhere else it slides back onto the rail (`taps.onBin(index)`, main.js,
// through its `tap`). The robot's eyes follow the card while it is dragged
// (character.js followBlock), as they follow a block.
//
// The look (DECISIONS 2026-12-23, starting values): drawn in code (inline
// SVG and CSS, lit from the upper left, in the palette), a new scene object
// until a design pass. A bin is an open wooden crate (crate.js's wood and
// brass: planks a shade lighter than the bench, brass corner brackets,
// rivets), its dark inside showing over the front's lip, a cream label plate
// with a brass rim on its front holding its theme's picture (the theme
// card's), rounded, and a round lamp at its top right: dark; teal once the
// card is in it, the right bin; red on a wrong drop into it, until the next
// drop; amber, pulsing as the dome's ready glow (1.2s), on the right bin
// from the word's second miss (his hint: its label glows too); amber, still,
// on the reveal. The card is a cream enamel sign (a brass rim, two rivets)
// with its word in Andika Bold, lowercase, ink, as large as fits
// (cardFit). A sorted card stands in its bin, scaled down to the bin's
// inside (never up), its word over the front's lip; the ones before it
// stand behind, each a little higher, turned a little this way or that. No
// text but the words on the cards (DESIGN "Words on screen"); labels are
// aria only. Its own motion is plain (the pick-up, the slide back); the
// feel's one-shots (a new card's slide in, the drops into a bin, a wrong
// bin's spring back, the reveal's flight, the lamps' light, the dust) are
// sortfx.js's (BACKLOG B-258).

import { followBlock } from './character.js';
import { motionFor } from './motion.js';

const $ = (id) => document.getElementById(id);

// The numbers (starting values the human tunes, DECISIONS 2026-12-23):
//   bin       a bin's box at full size, [width, height] (px)
//   small     a bin's box on a bench shorter than room + bin + clear (a
//             window under about 700px tall at 360 wide: 360x640)
//   pic       the label's picture, at full size and small (px)
//   gap       between two bins (px)
//   clear     the bins' base above the bench's bottom (px): his cap at rest
//             is 78px over the console's top (measured in Chromium at 360x740
//             and 360x640), the bench ends 4px over it, so the bins stand
//             clear of his head (at rest no block overlaps him, B-207); they
//             are drawn over him
//   room      kept over the bins for the cards standing in them (px): a
//             short word's card, scaled to the bin, and three behind it
//   minCol    a column (a bin's tap and drop area) is this wide at least
//   card      the card's height (px)
//   font      its word: as large as fits, max down to min (px)
//   text, em  the widest word at max: `text` px for a word of letters
//             `em` of the font wide each (Andika Bold's lowercase run
//             0.42 to 0.69 of it, measured on every word of the data)
//   sink      the part of a sorted card under its bin's lip, of its height
//   rise      each card behind the newest stands this much higher (px)
//   turn      and turned this much, one way then the other (degrees)
//   backMs    a card let go away from a bin slides back onto the rail
//             (ms)
//   view      the bin's drawing's box (SVG units): its front's top (the
//             lip), the inside (cards) across, the label plate's border and
//             the lamp's centre and size
export const SORTVIEW = {
    bin: [72, 64],
    small: [64, 56],
    pic: [40, 34],
    gap: 8,
    clear: 82,
    room: 46,
    minCol: 76,
    card: 46,
    font: [26, 20],
    text: 120,
    em: 0.6,
    sink: 0.18,
    rise: 5,
    turn: 3,
    backMs: 200,
    view: { w: 72, h: 64, lip: 14, inside: [6, 66], border: 2, lamp: [64.5, 20.5], lampSize: 9 },
};

// The card's word fitted (pure): { font } in px, SORTVIEW.font's max for a
// word whose letters fit `text` at it, smaller for a longer word, its min at
// least (26px up to 7 letters, 25 for 8, 22 for 9, 20 for 10). `text` is
// SORTVIEW.text unless given (merge sorting's cards, BACKLOG B-265, fit
// their card's width, mergeview.js).
export function cardFit(word, text = SORTVIEW.text) {
    const n = typeof word === 'string' ? word.length : 0;
    const [max, min] = SORTVIEW.font;
    if (n <= 0) return { font: max };
    const room = Number.isFinite(text) && text > 0 ? text : SORTVIEW.text;
    return { font: Math.max(min, Math.min(max, Math.floor(room / (n * SORTVIEW.em)))) };
}

// The bins' columns across a bench `width` px wide (pure), `n` bins of
// `binW` px in a row centred, SORTVIEW.gap apart: [{ left, right }], left to
// right, splitting the whole width. Between two bins the line runs through
// the middle of their gap; the columns between the outer two are the bins'
// pitch wide (a bin and a gap), SORTVIEW.minCol at least (then still
// centred on the row's middle), and the outer two take the rest to the
// edges, so each bin lies in its own column.
export function columnsOf(width, n, binW) {
    const count = Math.max(0, Math.floor(n) || 0);
    if (!count) return [];
    const pitch = Math.max(binW + SORTVIEW.gap, SORTVIEW.minCol);
    const mid = width / 2;
    const edges = [0];
    for (let k = 1; k < count; k++) edges.push(mid + (k - count / 2) * pitch);
    edges.push(width);
    return edges.slice(0, -1).map((left, i) => ({ left, right: edges[i + 1] }));
}

// The bins' row in the bench's box, `width` x `height` px (pure), with
// `count` bins: { full, size: [w, h], pic, bins: [{ left, top, width,
// height }], columns } (columnsOf). Full-size bins while the box holds
// room + bin + clear, else the small ones; their base `clear` over the
// box's bottom.
export function binLayout(width, height, count) {
    const n = Math.max(0, Math.floor(count) || 0);
    const full = height >= SORTVIEW.room + SORTVIEW.bin[1] + SORTVIEW.clear;
    const [w, h] = full ? SORTVIEW.bin : SORTVIEW.small;
    const row = n * w + Math.max(0, n - 1) * SORTVIEW.gap;
    const left = (width - row) / 2;
    const top = height - SORTVIEW.clear - h;
    const bins = [];
    for (let i = 0; i < n; i++) bins.push({ left: left + i * (w + SORTVIEW.gap), top, width: w, height: h });
    return { full, size: [w, h], pic: full ? SORTVIEW.pic[0] : SORTVIEW.pic[1], bins, columns: columnsOf(width, n, w) };
}

// A bin's parts in px for a bin `w` x `h` (pure; its drawing, SORTVIEW.view,
// stretched to the box): the lip's height from its top, the inside across
// (the sorted cards' box: `inLeft`, `inWidth`), the label plate (its picture
// `pic` and the border round it, centred on the front) and the lamp.
export function binParts(w, h, pic) {
    const v = SORTVIEW.view;
    const sx = w / v.w;
    const sy = h / v.h;
    const lip = v.lip * sy;
    const plate = pic + 2 * v.border;
    const lamp = v.lampSize * Math.min(sx, sy);
    return {
        lip,
        inLeft: v.inside[0] * sx,
        inWidth: (v.inside[1] - v.inside[0]) * sx,
        label: { left: (w - plate) / 2, top: lip + (h - lip - plate) / 2, size: plate },
        lamp: { left: v.lamp[0] * sx - lamp / 2, top: v.lamp[1] * sy - lamp / 2, size: lamp },
    };
}

// The bin a card let go at x (and y) goes into (pure): the index of the
// column of `columns` ([{ left, right, top?, bottom? }], in the same
// coordinates) whose box holds the point (left <= x < right; and top <= y
// <= bottom when the column has them and `y` is given), else -1.
export function binAt(x, columns, y = null) {
    if (!Number.isFinite(x) || !Array.isArray(columns)) return -1;
    return columns.findIndex((c) => c && x >= c.left && x < c.right
        && (y === null || !Number.isFinite(y) || ((!Number.isFinite(c.top) || y >= c.top) && (!Number.isFinite(c.bottom) || y <= c.bottom))));
}

// The words standing in each bin (pure): per bin of the word's `bins`, in
// their order, the words of the round's cards sorted so far, oldest first:
// the words before `index` (state.words, each `{ word, theme }`: answered,
// right or revealed, so each in its own theme's bin) and the word now
// showing once its card is in a bin (`current.bin`).
export function stacksOf(words, index, current) {
    const bins = current && current.sort && Array.isArray(current.bins) ? current.bins : [];
    const out = bins.map(() => []);
    (Array.isArray(words) ? words : []).slice(0, Math.max(0, index || 0)).forEach((w) => {
        const i = w ? bins.indexOf(w.theme) : -1;
        if (i !== -1) out[i].push(w.word);
    });
    if (current && current.bin !== null && current.bin !== undefined) {
        const i = bins.indexOf(current.bin);
        if (i !== -1 && !out[i].includes(current.word)) out[i].push(current.word);
    }
    return out;
}

// Where the card `k` of `n` in a bin stands (pure; 0 the oldest): the
// newest (k = n - 1) upright on the lip line, each one before it `rise` px
// higher and turned `turn` degrees, one way then the other (the one right
// behind the newest to the left, -).
export function stackSpot(k, n) {
    const back = Math.max(0, n - 1 - k);
    return { rise: back * SORTVIEW.rise, turn: back === 0 ? 0 : back % 2 ? -SORTVIEW.turn : SORTVIEW.turn };
}

// The scale a sorted card of `width` px stands at in a bin `inside` px
// wide (pure): the inside's width, never over 1.
export function inBinScale(width, inside) {
    if (!(width > 0) || !(inside > 0)) return 1;
    return Math.min(1, inside / width);
}

// The transform of the card `k` of `n` standing in a bin at `scale` (pure;
// inBinScale's): centred on the bin's inside (its box's left at the
// middle), its bottom SORTVIEW.sink of its height under the lip, the ones
// behind the newest higher and turned (stackSpot). placeStack writes it,
// sortfx.js jostles a bin's cards from their spot before a card landed to
// their spot after (BACKLOG B-258).
export function stackTransform(k, n, scale) {
    const spot = stackSpot(k, n);
    const down = SORTVIEW.sink * SORTVIEW.card * scale - spot.rise;
    return `translate(-50%, ${down.toFixed(1)}px) rotate(${spot.turn}deg) scale(${scale.toFixed(3)})`;
}

// The lamp of bin `bin` (a theme name) for the word `current` (pure): ''
// (dark), 'is-right' (the card is in it, its own), 'is-revealed' (the card
// went in by the reveal), 'is-wrong' (the word's last drop went into it
// wrong, the card back on the rail, until the next drop) or 'is-hint' (the
// right bin, from the word's second miss, while the card waits).
export function lampOf(current, bin) {
    if (!current || !current.sort) return '';
    const waiting = current.bin === null || current.bin === undefined;
    if (!waiting) return current.bin === bin ? (current.status === 'revealed' ? 'is-revealed' : 'is-right') : '';
    const tried = Array.isArray(current.tried) ? current.tried : [];
    if (current.status === 'wrong' && tried[tried.length - 1] === bin) return 'is-wrong';
    if (current.hint && current.theme === bin) return 'is-hint';
    return '';
}

// Whether the word's card is on the rail (pure): a sorting word whose card
// is in no bin yet.
export function cardShown(current) {
    return !!current && !!current.sort && (current.bin === null || current.bin === undefined);
}

// The key of the bins drawn (pure): a new round, or other bins, draws them
// again.
export function binsKey(round, current) {
    return `${round}:${current && Array.isArray(current.bins) ? current.bins.join('|') : ''}`;
}

// DOM cache: what renderSort built for the round's bins, `{ host, key,
// bins: [{ col, bin, back, cards, label, img, lamp, stack: Map(word -> {
// el, w }) }], card: { el, drag, id } }`; rebuilt for a new round
// (binsKey), its cards' places and the lamps updated in place on every
// render. Never read to decide game logic.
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

// The bin's back (behind its cards): its back wall's top and its dark
// inside, seen over the front's lip.
const BACK = '<svg viewBox="0 0 72 64" preserveAspectRatio="none" aria-hidden="true">'
    + '<rect class="bn-back" x="2" y="1" width="68" height="24" rx="3"/>'
    + '<path class="bn-rim" d="M5 2.6h62"/>'
    + '<rect class="bn-in" x="6" y="5" width="60" height="20" rx="2"/>'
    + '</svg>';
// Its front (over its cards): two planks' seams, the grain, the lip lit
// from the upper left, the brass corner brackets and their rivets.
const FRONT = '<svg viewBox="0 0 72 64" preserveAspectRatio="none" aria-hidden="true">'
    + '<rect class="bn-wood" x="1" y="14" width="70" height="49" rx="4"/>'
    + '<path class="bn-seam" d="M2 31h68M2 47h68"/>'
    + '<path class="bn-grain" d="M7 23h6M8 39h5M7 55h7M60 39h6M59 55h7"/>'
    + '<path class="bn-lip" d="M4 15.6h64"/>'
    + '<path class="bn-brass" d="M1 26V18a4 4 0 0 1 4-4h8v5H6v7zM71 26V18a4 4 0 0 0-4-4h-8v5h7v7zM1 51v8a4 4 0 0 0 4 4h8v-5H6v-7zM71 51v8a4 4 0 0 1-4 4h-8v-5h7v-7z"/>'
    + '<circle class="bn-rivet" cx="4.2" cy="17.4" r="1.3"/><circle class="bn-rivet" cx="4.2" cy="59.6" r="1.3"/>'
    + '<circle class="bn-rivet" cx="67.8" cy="59.6" r="1.3"/>'
    + '</svg>';

// One bin per theme of `bins` (names), its picture `images` (name ->
// url): its column (a button, the tap area), the bin in it.
function buildBins(host, bins, images, taps) {
    host.innerHTML = '';
    return bins.map((name, i) => {
        const col = make('button', 'sort-col');
        col.type = 'button';
        col.dataset.bin = name;
        col.setAttribute('aria-label', name);
        col.addEventListener('click', () => taps.onBin(i));
        const bin = make('span', 'sort-bin');
        const back = make('span', 'bin-back');
        back.innerHTML = BACK;
        const cards = make('span', 'bin-cards');
        const front = make('span', 'bin-front');
        front.innerHTML = FRONT;
        const label = make('span', 'bin-label');
        const img = make('img', 'bin-pic');
        img.alt = '';
        if (images[name]) img.src = images[name];
        label.appendChild(img);
        const lamp = make('span', 'bin-lamp');
        bin.append(back, cards, front, label, lamp);
        col.appendChild(bin);
        host.appendChild(col);
        return { col, bin, cards, label, img, lamp, stack: new Map() };
    });
}

// A card's sign (the rail's and a sorted one's): its word at its fitted
// size.
function fillSign(el, word) {
    el.textContent = word;
    el.style.setProperty('--card-font', `${cardFit(word).font}px`);
}

// The card on the rail: a GSAP Draggable once (the pick-up's scale and
// lifted shadow, the robot's eyes on it, a let-go over a column into its
// bin, else back onto the rail).
function buildCard(el, taps) {
    const card = { el, drag: null, id: null };
    if (typeof Draggable === 'undefined' || typeof gsap === 'undefined') return card;
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    [card.drag] = Draggable.create(el, {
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
        },
        onRelease() {
            el.classList.remove('is-lifted');
            lift(el, 1);
            followBlock(null);
            const at = centreOf(el);
            const i = binAt(at.x, columnsOnScreen(), at.y);
            if (i !== -1) taps.onBin(i);
            // still on the rail (a wrong bin, or no bin): back onto it
            if (!el.hidden) slideBack(el);
            else el.classList.remove('is-moving');
        },
    });
    return card;
}

function lift(el, scale) {
    const m = motionFor('pickup', reducedMotion());
    if (m.duration === 0) gsap.set(el, { scale });
    else gsap.to(el, { scale, duration: m.duration, ease: m.ease });
}

// (`is-moving`, from the pick-up until the card is back: game.css clips the
// play screen meanwhile, so a card dragged past its edge never widens or
// lengthens the page, and hides the first-time demo's mitten and ghost card,
// BACKLOG B-259; a motion-only class no script reads)
function slideBack(el) {
    const done = () => el.classList.remove('is-moving');
    if (reducedMotion()) {
        gsap.set(el, { x: 0, y: 0 });
        done();
    } else gsap.to(el, { x: 0, y: 0, duration: SORTVIEW.backMs / 1000, ease: 'power2.out', onComplete: done });
}

function centreOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// The columns on screen now, from the rail's bottom to the console's top.
function columnsOnScreen() {
    if (!built) return [];
    const rail = $('letter-boxes');
    const consoleEl = document.querySelector('#screen-play .console');
    const top = rail ? rail.getBoundingClientRect().bottom : -Infinity;
    const bottom = consoleEl ? consoleEl.getBoundingClientRect().top : Infinity;
    return built.bins.map(({ col }) => {
        const r = col.getBoundingClientRect();
        return { left: r.left, right: r.right, top, bottom };
    });
}

// The rail's card: on the rail's middle (its box, measured), its word; a
// new card back at its place, still.
function placeCard(card, current) {
    const { el } = card;
    const shown = cardShown(current);
    el.hidden = !shown;
    if (card.drag) card.drag.enabled(shown && (current.status === 'playing' || current.status === 'wrong'));
    if (card.id !== current.card) {
        card.id = current.card;
        fillSign(el, current.word);
        if (typeof gsap !== 'undefined') {
            gsap.killTweensOf(el);
            gsap.set(el, { x: 0, y: 0, scale: 1 });
        }
        el.classList.remove('is-lifted', 'is-moving');
    }
    if (!shown) return;
    const rail = $('letter-boxes');
    if (rail && Number.isFinite(rail.offsetTop) && Number.isFinite(rail.offsetHeight)) {
        el.style.top = `${(rail.offsetTop + (rail.offsetHeight - SORTVIEW.card) / 2).toFixed(1)}px`;
    }
}

// The cards standing in bin `b` (its words, oldest first), each made once
// and placed again on every render (a new one pushes the ones before it
// back).
function placeStack(b, words, parts) {
    for (const [word, entry] of b.stack) {
        if (!words.includes(word)) {
            entry.el.remove();
            b.stack.delete(word);
        }
    }
    words.forEach((word, k) => {
        let entry = b.stack.get(word);
        if (!entry) {
            const el = make('span', 'bin-card sort-sign');
            fillSign(el, word);
            b.cards.appendChild(el);
            entry = { el, w: el.offsetWidth || 0 };
            b.stack.set(word, entry);
        }
        if (!entry.w) entry.w = entry.el.offsetWidth || 0;
        entry.el.style.zIndex = String(k + 1);
        entry.el.style.transform = stackTransform(k, words.length, inBinScale(entry.w, parts.inWidth));
    });
}

export function renderSort(state, taps) {
    const host = $('sort-bins');
    const cardEl = $('sort-card');
    if (!host || !cardEl) return;
    const { current, round } = state;
    const on = state.screen === 'play' && !!round && round.game === 'sort' && !!current.word && !!current.sort;
    if (!on) {
        cardEl.hidden = true;
        return;
    }
    const key = binsKey(state.roundsStarted, current);
    if (!built || built.host !== host || built.key !== key) {
        const images = Object.fromEntries((state.themes || []).map((t) => [t.name, t.image]));
        built = { host, key, bins: buildBins(host, current.bins, images, taps), card: built && built.card && built.card.el === cardEl ? built.card : buildCard(cardEl, taps) };
    }
    const box = host.getBoundingClientRect();
    const width = box.width > 0 ? box.width : 0;
    const layout = binLayout(width, box.height > 0 ? box.height : 0, current.bins.length);
    const parts = binParts(layout.size[0], layout.size[1], layout.pic);
    const stacks = stacksOf(state.words, round.index, current);
    built.bins.forEach((b, i) => {
        const c = layout.columns[i];
        const spot = layout.bins[i];
        if (c && width) {
            b.col.style.left = `${c.left.toFixed(1)}px`;
            b.col.style.width = `${(c.right - c.left).toFixed(1)}px`;
            b.bin.style.left = `${(spot.left - c.left).toFixed(1)}px`;
            b.bin.style.top = `${spot.top.toFixed(1)}px`;
            b.bin.style.width = `${spot.width}px`;
            b.bin.style.height = `${spot.height}px`;
            b.cards.style.left = `${parts.inLeft.toFixed(1)}px`;
            b.cards.style.width = `${parts.inWidth.toFixed(1)}px`;
            b.cards.style.height = `${parts.lip.toFixed(1)}px`;
            b.label.style.left = `${parts.label.left.toFixed(1)}px`;
            b.label.style.top = `${parts.label.top.toFixed(1)}px`;
            b.label.style.width = `${parts.label.size}px`;
            b.label.style.height = `${parts.label.size}px`;
            b.lamp.style.left = `${parts.lamp.left.toFixed(1)}px`;
            b.lamp.style.top = `${parts.lamp.top.toFixed(1)}px`;
            b.lamp.style.width = `${parts.lamp.size.toFixed(1)}px`;
            b.lamp.style.height = `${parts.lamp.size.toFixed(1)}px`;
        }
        const name = current.bins[i];
        const lamp = lampOf(current, name);
        for (const cls of ['is-right', 'is-wrong', 'is-hint', 'is-revealed']) b.col.classList.toggle(cls, lamp === cls);
        placeStack(b, stacks[i] || [], parts);
    });
    placeCard(built.card, current);
}
