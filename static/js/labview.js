// labview.js — the lab screen's shop (BACKLOG B-253; ROADMAP M11 "Lab
// decorations bought with gears"; DESIGN "Other screens (interim)"). The
// lab screen (#screen-lab) is the play scene with its TV off: the
// decorations the player shows stand in their spots (#lab-decor,
// decorview.js renderDecor), and the bench, in the rail's, bench's and
// console's place, is the shop (#lab-bench): the twelve of lab.js DECOR in
// four columns, one per spot in SPOTS order, so each column stands under
// its spot, the cheapest at the top. A decoration not owned stands on a
// small brass plate with its price (a cogs.js cog and flaps.js
// split-flaps), lit amber when the kid can afford it, else dark with the
// decoration dimmed; an owned one stands on a plain plate, and the one up
// in its spot stands faded on the bench.
//
// Taps (benchTap, pure; main.js onLabTap applies it): a first tap on one
// not owned previews it (state.labPreview): it lifts on the bench, its
// plate pulses, and it shows in its spot at 0.6, bobbing, the one there
// hidden meanwhile; a second tap on it, RETAP_MS or more after the first,
// buys it when the kid can afford it (gears.js spend, lab.js afterBuy),
// else the dud latch and the header counter's flicker (state.labBroke);
// an owned one not shown goes up to its spot, the one shown comes down. A
// tap on a decoration up in its spot (or on the preview there) counts as
// a tap on it (spotTarget); a tap anywhere else on the screen ends the
// preview.
//
// renderLab(state, taps) is the subscriber: it builds the bench and the
// spots' tap boxes once (a DOM cache), updates their classes on every
// render (game.css draws the looks, the lift, the plate's pulse and the
// preview's bob from them) and plays a change of the record once, against
// its render cache (`last`, the view it last saw): a buy (the bell; cogs
// fly from the header's counter to the plate, its count flipping down a
// step as each lands; then the plate drops away as the decoration flies up
// into its spot, lands with the clack and plays its reaction once, the one
// there before flying down to its bench place with the whoosh), a placing
// (the same flights, its reaction too) and a taking down (the whoosh as it
// comes down). What
// flies are copies in a fixed, click-through layer (`.lab-fly`, overflow
// hidden, so nothing it moves can scroll the page), the real elements
// hidden (`lab-busy`) until their copy has landed; the motion is one GSAP
// timeline found by its id (LAB_FX.id), never kept in a module global. A
// new change, or leaving the lab screen, settles it at once (its end
// state, its sounds stopped). Reduced motion: no cogs and no flights, what
// changed fades in (LAB_FX.fade), the same sounds, no reaction.
//
// It also lights the theme screen's lab button (#lab-btn, `is-new`: the
// can-open card's amber pulse, game.css) while there is something new to
// buy (lab.js newToBuy; BACKLOG B-255), on every render.
//
// It never mutates state. The pure part: RETAP_MS, LAB_FX, benchTap,
// spotTarget, cogsFor, standsOf, changeOf, planOf and drawnBox; a Django
// test runs them, and the subscriber with a stand-in DOM, through node.

import { DECOR, SPOTS, decorOf, canBuy, clean, newToBuy } from './lab.js';
import { decorSvg } from './decor.js';
import { renderDecor, spotStyle, cheerOf } from './decorview.js';
import { cog, countText, showCount } from './cogs.js';
import { renderFlaps } from './flaps.js';
import { gearTicks, changedFlaps } from './celebrate.js';
import { motionFor } from './motion.js';
import { shopSound, stopShopSound, labPitch } from './audio.js';

// A second tap on the decoration previewed buys it only this long (ms)
// after the first (the preview's `at`), so a fast double tap never buys.
export const RETAP_MS = 500;

// The shop's numbers (starting values, DECISIONS 2026-12-21, B-253). The
// looks are game.css's and keep these: the lift (`lift`: DESIGN's block
// pick-up, scale 1.08 and the shadow lifting in 120 ms), the preview's bob
// (`bob`: 3 px every 1.2 s) and the plate's pulse (`pulse`), the opacities
// of the preview in its spot (`preview`), of a decoration the kid can't
// afford (`dear`) and of the one shown, up in its spot (`shown`). The
// motion's, in ms: `cogs` (one per `per` gears of the price, at most
// `max`, `stagger` apart, each `fly` from the header's counter to the
// plate, dropping `drop` px out of the counter in its first `hop`; `size`
// px, `land` px at the plate's cog, game.css's 15), `plate` (dropping
// `drop` px as it fades), `up` (to its spot), `down` (back to the bench),
// `fade` (reduced motion) and `react` (decor.js REACT's longest, 600 ms);
// `id` the motion's GSAP timeline's id, by which a new change or leaving
// the screen finds it.
export const LAB_FX = {
    id: 'lab-shop',
    lift: { scale: 1.08, ms: 120 },
    bob: { px: 3, ms: 1200 },
    pulse: { scale: 1.08, ms: 1200 },
    preview: 0.6,
    dear: 0.6,
    shown: 0.35,
    cogs: { per: 4, max: 8, stagger: 50, fly: 300, hop: 80, drop: 14, size: 22, land: 15 },
    plate: { ms: 200, drop: 14 },
    up: { ms: 300, ease: 'back.out(1.4)' },
    down: { ms: 300, ease: 'power2.inOut' },
    fade: 200,
    react: 600,
};

const isSpot = (spot) => typeof spot === 'string' && Object.prototype.hasOwnProperty.call(SPOTS, spot);

// What a tap on decoration `id` does (pure), `{ kind }`:
//   'down'    it is owned and shown in its spot: it comes down;
//   'place'   it is owned and not shown: it goes up to its spot;
//   'preview' it is not owned and not the one previewed (`preview`, state
//             .labPreview, null or { id, at }): it is previewed;
//   'none'    the one previewed, tapped again less than RETAP_MS after the
//             first tap (`now` and `at` in ms), or a decoration that is not
//             in the catalogue: nothing;
//   'buy'     the one previewed, tapped again later, and the kid has the
//             gears (lab.js canBuy);
//   'broke'   the same, and the kid has too few.
export function benchTap(record, gears, preview, id, now) {
    const d = decorOf(id);
    if (!d) return { kind: 'none' };
    const r = clean(record);
    if (r.owned.includes(id)) return { kind: r.placed[d.spot] === id ? 'down' : 'place' };
    if (!preview || preview.id !== id) return { kind: 'preview' };
    if (!(Number.isFinite(now) && Number.isFinite(preview.at)) || now - preview.at < RETAP_MS) return { kind: 'none' };
    return { kind: canBuy(r, id, gears) ? 'buy' : 'broke' };
}

// The decoration a tap on `spot`, up in the lab, is a tap on (pure): the
// one previewed there, else the one shown there, else null (an empty
// spot takes no tap).
export function spotTarget(record, preview, spot) {
    if (!isSpot(spot)) return null;
    const p = preview && decorOf(preview.id);
    if (p && p.spot === spot) return p.id;
    return clean(record).placed[spot] || null;
}

// How many cogs fly to the plate of a decoration of `price` (pure): one
// per LAB_FX.cogs.per gears, a part counting as one, LAB_FX.cogs.max at
// most (12 -> 3, 20 -> 5, 30 -> 8).
export function cogsFor(price) {
    const { per, max } = LAB_FX.cogs;
    return Number.isFinite(price) && price > 0 ? Math.min(max, Math.ceil(price / per)) : 0;
}

// The bench's stands (pure), one per DECOR entry in its order: `{ id, spot,
// price, col, row, owned, shown, plate, preview }`, `col` its spot's place
// in SPOTS (left to right), `row` its place in its spot's three (the
// cheapest first, at the top), `plate` 'plain' (owned), 'lit' (the kid can
// afford it) or 'dark' (not), `preview` it is the one previewed.
export function standsOf(record, gears, preview) {
    const r = clean(record);
    const cols = Object.keys(SPOTS);
    return DECOR.map((d) => {
        const owned = r.owned.includes(d.id);
        return {
            id: d.id,
            spot: d.spot,
            price: d.price,
            col: cols.indexOf(d.spot),
            row: DECOR.filter((e) => e.spot === d.spot).indexOf(d),
            owned,
            shown: r.placed[d.spot] === d.id,
            plate: owned ? 'plain' : canBuy(r, d.id, gears) ? 'lit' : 'dark',
            preview: !owned && !!preview && preview.id === d.id,
        };
    });
}

// The change of the lab's record between two views of the lab screen
// (pure; `{ screen, lab, gears }`), or null (not both on the lab screen,
// or no change): `{ kind: 'buy' | 'place' | 'down', id, spot, before,
// from, to }`: a decoration bought (now owned; `from`/`to` the gears
// before and after), put up or taken down, its spot, and the one shown
// there before that comes down (null for none).
export function changeOf(prev, now) {
    if (!prev || !now || prev.screen !== 'lab' || now.screen !== 'lab') return null;
    const a = clean(prev.lab);
    const b = clean(now.lab);
    const bought = b.owned.find((id) => !a.owned.includes(id));
    if (bought) {
        const spot = decorOf(bought).spot;
        return { kind: 'buy', id: bought, spot, before: a.placed[spot] || null, from: prev.gears, to: now.gears };
    }
    for (const spot of Object.keys(SPOTS)) {
        const was = a.placed[spot] || null;
        const is = b.placed[spot] || null;
        if (was === is) continue;
        if (is) return { kind: 'place', id: is, spot, before: was };
        return { kind: 'down', id: was, spot, before: null };
    }
    return null;
}

// The motion of `change` (pure), in ms from the change: `cogs` (how many)
// and `cogAt` (when each leaves the header's counter; the counter's count
// steps down as each lands on the plate, LAB_FX.cogs.fly later), `paid`
// (the last has landed), `plateAt` (then the plate drops away; a buy
// only), `upAt`/`landAt` (as it goes, the decoration flies up and lands in
// its spot; at once on a placing; not on a taking down), `downAt`/`downEnd` (the one
// coming down; null for none), `react` (its reaction plays as it lands),
// `length` (all of it) and `sounds` (audio.js shopSound's schedule, in
// seconds: the bell as it is bought, the clack as it lands, the whoosh as
// one comes down). Reduced motion: no cogs and no flights, what changed
// fades in over LAB_FX.fade, the same sounds, no reaction.
export function planOf(change, reduced = false) {
    if (!change || !['buy', 'place', 'down'].includes(change.kind)) return null;
    const F = LAB_FX;
    const buy = change.kind === 'buy';
    const up = change.kind !== 'down';
    const comesDown = change.kind === 'down' || !!change.before;
    let plan;
    if (reduced) {
        plan = { cogs: 0, cogAt: [], paid: 0, plateAt: buy ? 0 : null, upAt: up ? 0 : null, landAt: up ? F.fade : null,
            downAt: comesDown ? 0 : null, downEnd: comesDown ? F.fade : null, react: false, length: F.fade };
    } else {
        const cogs = buy ? cogsFor(decorOf(change.id).price) : 0;
        const cogAt = Array.from({ length: cogs }, (_, i) => i * F.cogs.stagger);
        const paid = cogs ? cogAt[cogs - 1] + F.cogs.fly : 0;
        const plateAt = buy ? paid : null;
        const upAt = up ? paid : null;
        const landAt = up ? upAt + F.up.ms : null;
        const downAt = comesDown ? (up ? upAt : 0) : null;
        const downEnd = comesDown ? downAt + F.down.ms : null;
        const length = Math.max(up ? landAt + F.react : 0, comesDown ? downEnd : 0);
        plan = { cogs, cogAt, paid, plateAt, upAt, landAt, downAt, downEnd, react: up, length };
    }
    const sec = (ms) => Math.round(ms) / 1000;
    const sounds = [];
    if (buy) sounds.push(['bell', 0]);
    if (comesDown) sounds.push(['whoosh', sec(plan.downAt)]);
    if (up) sounds.push(['clack', sec(plan.landAt)]);
    return { ...plan, sounds };
}

// The square a decoration's drawing fills in a box (pure): decor.js draws
// in a 64-unit square, `xMidYMax meet`, so it stands on the box's bottom,
// centred, as wide as the box's shorter side. `{ left, top, size }`.
export function drawnBox(rect) {
    const size = Math.min(rect.width, rect.height);
    return { left: rect.left + (rect.width - size) / 2, top: rect.top + rect.height - size, size };
}

// --- The render ---

function reducedMotion() {
    return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Render cache: the view of the state this module last saw (the screen,
// the lab's record, the gears, the latch count), only to tell a change of
// the record or a tap with too few gears from a re-render; nothing reads
// it as truth.
let last = null;
// DOM cache: the bench's stands (per decoration its button, its drawing
// and its plate), the spots' tap boxes, the lab's decorations host and the
// preview drawn in each spot (`ghosts`: spot -> id), built once from
// DECOR and SPOTS and updated from state on every render.
let built = null;

function viewOf(state) {
    return { screen: state.screen, lab: state.lab, gears: state.gears, broke: state.labBroke || 0 };
}

function make(tag, className) {
    const el = document.createElement(tag);
    el.className = className;
    return el;
}

// The stands, the spots' tap boxes and the screen's tap that ends the
// preview, once. The taps go to `taps` (main.js LAB_TAPS): onStand(id) a
// stand, onSpot(spot) a decoration up in the lab or the preview there,
// onElse() anything else on the screen.
function build(taps) {
    if (built) return built;
    const screen = document.getElementById('screen-lab');
    const bench = document.getElementById('lab-bench');
    const decor = document.getElementById('lab-decor');
    const spotLayer = screen && screen.querySelector('.lab-spots');
    if (!screen || !bench || !decor || !spotLayer) return null;
    const stands = new Map();
    for (const d of DECOR) {
        const el = make('button', 'lab-stand');
        el.type = 'button';
        el.setAttribute('data-decor', d.id);
        el.setAttribute('aria-label', d.id);
        const item = make('span', 'lab-item');
        item.innerHTML = decorSvg(d.id);
        const plate = make('span', 'lab-plate');
        plate.setAttribute('aria-hidden', 'true');
        plate.appendChild(cog());
        const price = make('span', 'flaps');
        renderFlaps(price, String(d.price));
        plate.appendChild(price);
        el.appendChild(item);
        el.appendChild(plate);
        el.addEventListener('click', () => taps.onStand(d.id));
        bench.appendChild(el);
        stands.set(d.id, { el, item, plate });
    }
    const spots = new Map();
    for (const spot of Object.keys(SPOTS)) {
        const btn = make('button', 'lab-spot');
        btn.type = 'button';
        btn.setAttribute('data-spot', spot);
        btn.setAttribute('aria-label', spot);
        Object.assign(btn.style, spotStyle(spot));
        btn.addEventListener('click', () => taps.onSpot(spot));
        spotLayer.appendChild(btn);
        spots.set(spot, btn);
    }
    screen.addEventListener('click', (e) => {
        const t = e.target;
        if (t && typeof t.closest === 'function' && t.closest('.lab-stand, .lab-spot, #lab-back-btn')) return;
        taps.onElse();
    });
    built = { screen, bench, decor, stands, spots, ghosts: new Map() };
    return built;
}

const toggle = (el, name, on) => el.classList.toggle(name, !!on);

// The bench, the spots and the decorations up in the lab, from state.
function draw(dom, state) {
    const record = clean(state.lab);
    const preview = state.labPreview && decorOf(state.labPreview.id) ? state.labPreview : null;
    for (const s of standsOf(record, state.gears, preview)) {
        const { el, plate } = dom.stands.get(s.id);
        toggle(el, 'is-owned', s.owned);
        toggle(el, 'is-shown', s.shown);
        toggle(el, 'is-dear', s.plate === 'dark');
        toggle(el, 'is-preview', s.preview);
        for (const look of ['plain', 'lit', 'dark']) toggle(plate, `is-${look}`, s.plate === look);
    }
    renderDecor(dom.decor, record);
    const previewed = preview && !record.owned.includes(preview.id) ? decorOf(preview.id).spot : null;
    for (const box of Array.from(dom.decor.children)) toggle(box, 'is-previewed', box.getAttribute('data-spot') === previewed);
    for (const [spot, btn] of dom.spots) {
        toggle(btn, 'is-live', spotTarget(record, preview, spot) !== null);
        const want = previewed === spot ? preview.id : null;
        if ((dom.ghosts.get(spot) || null) === want) continue;
        dom.ghosts.set(spot, want);
        if (want) {
            const ghost = make('span', 'lab-ghost');
            ghost.innerHTML = decorSvg(want);
            btn.replaceChildren(ghost);
        } else {
            btn.replaceChildren();
        }
    }
}

export function renderLab(state, taps) {
    const btn = document.getElementById('lab-btn');
    if (btn) toggle(btn, 'is-new', newToBuy(state.lab, state.gears));
    const prev = last;
    const now = viewOf(state);
    last = now;
    if (state.screen !== 'lab') {
        if (prev && prev.screen === 'lab') settle(state);
        return;
    }
    const dom = build(taps);
    if (!dom) return;
    const change = changeOf(prev, now);
    let snap = null;
    if (change) {
        settle(state);
        snap = snapshot(dom, change);
    }
    draw(dom, state);
    if (change) play(dom, change, snap, state);
    if (prev && prev.screen === 'lab' && now.broke > prev.broke) broke();
}

// --- The motion ---

const rectOf = (el) => (el && typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null);
const centreOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

// What the screen shows of `change` before it is drawn: the drawing of
// the decoration on its stand (lifted while previewed) and, on a buy, its
// price plate (a copy) and its cog, and the preview in its spot.
function snapshot(dom, change) {
    const stand = dom.stands.get(change.id);
    const item = stand ? rectOf(stand.item.querySelector('.decor')) : null;
    const spot = dom.spots.get(change.spot);
    const ghost = spot ? rectOf(spot.querySelector('.lab-ghost .decor')) : null;
    let plate = null;
    if (change.kind === 'buy' && stand) {
        plate = { rect: rectOf(stand.plate), node: stand.plate.cloneNode(true), cog: rectOf(stand.plate.querySelector('.cog')) };
    }
    return { item: item && drawnBox(item), ghost: ghost && drawnBox(ghost), plate };
}

// A copy of decoration `id`'s drawing in the fly layer, `size` px square
// (hidden until the motion shows it: game.css).
function copyOf(layer, id, size) {
    const c = make('div', 'lab-fly-item');
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.innerHTML = decorSvg(id);
    layer.appendChild(c);
    return c;
}

// Put a copy at square `box` of a copy `size` px square (top-left origin).
const at = (box, size) => ({ x: box.left, y: box.top, scale: box.size / size, transformOrigin: '0 0' });

function play(dom, change, snap, state) {
    const reduced = reducedMotion();
    const plan = planOf(change, reduced);
    if (!plan) return;
    shopSound(plan.sounds.map(([name, t]) => (name === 'clack' ? [name, t, labPitch()] : [name, t])));
    const s = (ms) => ms / 1000;
    const stand = dom.stands.get(change.id);
    const before = change.before ? dom.stands.get(change.before) : null;
    const spotBox = dom.decor.querySelector(`.decor-spot[data-spot="${change.spot}"]`);
    const busy = (el, ms, tl) => {
        if (!el) return;
        el.classList.add('lab-busy');
        tl.call(() => el.classList.remove('lab-busy'), null, s(ms));
    };
    const layer = make('div', 'lab-fly');
    layer.setAttribute('aria-hidden', 'true');
    const tl = gsap.timeline({ id: LAB_FX.id, onComplete: () => finish(layer) });

    if (reduced) {
        // what changed fades in where it now is
        const fade = (el) => el && tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: s(LAB_FX.fade), ease: 'power1.out', clearProps: 'opacity' }, 0);
        if (change.kind !== 'down') fade(spotBox);
        if (change.kind === 'buy') fade(stand && stand.plate);
        if (change.kind === 'down') fade(stand && stand.item);
        if (before) fade(before.item);
        return;
    }

    document.body.appendChild(layer);
    const spot = drawnBox(dom.spots.get(change.spot).getBoundingClientRect());
    const bench = (el) => drawnBox(el.querySelector('.decor').getBoundingClientRect());

    if (change.kind === 'buy' && snap.plate && snap.plate.rect) {
        // the price plate (a copy) stays until it is paid and drops away;
        // the plain one shows under it as it goes
        const p = snap.plate;
        const plate = p.node;
        plate.style.width = `${p.rect.width}px`;
        plate.style.height = `${p.rect.height}px`;
        layer.appendChild(plate);
        gsap.set(plate, { x: p.rect.left, y: p.rect.top, opacity: 1 });
        busy(stand.plate, plan.plateAt, tl);
        tl.to(plate, { y: p.rect.top + LAB_FX.plate.drop, opacity: 0, duration: s(LAB_FX.plate.ms), ease: 'power1.in' }, s(plan.plateAt));
        // the cogs leave the header's counter and land on the plate's cog,
        // its count stepping down as each lands
        const host = document.getElementById('theme-gears');
        const wheel = host && host.querySelector('.cog');
        const from = rectOf(wheel);
        const to = p.cog || p.rect;
        if (host && from && plan.cogs) {
            const ticks = gearTicks(change.from, change.to, plan.cogs);
            let shown = countText(Number.isSafeInteger(change.from) ? change.from : change.to);
            showCount(host, shown);
            const C = LAB_FX.cogs;
            const half = C.size / 2;
            const a = centreOf(from);
            const b = centreOf(to);
            plan.cogAt.forEach((t, i) => {
                const piece = make('span', 'lab-fly-cog');
                piece.appendChild(cog());
                layer.appendChild(piece);
                gsap.set(piece, { x: a.x - half, y: a.y - half, scale: 0.8, rotation: 0 });
                tl.set(piece, { opacity: 1 }, s(t));
                tl.to(piece, { y: a.y - half + C.drop, scale: 1, rotation: -90, duration: s(C.hop), ease: 'power1.out' }, s(t));
                tl.to(piece, { x: b.x - half, y: b.y - half, scale: C.land / C.size, rotation: -360, duration: s(C.fly - C.hop), ease: 'power2.in' },
                    s(t + C.hop));
                tl.call(() => {
                    piece.remove();
                    const text = countText(ticks[i]);
                    flipDown(host, shown, text);
                    shown = text;
                }, null, s(t + C.fly));
                tl.to(plate, { scale: 1.1, duration: 0.04, yoyo: true, repeat: 1, ease: 'power1.out', transformOrigin: '50% 50%' }, s(t + C.fly));
            });
        }
    }

    if (change.kind !== 'down' && stand) {
        // the decoration flies up from its stand into its spot
        const size = spot.size;
        const c = copyOf(layer, change.id, size);
        const from = (change.kind === 'buy' && snap.item) || bench(stand.item);
        gsap.set(c, { ...at(from, size), opacity: 1 });
        if (change.kind === 'buy') busy(stand.item, plan.upAt, tl);
        busy(spotBox, plan.landAt, tl);
        tl.to(c, { x: spot.left, y: spot.top, scale: 1, duration: s(LAB_FX.up.ms), ease: LAB_FX.up.ease }, s(plan.upAt));
        tl.call(() => c.remove(), null, s(plan.landAt));
        tl.call(() => react(spotBox, state.lab, change.spot), null, s(plan.landAt));
        if (snap.ghost) {
            // the preview stays in its spot until the decoration sets off
            const g = copyOf(layer, change.id, snap.ghost.size);
            gsap.set(g, { x: snap.ghost.left, y: snap.ghost.top, opacity: LAB_FX.preview });
            tl.to(g, { opacity: 0, duration: 0.1, ease: 'none' }, s(plan.upAt));
            tl.call(() => g.remove(), null, s(plan.upAt) + 0.1);
        }
    }

    const down = change.kind === 'down' ? stand : before;
    const downId = change.kind === 'down' ? change.id : change.before;
    if (down && downId) {
        // the one up there comes back down to its bench place
        const to = bench(down.item);
        const c = copyOf(layer, downId, spot.size);
        gsap.set(c, at(spot, spot.size));
        busy(down.item, plan.downEnd, tl);
        tl.set(c, { opacity: 1 }, s(plan.downAt));
        tl.to(c, { x: to.left, y: to.top, scale: to.size / spot.size, duration: s(LAB_FX.down.ms), ease: LAB_FX.down.ease }, s(plan.downAt));
        tl.call(() => c.remove(), null, s(plan.downEnd));
    }
}

// The counter shows `text`; the flaps that changed from `before` flip in
// (scaleY 0 -> 1) and its cog turns back a tooth (45 degrees: an 8-tooth
// cog looks the same there).
function flipDown(host, before, text) {
    const m = motionFor('gearFlip', false);
    showCount(host, text);
    const flaps = host.lastElementChild ? host.lastElementChild.children : [];
    const changed = changedFlaps(before, text).map((i) => flaps[i]).filter(Boolean);
    if (changed.length) {
        gsap.fromTo(changed, { scaleY: 0 }, {
            scaleY: 1, duration: m.duration, ease: m.ease, transformOrigin: '50% 50%',
            onComplete: () => gsap.set(changed, { clearProps: 'transform,transformOrigin' }),
        });
    }
    const wheel = host.firstElementChild;
    if (!wheel) return;
    const turned = Number(gsap.getProperty(wheel, 'rotation')) || 0;
    gsap.to(wheel, {
        rotation: (Math.ceil(turned / 45) - 1) * 45, duration: m.duration, ease: m.ease,
        transformOrigin: '50% 50%', overwrite: true,
        onComplete: () => gsap.set(wheel, { clearProps: 'transform,transformOrigin' }),
    });
}

// The decoration that just landed plays its reaction once (decor.js REACT
// through decorview.js cheerOf; Web Animations with the id 'lab-react',
// each cancelled as it finishes, so game.css's rest shows again).
function react(box, record, spot) {
    if (!box) return;
    for (const c of cheerOf(record, 0)) {
        if (c.spot !== spot) continue;
        for (const t of c.tracks) {
            const el = box.querySelector(`.dc-${t.part}`);
            if (!el || typeof el.animate !== 'function') continue;
            const a = el.animate(t.frames, { ...t.timing, id: 'lab-react' });
            a.onfinish = () => a.cancel();
        }
    }
}

// The motion has ended: its layer goes and whatever it hid shows.
function finish(layer) {
    layer.remove();
    document.querySelectorAll('#screen-lab .lab-busy').forEach((el) => el.classList.remove('lab-busy'));
}

// A motion still running ends at once (a new change, or leaving the lab
// screen): its timeline stops, its copies go, what it hid shows, the
// header's counter shows the gears in state, a reaction stops, and its
// sounds still due stop.
function settle(state) {
    const tl = gsap.getById(LAB_FX.id);
    if (tl) tl.kill();
    document.querySelectorAll('.lab-fly').forEach((layer) => {
        gsap.killTweensOf(Array.from(layer.children));
        layer.remove();
    });
    const busy = Array.from(document.querySelectorAll('#screen-lab .lab-busy'));
    busy.forEach((el) => el.classList.remove('lab-busy'));
    const faded = Array.from(document.querySelectorAll('#screen-lab .lab-item, #screen-lab .lab-plate, #lab-decor .decor-spot'));
    if (faded.length) {
        gsap.killTweensOf(faded);
        gsap.set(faded, { clearProps: 'opacity' });
    }
    const decor = document.getElementById('lab-decor');
    if (decor && typeof decor.getAnimations === 'function') {
        for (const a of decor.getAnimations({ subtree: true })) if (a.id === 'lab-react') a.cancel();
    }
    const host = document.getElementById('theme-gears');
    if (host && host.firstElementChild) {
        const parts = [host.firstElementChild, ...Array.from(host.lastElementChild.children)];
        gsap.killTweensOf(parts);
        gsap.set(parts, { clearProps: 'transform,transformOrigin' });
        showCount(host, countText(state.gears));
    }
    stopShopSound();
}

// A tap that would buy with too few gears: the header's counter flickers
// (motion.js `flicker`, as the console's on a boost the kid can't afford,
// B-219) with the dud latch (B-246). Reduced motion: one opacity dip.
function broke() {
    shopSound([['latch', 0]]);
    const host = document.getElementById('theme-gears');
    if (!host) return;
    const m = motionFor('flicker', reducedMotion());
    gsap.killTweensOf(host, 'opacity');
    if (m.flashes > 0) {
        const step = m.duration / (m.flashes * 2);
        const tl = gsap.timeline({ onComplete: () => gsap.set(host, { clearProps: 'opacity' }) });
        for (let i = 0; i < m.flashes; i++) {
            tl.set(host, { opacity: 0.2 }, 2 * i * step);
            tl.set(host, { opacity: 1 }, (2 * i + 1) * step);
        }
    } else if (m.fade > 0) {
        gsap.fromTo(host, { opacity: 0.4 }, { opacity: 1, duration: m.fade, ease: 'power1.out', clearProps: 'opacity' });
    }
}
