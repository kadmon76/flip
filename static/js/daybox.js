// daybox.js — the day's box on the theme screen (BACKLOG B-254, ROADMAP
// M11 "Coming back tomorrow", PROGRESSION.md "Coming back"; daily.js holds
// its rules). The box sits at the right end of the theme screen's top row
// (#day-box, after the key holder): a small crate drawn in code, crate.js's
// wood (B-237) with brass corners and rivets, a brass latch with a round
// lamp on its front. Its look is daily.js boxState of state.daily:
//   waiting  its lamp dark, still; a tap rattles it (DAY_BOX.rattle) with
//            two dull wooden knocks (main.js onDayBox counts the tap,
//            state.dayKnocks), nothing else
//   ready    its lamp lit amber and an amber glow round it; every 3 s it
//            rocks as a held key's padlock does (game.css); on a day of the
//            streak that is a multiple of daily.js BOX.week it is trimmed in
//            amber bands with a small star on its lid (boxLook `week`)
//   opened   its lid open, the box empty, dimmed to 0.6; it takes no tap
//
// Opening it (main.js onDayBox: the gift is saved at the tap, state.dayGift
// { gift, run }) plays its moment once per run in #day-gift (fixed, the
// scene's column, overflow hidden, under the frame, as #newgame): a light
// scrim; a copy of the box flies to the middle, growing to DAY_BOX.big;
// under it a brass strip of seven day lamps lights one by one up to the
// streak's place in its week (weekPlace), each with a ping, the seventh
// bigger with a star; today's lamp flares; the box shakes, its lid bursts
// off with a glow and sparks; the gift rises out of it, hangs, and flies:
// gears as one small cog per gear into the header's gear counter
// (#theme-gears), its count flipping up as each lands with B-246's clink; a
// spare bulb, lit, into the player's picture button with a short power-up;
// a decoration, its drawing (decor.js), to the lab button, which pops. The
// scrim fades, the box flies back to its spot and shows open. A tap
// anywhere skips it (main.js onDayGiftSkip): it settles at once, its sounds
// stop. Reduced motion: fades only, at the same times, the same sounds.
// Its sounds are audio.js daySound's (DAY_SFX), stopped by stopDaySound.
//
// renderDayBox is a subscriber after cogs.js renderGears (it holds the
// header's count while its cogs fly): it renders the box's look on every
// call and plays a transition once (a new run of state.dayGift; one more
// state.dayKnocks). It never mutates state. Its caches: the box's drawing
// (a DOM cache, `built`), and what it last rendered (a render cache,
// `last`: the run playing and when it started, the knocks, the gears). The
// opening is Web Animations of what it builds in #day-gift (a DOM cache,
// made again for each run), its count flips are celebrate.js flipUp's.
// DAY_BOX, weekPlace, lampAt, flareAt, boxLook, giftTarget, cogStagger,
// giftLands, cogSpots, daySounds, knockSounds and dayRun are pure; a
// Django test runs them, and the subscriber with a stand-in DOM, through
// node.

import { BOX, boxState, clean as cleanDay, dayOf } from './daily.js';
import { decorSvg } from './decor.js';
import { cog, countText, showCount } from './cogs.js';
import { gearTicks, flipUp } from './celebrate.js';
import { daySound, stopDaySound } from './audio.js';

// The moment's numbers (starting values, DECISIONS 2026-12-22), ms from the
// tap unless said: the box (`size` px in its spot) flies to the middle of
// the screen (its centre `middle` of the host's height down), growing to
// `big` px, in `go`, as the scrim fades in (`scrim`); the strip of lamps
// fades in from `strip` for `stripMs`, `below` px under the box; the first
// lamp lights at `lamps`, each next one `lampGap` later, and today's
// flares `flare` after it lights (`flareScale` for `flareMs`, an amber ring
// `ring` px out); the box shakes from `shake` for `shakeMs` (`shakes` times
// ±`shakeDeg`); its lid bursts off at `burst` (`lid` px up, turning
// `lidTurn` degrees; `sparks` sparks `spark` px out; the glow); the gift
// rises at `rise` for `riseMs`, `above` px over the box, hangs, and flies
// at `fly` for `flyMs` (gears: `cog` px cogs, one `cogStagger` after the
// other, the last landing by `fly` + `cogSpread` + `flyMs`; a bulb `bulb`
// px, a decoration `decor` px, landing at `landScale`; the target pops to
// `pop` for `popMs`); the strip goes from `stripOut` for `stripOutMs`; the
// box flies back to its spot from `back` for `backMs`, its lid open, dimmed
// to `dim`, and the scrim fades out with it; `length` in all. A tap on a
// box not ready rattles it (`rattle`: ±`deg` degrees `times` times in `ms`)
// with two knocks `knock` ms apart; a ready box rocks every `rock` ms
// (game.css day-rock).
export const DAY_BOX = {
    size: 56,
    big: 120,
    middle: 0.4,
    scrim: 200,
    go: 400,
    strip: 250,
    stripMs: 150,
    below: 16,
    lamps: 420,
    lampGap: 70,
    flare: 60,
    flareMs: 240,
    flareScale: 1.6,
    ring: 16,
    shake: 1150,
    shakeMs: 200,
    shakes: 4,
    shakeDeg: 3,
    burst: 1350,
    lid: 72,
    lidTurn: -24,
    sparks: 8,
    spark: 72,
    rise: 1400,
    riseMs: 300,
    above: 56,
    fly: 1900,
    flyMs: 400,
    cog: 22,
    cogGap: 50,
    cogSpread: 300,
    bulb: 40,
    decor: 64,
    landScale: 0.5,
    pop: 1.15,
    popMs: 260,
    stripOut: 1900,
    stripOutMs: 200,
    back: 2200,
    backMs: 400,
    dim: 0.6,
    length: 2600,
    rattle: { deg: 4, times: 2, ms: 300 },
    knock: 150,
    rock: 3000,
};

// The lamps on the strip: one per day of the week (daily.js BOX.week).
export const LAMPS = BOX.week;

// --- The pure part ---

// Day `n` of a streak's place in its week (pure): 1 to BOX.week, (n - 1)
// mod week + 1; the lamps the strip lights. Anything under 1 counts as 1.
export function weekPlace(n) {
    const day = Number.isInteger(n) && n >= 1 ? n : 1;
    return ((day - 1) % BOX.week) + 1;
}

// When lamp `i` (0 the first) lights, ms from the tap.
export function lampAt(i) {
    return DAY_BOX.lamps + i * DAY_BOX.lampGap;
}

// When today's lamp flares on day `n` of a streak, ms from the tap: its
// lamp (the last one lit) `flare` after it lights.
export function flareAt(n) {
    return lampAt(weekPlace(n) - 1) + DAY_BOX.flare;
}

// The box's look on `today` (pure): { state, week }: daily.js boxState
// ('waiting', 'ready', 'opened') and whether it is the week's box (trimmed
// in amber bands with a star: a ready or opened box on a day of the streak,
// its `streak`, that is a multiple of BOX.week; the next day's box, waiting,
// is plain).
export function boxLook(record, today) {
    const r = cleanDay(record);
    const state = boxState(r, today);
    return { state, week: state !== 'waiting' && r.streak > 0 && r.streak % BOX.week === 0 };
}

// Where the gift flies (pure): the id of the element it lands in, the
// header's gear counter for gears, the player's picture button for a spare
// bulb, the lab button for a decoration; null for anything else.
const TARGETS = { gears: 'theme-gears', bulb: 'player-btn', decor: 'lab-btn' };
export function giftTarget(gift) {
    return gift && Object.prototype.hasOwnProperty.call(TARGETS, gift.kind) ? TARGETS[gift.kind] : null;
}

// Ms between two of `n` cogs setting off (pure): `cogGap`, closer for many,
// so the last one sets off at most `cogSpread` after the first.
export function cogStagger(n) {
    return n > 1 ? Math.min(DAY_BOX.cogGap, DAY_BOX.cogSpread / (n - 1)) : 0;
}

// The gift's pieces (pure): the cogs of a gift of gears (`n`), else one.
function piecesOf(gift) {
    if (gift && gift.kind === 'gears') return Number.isInteger(gift.n) && gift.n > 0 ? gift.n : 0;
    return giftTarget(gift) ? 1 : 0;
}

// When each piece of the gift lands in its target, ms from the tap (pure):
// a cog `cogStagger` after the one before, each `flyMs` after it sets off.
export function giftLands(gift) {
    const n = piecesOf(gift);
    const step = gift && gift.kind === 'gears' ? cogStagger(n) : 0;
    return Array.from({ length: n }, (_, i) => Math.round(DAY_BOX.fly + i * step + DAY_BOX.flyMs));
}

// Where `n` cogs hang over the box (pure), [{ x, y }] px from the gift's
// centre: rows of at most 6, 16 px apart, 14 px between rows, each row
// and the rows centred on it.
export function cogSpots(n) {
    const per = 6;
    const rows = Math.ceil(Math.max(0, n) / per);
    const out = [];
    for (let i = 0; i < n; i++) {
        const row = Math.floor(i / per);
        const inRow = Math.min(per, n - row * per);
        const col = i - row * per;
        out.push({ x: (col - (inRow - 1) / 2) * 16, y: (row - (rows - 1) / 2) * 14 });
    }
    return out;
}

// What the gift's landing sounds as (DAY_SFX): a clink per cog, the
// power-up for a bulb, the sparkle for a decoration.
const LANDS = { gears: 'clink', bulb: 'powerup', decor: 'sparkle' };

const sec = (ms) => Math.round(ms) / 1000;

// The opening's sounds (pure; audio.js daySound's schedule, seconds from
// the tap), on day `n` of a streak: a ping as each lamp lights (`i`, a step
// higher each; the seventh lamp's the chord), the burst as the lid bursts
// off, and the gift's landing sounds (LANDS) as each piece lands. Under
// reduced motion the same.
export function daySounds(gift, n) {
    const lit = weekPlace(n);
    const out = [];
    for (let i = 0; i < lit; i++) out.push(i === LAMPS - 1 ? ['chord', sec(lampAt(i))] : ['ping', sec(lampAt(i)), i]);
    out.push(['burst', sec(DAY_BOX.burst)]);
    const land = gift ? LANDS[gift.kind] : null;
    if (land) for (const at of giftLands(gift)) out.push([land, sec(at)]);
    return out;
}

// A tap on a box not ready (pure; daySound's schedule): two knocks.
export function knockSounds() {
    return [['knock', 0], ['knock', sec(DAY_BOX.knock)]];
}

// The run of the opening that plays now (pure): state.dayGift's on the
// theme screen, else null.
export function dayRun(state) {
    return state && state.screen === 'theme' && state.dayGift ? state.dayGift.run : null;
}

// --- The drawing ---

const VIEW = 'viewBox="0 0 56 56" aria-hidden="true"';

// A five-pointed star's path, centred on (cx, cy), `R` its points' radius
// and `r` its notches'.
function star(cx, cy, R, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const d = i % 2 ? r : R;
        pts.push(`${(cx + Math.cos(a) * d).toFixed(2)} ${(cy + Math.sin(a) * d).toFixed(2)}`);
    }
    return `M${pts.join('L')}Z`;
}

// The box, drawn in code in three layers over each other (one 56-unit
// square each): `db-back`, its lid standing open behind it (an opened box);
// `db-body`, the box of the bench's wood with its seam, grain, brass corner
// brackets and rivets, its dark inside along the top (`db-hole`, an open
// box), the week's amber bands (`db-band`), and the brass latch on its
// front with its round lamp (`db-lamp`, its glow `db-glow` and shine
// `db-shine`); `db-lid`, its lid on, a plank with brass corner caps and
// rivets, the latch's brass tongue and the week's bands and star
// (`db-star`). The crate's classes (cr-*, crate.js), restyled for its size
// by game.css (`.crate.day-crate`).
const BACK = `<svg class="db-back" ${VIEW}>`
    + '<path class="cr-wood" d="M7 23L3 7h50l-4 16z"/>'
    + '<path class="cr-grain" d="M9 12h9M37 17h9"/>'
    + '<path class="db-band" d="M13.7 7h4.8L20 23h-4zM37.5 7h4.8L40 23h-4z"/>'
    + `<path class="db-star" d="${star(28, 14.5, 4, 1.8)}"/>`
    + '</svg>';
const BODY = `<svg class="db-body" ${VIEW}>`
    + '<rect class="cr-wood" x="5" y="22" width="46" height="29" rx="4"/>'
    + '<rect class="cr-hole db-hole" x="8" y="22.8" width="40" height="5" rx="1.5"/>'
    + '<path class="cr-seam" d="M6 37h15M35 37h15"/>'
    + '<path class="cr-grain" d="M8 31h6M42 30h6M8 44h6M42 44h5"/>'
    + '<path class="db-band" d="M16 22h4v29h-4zM36 22h4v29h-4z"/>'
    + '<path class="cr-bracket" d="M5 42v5a4 4 0 0 0 4 4h6v-4H9v-5zM51 42v5a4 4 0 0 1-4 4h-6v-4h6v-5z"/>'
    + '<circle class="cr-rivet" cx="8.6" cy="47.4" r="1.2"/><circle class="cr-rivet" cx="47.4" cy="47.4" r="1.2"/>'
    + '<rect class="cr-bracket" x="21" y="26" width="14" height="17" rx="3"/>'
    + '<circle class="db-glow" cx="28" cy="34.5" r="6.5"/>'
    + '<circle class="db-socket" cx="28" cy="34.5" r="5"/>'
    + '<circle class="db-lamp" cx="28" cy="34.5" r="3.8"/>'
    + '<circle class="db-shine" cx="26.7" cy="33.2" r="1.1"/>'
    + '</svg>';
const LID = `<svg class="db-lid" ${VIEW}>`
    + '<rect class="cr-wood" x="3" y="11" width="50" height="13" rx="3.5"/>'
    + '<path class="cr-grain" d="M11 15h4M41 20h4"/>'
    + '<path class="db-band" d="M16 11h4v13h-4zM36 11h4v13h-4z"/>'
    + '<path class="cr-bracket" d="M3 14.5a3.5 3.5 0 0 1 3.5-3.5H10v13H6.5A3.5 3.5 0 0 1 3 20.5zM53 14.5a3.5 3.5 0 0 0-3.5-3.5H46v13h3.5a3.5 3.5 0 0 0 3.5-3.5z"/>'
    + '<circle class="cr-rivet" cx="6.6" cy="17.5" r="1.2"/><circle class="cr-rivet" cx="49.4" cy="17.5" r="1.2"/>'
    + `<path class="db-star" d="${star(28, 16.6, 4, 1.8)}"/>`
    + '<rect class="cr-bracket" x="25.5" y="21.5" width="5" height="7" rx="1.5"/>'
    + '</svg>';

// A new box drawing: `.crate.day-crate` holding the three layers.
function boxEl() {
    const el = document.createElement('span');
    el.className = 'crate day-crate';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = BACK + BODY + LID;
    return el;
}

// The box's look on its drawing `el`: classes only (game.css).
function setLook(el, look) {
    el.classList.toggle('is-waiting', look.state === 'waiting');
    el.classList.toggle('is-ready', look.state === 'ready');
    el.classList.toggle('is-opened', look.state === 'opened');
    el.classList.toggle('is-week', !!look.week);
}

// --- Render ---

// DOM cache: the box drawn in #day-box ({ btn, rock, crate }: its halo,
// the glow round a ready box, the rocking layer and the drawing), made
// once; never read to decide anything.
let built = null;

// Render cache: what it last rendered (the run playing, or null, and its
// start, performance.now() ms; state.dayKnocks; state.gears). Not game
// state; nothing else reads it.
let last = null;

function reducedMotion() {
    try {
        return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function nowMs() {
    return globalThis.performance && performance.now ? performance.now() : Date.now();
}

function make(tag, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    return el;
}

function build(btn) {
    if (built && built.btn === btn) return built;
    btn.innerHTML = '';
    const halo = make('span', 'db-halo');
    const rock = make('span', 'db-rock');
    const crate = boxEl();
    rock.appendChild(crate);
    btn.appendChild(halo);
    btn.appendChild(rock);
    built = { btn, rock, crate };
    return built;
}

const px = (x, y) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

// The centre of element `id` (its first child for the gear counter: the
// cog) in `host`'s own box, or null.
function centreOf(id, host) {
    const el = document.getElementById(id);
    const at = id === 'theme-gears' && el && el.firstElementChild ? el.firstElementChild : el;
    if (!at) return null;
    const r = at.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2 };
}

// The opening of `gift` (day `n` of the streak) in `host` (#day-gift),
// from the tap; `from` the box's spot (#day-box), `gears` [before, after]
// the header's count.
function play(host, btn, gift, n, week, gears) {
    host.innerHTML = '';
    host.hidden = false;
    const c = DAY_BOX;
    const still = reducedMotion();
    const W = host.clientWidth || 360;
    const H = host.clientHeight || 740;
    const o = (ms) => Math.min(1, Math.max(0, ms / c.length));
    const run = (el, frames, opts = {}) => el.animate(frames, { duration: c.length, fill: 'both', id: 'day-gift', ...opts });
    const h = host.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const sx = b.width ? b.left - h.left + b.width / 2 : W - 46;
    const sy = b.width ? b.top - h.top + b.height / 2 : 98;
    const cx = W / 2;
    const cy = Math.round(H * c.middle);
    const s0 = c.size / c.big;
    const half = c.big / 2;
    const u = c.big / 56;
    const lidTop = cy - half + 11 * u;
    const holeY = cy - half + 25 * u;
    const stripY = cy - half + 51 * u + c.below;
    const giftY = lidTop - c.above;

    const scrim = make('div', 'day-scrim');
    host.appendChild(scrim);
    run(scrim, [{ opacity: 0 }, { opacity: 1, offset: o(c.scrim) }, { opacity: 1, offset: o(c.back) },
        { opacity: 0, offset: o(c.back + 300) }, { opacity: 0 }]);

    const glow = make('div', 'day-glow');
    host.appendChild(glow);

    // the strip of lamps under the box
    const strip = make('div', 'day-strip');
    const lit = weekPlace(n);
    const lamps = [];
    for (let i = 0; i < LAMPS; i++) {
        const lamp = make('span', i === LAMPS - 1 ? 'day-lamp is-week' : 'day-lamp');
        const on = make('span', 'day-lamp-lit');
        if (i === LAMPS - 1) {
            lamp.insertAdjacentHTML('beforeend', `<svg class="day-lamp-star" viewBox="0 0 20 20" aria-hidden="true"><path d="${star(10, 10.6, 6.4, 2.8)}"/></svg>`);
            on.insertAdjacentHTML('beforeend', `<svg class="day-lamp-star" viewBox="0 0 20 20" aria-hidden="true"><path d="${star(10, 10.6, 6.4, 2.8)}"/></svg>`);
        }
        lamp.appendChild(on);
        strip.appendChild(lamp);
        lamps.push({ lamp, on });
    }
    host.appendChild(strip);
    strip.style.transform = `translate(-50%, 0) ${px(cx, stripY)}`;
    strip.style.left = '0';
    run(strip, [{ opacity: 0 }, { opacity: 0, offset: o(c.strip) }, { opacity: 1, offset: o(c.strip + c.stripMs) },
        { opacity: 1, offset: o(c.stripOut) }, { opacity: 0, offset: o(c.stripOut + c.stripOutMs) }, { opacity: 0 }]);
    lamps.forEach(({ on }, i) => {
        if (i >= lit) return;
        run(on, [{ opacity: 0 }, { opacity: 0, offset: o(lampAt(i)) }, { opacity: 1, offset: o(lampAt(i) + 60) }, { opacity: 1 }]);
    });
    // today's lamp flares: it swells and an amber ring goes out from it
    const today = lamps[lit - 1];
    const ring = make('span', 'day-ring');
    today.lamp.appendChild(ring);
    const f = flareAt(n);
    run(ring, still
        ? [{ opacity: 0 }, { opacity: 0, offset: o(f) }, { opacity: 1, offset: o(f + 80) }, { opacity: 0, offset: o(f + c.flareMs) }, { opacity: 0 }]
        : [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 0, transform: 'scale(0.6)', offset: o(f) },
            { opacity: 1, transform: 'scale(1)', offset: o(f + 60) },
            { opacity: 0, transform: `scale(${(1 + (2 * c.ring) / 20).toFixed(2)})`, offset: o(f + c.flareMs) }, { opacity: 0 }]);
    if (!still) {
        run(today.lamp, [{ transform: 'none' }, { transform: 'none', offset: o(f) },
            { transform: `scale(${c.flareScale})`, offset: o(f + c.flareMs * 0.4), easing: 'ease-in-out' },
            { transform: 'none', offset: o(f + c.flareMs) }, { transform: 'none' }]);
    }

    // the box: a copy of the drawing, ready, flying to the middle
    const box = make('div', 'day-fly-box');
    const crate = boxEl();
    setLook(crate, { state: 'ready', week });
    box.appendChild(crate);
    host.appendChild(box);
    const lid = crate.querySelector('.db-lid');
    const hole = crate.querySelector('.db-hole');
    const back = crate.querySelector('.db-back');
    const lamp = crate.querySelector('.db-lamp');
    const glowDot = crate.querySelector('.db-glow');
    const at = (x, y, s, r = 0) => `${px(x - half, y - half)} scale(${s.toFixed(3)})${r ? ` rotate(${r}deg)` : ''}`;
    if (still) {
        box.style.transform = at(cx, cy, 1);
        run(box, [{ opacity: 0 }, { opacity: 1, offset: o(c.go) }, { opacity: 1, offset: o(c.back) },
            { opacity: 0, offset: o(c.back + c.backMs) }, { opacity: 0 }]);
    } else {
        const shakes = [];
        for (let i = 0; i < c.shakes; i++) {
            shakes.push({ transform: at(cx, cy, 1, i % 2 ? c.shakeDeg : -c.shakeDeg), offset: o(c.shake + ((i + 0.5) * c.shakeMs) / c.shakes) });
        }
        run(box, [
            { transform: at(sx, sy, s0), opacity: 1, offset: 0, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
            { transform: at(cx, cy, 1), offset: o(c.go) },
            { transform: at(cx, cy, 1), offset: o(c.shake) },
            ...shakes,
            { transform: at(cx, cy, 1), offset: o(c.shake + c.shakeMs) },
            { transform: at(cx, cy, 1), offset: o(c.burst) },
            { transform: `${px(cx - half, cy - half)} scale(1.05, 0.95)`, offset: o(c.burst + 80) },
            { transform: at(cx, cy, 1), opacity: 1, offset: o(c.burst + 200) },
            { transform: at(cx, cy, 1), opacity: 1, offset: o(c.back), easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
            { transform: at(sx, sy, s0), opacity: c.dim, offset: o(c.back + c.backMs) },
            { transform: at(sx, sy, s0), opacity: c.dim, offset: 1 },
        ]);
    }
    // the lid off with the burst; the box's inside shows; its lamp goes
    // dark; back in its spot its lid stands open behind it
    run(lid, still
        ? [{ opacity: 1 }, { opacity: 1, offset: o(c.burst) }, { opacity: 0, offset: o(c.burst + 200) }, { opacity: 0 }]
        : [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: o(c.shake) },
            { transform: 'translateY(-1.5px)', offset: o(c.shake + c.shakeMs / 2) },
            { transform: 'none', opacity: 1, offset: o(c.burst), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
            { transform: `translate(${(c.lid * 0.35).toFixed(1)}px, -${c.lid}px) rotate(${c.lidTurn}deg)`, opacity: 0, offset: o(c.burst + 420) },
            { transform: `translate(${(c.lid * 0.35).toFixed(1)}px, -${c.lid}px) rotate(${c.lidTurn}deg)`, opacity: 0 }]);
    run(hole, [{ opacity: 0 }, { opacity: 0, offset: o(c.burst) }, { opacity: 1, offset: o(c.burst + 60) }, { opacity: 1 }]);
    run(back, [{ opacity: 0 }, { opacity: 0, offset: o(c.back) }, { opacity: 1, offset: o(c.back + c.backMs) }, { opacity: 1 }]);
    for (const el of [lamp, glowDot]) {
        run(el, [{ opacity: 1 }, { opacity: 1, offset: o(c.burst) }, { opacity: 0, offset: o(c.burst + 150) }, { opacity: 0 }]);
    }

    // the burst's glow and sparks over the box's top
    glow.style.transform = px(cx - 75, lidTop - 75);
    run(glow, still
        ? [{ opacity: 0 }, { opacity: 0, offset: o(c.burst) }, { opacity: 0.8, offset: o(c.burst + 160) }, { opacity: 0, offset: o(c.fly + 200) }, { opacity: 0 }]
        : [{ opacity: 0, transform: `${px(cx - 75, lidTop - 75)} scale(0.5)` },
            { opacity: 0, transform: `${px(cx - 75, lidTop - 75)} scale(0.5)`, offset: o(c.burst) },
            { opacity: 1, transform: `${px(cx - 75, lidTop - 75)} scale(1.1)`, offset: o(c.burst + 160), easing: 'ease-out' },
            { opacity: 0.6, transform: `${px(cx - 75, lidTop - 75)} scale(1)`, offset: o(c.fly) },
            { opacity: 0, transform: `${px(cx - 75, lidTop - 75)} scale(0.8)`, offset: o(c.back) }, { opacity: 0 }]);
    if (!still) {
        for (let i = 0; i < c.sparks; i++) {
            const a = (i / c.sparks) * 2 * Math.PI - Math.PI / 2;
            const spark = make('span', i % 2 ? 'day-spark is-teal' : 'day-spark');
            const x0 = cx - 5;
            const y0 = lidTop;
            const r = c.spark * (i % 2 ? 0.75 : 1);
            host.appendChild(spark);
            run(spark, [
                { transform: `${px(x0, y0)} scale(0.3)`, opacity: 0 },
                { transform: `${px(x0, y0)} scale(0.3)`, opacity: 0, offset: o(c.burst) },
                { transform: `${px(x0, y0)} scale(1)`, opacity: 1, offset: o(c.burst + 40), easing: 'ease-out' },
                { transform: `${px(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.8)} scale(0.5)`, opacity: 0, offset: o(c.burst + 460) },
                { transform: `${px(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.8)} scale(0.5)`, opacity: 0 },
            ]);
        }
    }

    // the gift: out of the box, a hang, then into its target
    const target = centreOf(giftTarget(gift), host) || { x: cx, y: 0 };
    const lands = giftLands(gift);
    const pieces = [];
    if (gift && gift.kind === 'gears') {
        cogSpots(lands.length).forEach((spot) => {
            const piece = make('span', 'day-cog');
            piece.appendChild(cog());
            pieces.push({ el: piece, size: c.cog, x: cx + spot.x, y: giftY + spot.y, end: 0.8, turn: 300 });
        });
    } else if (gift && gift.kind === 'bulb') {
        pieces.push({ el: make('span', 'bulb day-bulb'), size: c.bulb, x: cx, y: giftY, end: c.landScale, turn: 0 });
    } else if (gift && gift.kind === 'decor') {
        const piece = make('span', 'day-decor');
        piece.innerHTML = decorSvg(gift.id);
        pieces.push({ el: piece, size: c.decor, x: cx, y: giftY, end: c.landScale, turn: 0 });
    }
    pieces.forEach((p, i) => {
        const set = lands[i] - c.flyMs;
        const hs = p.size / 2;
        p.el.style.width = `${p.size}px`;
        p.el.style.height = `${p.size}px`;
        host.appendChild(p.el);
        const spot = (x, y, s, r = 0) => `${px(x - hs, y - hs)} scale(${s})${r ? ` rotate(${r}deg)` : ''}`;
        if (still) {
            p.el.style.transform = spot(p.x, p.y, 1);
            run(p.el, [{ opacity: 0 }, { opacity: 0, offset: o(c.rise) }, { opacity: 1, offset: o(c.rise + c.riseMs) },
                { opacity: 1, offset: o(set) }, { opacity: 0, offset: o(lands[i]) }, { opacity: 0 }]);
            return;
        }
        run(p.el, [
            { transform: spot(cx, holeY, 0.4), opacity: 0 },
            { transform: spot(cx, holeY, 0.4), opacity: 0, offset: o(c.rise) },
            { transform: spot(p.x, p.y - 8, 1.08), opacity: 1, offset: o(c.rise + c.riseMs * 0.7), easing: 'ease-out' },
            { transform: spot(p.x, p.y, 1), opacity: 1, offset: o(c.rise + c.riseMs), easing: 'ease-in-out' },
            { transform: spot(p.x, p.y - 4, 1), opacity: 1, offset: o((c.rise + c.riseMs + set) / 2), easing: 'ease-in-out' },
            { transform: spot(p.x, p.y, 1), opacity: 1, offset: o(set), easing: 'cubic-bezier(0.5, 0, 0.75, 0.6)' },
            { transform: spot(target.x, target.y, p.end, p.turn), opacity: 1, offset: o(lands[i]) },
            { transform: spot(target.x, target.y, p.end, p.turn), opacity: 0, offset: o(lands[i] + 1) },
            { transform: spot(target.x, target.y, p.end, p.turn), opacity: 0 },
        ]);
    });

    // as each piece lands: the counter's count steps up (a flip), or its
    // target pops; a clock in the host tells when (a Web Animation that
    // changes nothing, run for its finish; cancelled with the host's)
    const clock = make('span', 'day-clock');
    host.appendChild(clock);
    const counter = document.getElementById('theme-gears');
    if (gift && gift.kind === 'gears' && counter) {
        const [from, to] = gears;
        const hold = Number.isSafeInteger(from) && from >= 0 ? from : to;
        const ticks = gearTicks(hold, to, lands.length);
        let shown = countText(hold);
        showCount(counter, shown);
        lands.forEach((ms, i) => {
            const tick = clock.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms, id: 'day-gift' });
            tick.onfinish = () => {
                const text = countText(ticks[i]);
                if (still) showCount(counter, text);
                else flipUp(counter, shown, text);
                shown = text;
            };
        });
    } else if (!still && lands.length) {
        const el = document.getElementById(giftTarget(gift));
        if (el) {
            el.animate([{ transform: 'none' }, { transform: `scale(${c.pop})`, offset: 0.4 }, { transform: 'none' }],
                { duration: c.popMs, delay: lands[0], easing: 'ease-out', id: 'day-pop' });
        }
    }
    daySound(daySounds(gift, n));
}

// The opening ended (its time, a tap, the screen left): what it built goes,
// the box shows its look again, the header's counter its count in state
// (`gears`), a target's pop stops; `cut` (before its time): its sounds
// stop too.
function settle(host, gears, cut) {
    for (const a of host.getAnimations ? host.getAnimations({ subtree: true }) : []) a.cancel();
    host.innerHTML = '';
    host.hidden = true;
    for (const id of ['player-btn', 'lab-btn']) {
        const el = document.getElementById(id);
        if (el && el.getAnimations) for (const a of el.getAnimations()) if (a.id === 'day-pop') a.cancel();
    }
    const counter = document.getElementById('theme-gears');
    if (counter && counter.firstElementChild && globalThis.gsap) {
        const parts = [counter.firstElementChild, ...Array.from(counter.lastElementChild.children)];
        gsap.killTweensOf(parts);
        gsap.set(parts, { clearProps: 'transform,transformOrigin' });
    }
    if (counter) showCount(counter, countText(gears));
    if (cut) stopDaySound();
}

// A tap on a box not ready: it rattles (±deg, `times` times) about its
// bottom middle; reduced motion: still. The knocks either way.
function rattle(crate) {
    const r = DAY_BOX.rattle;
    if (!reducedMotion() && crate.animate) {
        const frames = [{ transform: 'none' }];
        for (let i = 0; i < r.times; i++) {
            frames.push({ transform: `rotate(${-r.deg}deg)` }, { transform: `rotate(${r.deg}deg)` });
        }
        frames.push({ transform: 'none' });
        crate.animate(frames, { duration: r.ms, easing: 'ease-in-out', id: 'day-rattle' });
    }
    daySound(knockSounds());
}

// The subscriber: the box's look on every render (`now` the time, a test
// passes its own), and a transition played once: a new run of the opening
// (state.dayGift), its end, one more tap on a box not ready.
export function renderDayBox(state, now = new Date()) {
    const btn = document.getElementById('day-box');
    const host = document.getElementById('day-gift');
    if (!btn || !host) return;
    const d = build(btn);
    const look = boxLook(state.daily, dayOf(now));
    setLook(d.crate, look);
    btn.classList.toggle('is-ready', look.state === 'ready');
    btn.classList.toggle('is-opened', look.state === 'opened');
    btn.disabled = look.state === 'opened';
    const run = dayRun(state);
    btn.classList.toggle('is-away', run !== null);
    const knocks = state.dayKnocks || 0;
    // the first render: nothing before it to tell a transition from
    const prev = last || { run: null, at: 0, knocks, gears: state.gears };
    last = { run, at: prev.at, knocks, gears: state.gears };
    // the opening ended: at its time (main.js), or cut (a tap, the screen
    // left) before it
    if (prev.run !== null && prev.run !== run) settle(host, state.gears, nowMs() - prev.at < DAY_BOX.length);
    if (run !== null && prev.run !== run) {
        const gift = state.dayGift.gift;
        last.at = nowMs();
        // the header's count before the gift's gears (the last render's)
        const before = gift && gift.kind === 'gears' && Number.isSafeInteger(prev.gears) ? prev.gears : null;
        play(host, btn, gift, cleanDay(state.daily).streak, look.week, [before, state.gears]);
        return;
    }
    if (knocks > prev.knocks && state.screen === 'theme' && look.state === 'waiting' && run === null) rattle(d.crate);
}
