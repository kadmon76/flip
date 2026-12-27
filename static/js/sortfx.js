// sortfx.js — the sorting bins' feel (BACKLOG B-258, M8c; PROGRESSION.md
// "Games"; its bins and card are drawn by sortview.js, its rules are in
// sort.js). The only place the sorting bins' one-shot motion starts. A
// state subscriber after sortview.js: it compares the round's sorting word
// with what it last rendered (its render cache, `last`) and plays a
// transition once; a re-render in the same state does nothing. It never
// mutates state. Web Animations only. What flies is a copy of the card
// (class `sort-temp sort-fly`), so GSAP's Draggable keeps the card on the
// rail to itself (it never sees a Web Animation's translate or scale); the
// card on the rail, or the card standing in its bin, is hidden (opacity)
// until its copy lands there, so the render of state is what stays.
//   - a new card: it slides in along the rail from its right end and
//     settles with a small bump
//   - a right drop: the card goes to the bin's mouth (an arc on a tap on a
//     bin; a short glide from where a drag let it go) and drops into the
//     bin; as it lands the bin squashes, its lamp lights teal, six cream
//     specks of dust puff from its lip and the cards already in it jostle
//     back
//   - a wrong drop: the card goes to that bin's mouth, dips into it and
//     springs out on an arc back to its place on the rail; the bin rattles
//     and its lamp flashes red twice (then stays red, sortview.js)
//   - the reveal (the word's third miss, or the round's last bulb, on a
//     wrong drop): the wrong drop's dip and spring back, then the card
//     lifts by itself, glows amber and flies on an arc into the right bin,
//     dropping in as on a right drop, its lamp amber
// A lamp stays dark until the card reaches its bin (the render lit it
// already: a filter holds it), so its light reads as the card's doing.
// His hint (the right bin's label and lamp glowing amber) is a CSS loop
// (game.css sort-hint), its period SORTFX.hint, set here. The TV's tune-in
// at the answer is tv.js's.
// Reduced motion: fades only (the card fades out where it is and in at its
// bin; a new card fades in on the rail; a wrong drop dims the card and
// brings it back); the lamps' light and flashes stay (lights), the hint's
// glow is steady (game.css). No arc, bump, squash, rattle, dust or jostle.
// What it adds to the scene (the card's copy, the dust; class `sort-temp`)
// goes when its motion ends or the word changes, and while one is in the
// scene game.css clips the play screen, so nothing in flight can make the
// page scroll; the lamps' lights (`sort-glint`, in their bin's column) go
// when theirs ends. Its sounds (audio.js sortSound) play from the same
// plan, under reduced motion too; nothing here reads the mute: without
// sound every outcome still shows (the teal lamp and the TV coming on, the
// red lamp, the card springing back and the bulb, the amber glow, the card
// flying by itself).

import { SORTVIEW, cardFit, inBinScale, stackTransform } from './sortview.js';
import { sortSound, stopSortSound } from './audio.js';

// The numbers (ms, px, degrees; starting values the human tunes, DECISIONS
// 2026-12-23):
//   slide    a new card: from the rail's right end to its place in `ms`,
//            ease-out, past it by `bump` px, then back in `settle`
//   glide    a drag let go over a bin's column: to the bin's mouth
//   fly      a tap on a bin: an arc to its mouth, its top `arc` px over
//            the line between the two (ease-in-out)
//   drop     from the mouth into the bin, `fall` px down, ease-in
//   squash   the bin as the card lands: `to` tall and `wide` wide, and back
//   lamp     the lamp's light coming on as the card lands: a flare round it
//            `grow` times its size, gone in `ms`
//   dust     `count` cream specks puffing from the bin's lip
//   jostle   the cards already in the bin, from their spot to the one
//            further back, with a little overshoot
//   dip      a wrong drop: from the mouth into the bin, ease-in
//   spring   then out on an arc back to the rail, back.out(`back`), the
//            arc's top `arc` px over its line
//   rattle   the wrong bin: ±`deg` degrees `times` times in `ms`
//   flash    the wrong bin's lamp: red `times` times in `ms`
//   lift     the reveal: the card rises `px` px off the rail to `scale`,
//            glowing amber
//   reveal   then flies on an arc into the right bin (ease-in-out)
//   hint     the hint's amber glow pulse (the dome's ready glow's)
//   fade     a fade under reduced motion
//   frame    the copy's keyframes are baked this often (its path and its
//            eases), so its arc, its eases and the lip it sinks under stay
//            in step
export const SORTFX = {
    slide: { ms: 300, bump: 4, settle: 120 },
    glide: { ms: 120 },
    fly: { ms: 300, arc: 36 },
    drop: { ms: 200, fall: 26 },
    squash: { ms: 160, to: 0.94, wide: 1.03 },
    lamp: { ms: 600, grow: 1.8 },
    dust: { count: 6, ms: 420, rise: [10, 16], out: [6, 10, 14] },
    jostle: { ms: 240, ease: 'cubic-bezier(0.3, 1.4, 0.6, 1)' },
    dip: { ms: 120 },
    spring: { ms: 400, back: 1.4, arc: 30 },
    rattle: { deg: 4, times: 2, ms: 300 },
    flash: { times: 2, ms: 400 },
    lift: { ms: 200, px: 14, scale: 1.08 },
    reveal: { ms: 400, arc: 48 },
    hint: { ms: 1200 },
    fade: 200,
    frame: 1000 / 60,
};

const F = SORTFX;

// The eases the copy's path is baked with (pure; u from 0 to 1): CSS's
// ease-out, ease-in and ease-in-out as quadratics, and GSAP's back.out(s)
// (its own formula: past 1, then back).
export const EASES = {
    linear: (u) => u,
    out: (u) => 1 - (1 - u) * (1 - u),
    in: (u) => u * u,
    inOut: (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)),
    back: (u, s = F.spring.back) => {
        const v = u - 1;
        return v * v * ((s + 1) * v + s) + 1;
    },
};

// --- The pure part (no DOM) ---

// What the motion reads of `state`: null unless a sorting word is on the
// play screen; else its round, its key (the round, the word's place, its
// card), the word, its theme (its bin), the bin its card is in (null on
// the rail), its status, how many wrong drops it has had and the last
// one's bin, and whether its hint glows.
export function fxView(state) {
    if (!state || state.screen !== 'play' || !state.round || state.round.game !== 'sort') return null;
    const c = state.current;
    if (!c || !c.word || !c.sort) return null;
    const tried = Array.isArray(c.tried) ? c.tried : [];
    return {
        round: state.roundsStarted,
        key: `${state.roundsStarted}:${state.round.index}:${c.card}`,
        word: c.word,
        theme: c.theme,
        bin: c.bin === undefined ? null : c.bin,
        status: c.status,
        tried: tried.length,
        last: tried.length ? tried[tried.length - 1] : null,
        hint: !!c.hint,
    };
}

// The fields whose change is a transition (the rest follow from them).
const SAME = ['round', 'key', 'bin', 'status', 'tried', 'hint'];

// The motion and sounds from view `prev` to `now` (fxView): { steps,
// sounds, length }. `dragged`: the card was let go away from its place on
// the rail (a drag, not a tap on a bin); `reduced`: fades only. `steps`,
// each { kind, at, ms, ... } (ms from now):
//   fly         the card's copy along `beats` ([{ at, point, bin, ease,
//               arc, clip, opacity }]: where it is at each time; `point`
//               'start' (where the card is now), 'rail' (its place),
//               'enter' (the rail's right end), 'bump' (just past its
//               place), 'lift' (over its place), 'mouth' or 'in' (bin
//               `bin`'s: over it, standing in it); `clip` a bin whose lip
//               it sinks under), `glow` (when its amber glow comes on, or
//               null)
//   holdCard    the card on the rail hidden (its copy is on its way)
//   fadeCard    the card on the rail fades in; dimCard: dims and back
//   holdBin     the card standing in bin `bin` hidden until `ms`, then
//               fading in over `fade`
//   lampHold    bin `bin`'s lamp held dark
//   light       its light coming on (`tone` 'teal' or 'amber'; `grow`)
//   flash       its lamp flashing red (`stay`: it stays red after)
//   rattle, squash, dust, jostle   bin `bin`'s
// `sounds`: audio.js sortSound's schedule ([name, seconds, ...args]);
// `length`: ms until the last step ends. Nothing on a re-render, on the
// hint, nor at the lock.
export function fxPlan(prev, now, { dragged = false, reduced = false } = {}) {
    const plan = { steps: [], sounds: [], length: 0 };
    if (!now) return plan;
    const step = (s) => plan.steps.push(s);
    const sound = (name, ms, ...args) => plan.sounds.push([name, Math.round(ms) / 1000, ...args]);
    const fresh = !prev || prev.round !== now.round || prev.key !== now.key;
    const wrong = !fresh && now.tried > prev.tried ? now.last : null;
    const into = !fresh && prev.bin === null && now.bin !== null ? now.bin : null;
    if (fresh) {
        if (now.bin === null) (reduced ? slideFaded : slideIn)(step, sound);
    } else if (wrong || into) {
        (reduced ? dropFaded : dropIn)(step, sound, { wrong, into, revealed: now.status === 'revealed', dragged });
    }
    plan.length = plan.steps.reduce((m, s) => Math.max(m, s.at + s.ms + (s.fade || 0)), 0);
    plan.sounds.sort((a, b) => a[1] - b[1]);
    return plan;
}

// A new card slides in from the rail's right end, past its place and back.
function slideIn(step, sound) {
    const s = F.slide;
    const beats = [{ at: 0, point: 'enter' }, { at: s.ms, point: 'bump', ease: 'out' }, { at: s.ms + s.settle, point: 'rail', ease: 'inOut' }];
    step({ kind: 'fly', at: 0, ms: s.ms + s.settle, beats, glow: null });
    step({ kind: 'holdCard', at: 0, ms: s.ms + s.settle });
    sound('slide', 0, s.ms / 1000);
}

// Reduced motion: it fades in on the rail.
function slideFaded(step, sound) {
    step({ kind: 'fadeCard', at: 0, ms: F.fade });
    sound('slide', 0, F.slide.ms / 1000);
}

// The card goes into a bin: a wrong one first (`wrong`: it dips in and
// springs back to the rail), then (`into`) the right one: on a right drop
// straight there; on the reveal it lifts off the rail, glowing, and flies
// there by itself. A drag's let-go glides to the first bin's mouth; a tap
// on a bin flies there on an arc.
function dropIn(step, sound, { wrong, into, revealed, dragged }) {
    let t = 0;
    let glow = null;
    const beats = [{ at: 0, point: 'start' }];
    const to = (ms, beat) => {
        t += ms;
        beats.push({ at: t, ...beat });
    };
    const reach = (bin) => {
        if (dragged && t === 0) to(F.glide.ms, { point: 'mouth', bin, ease: 'out' });
        else to(F.fly.ms, { point: 'mouth', bin, ease: 'inOut', arc: F.fly.arc });
    };
    if (wrong) {
        reach(wrong);
        to(F.dip.ms, { point: 'in', bin: wrong, ease: 'in', clip: wrong });
        const dip = t;
        to(F.spring.ms, { point: 'rail', ease: 'back', arc: F.spring.arc, clip: wrong });
        step({ kind: 'lampHold', bin: wrong, at: 0, ms: dip + F.flash.ms });
        step({ kind: 'flash', bin: wrong, at: dip, ms: F.flash.ms, stay: !into });
        step({ kind: 'rattle', bin: wrong, at: dip, ms: F.rattle.ms });
        sound('thunk', dip, 0.6);
        sound('tick', dip + 30);
        sound('boing', dip);
        if (!into) step({ kind: 'holdCard', at: 0, ms: t });
    }
    if (into) {
        if (revealed) {
            glow = t;
            to(F.lift.ms, { point: 'lift', ease: 'out' });
            sound('whirr', glow, (F.lift.ms + F.reveal.ms) / 1000);
            to(F.reveal.ms, { point: 'mouth', bin: into, ease: 'inOut', arc: F.reveal.arc });
        } else {
            reach(into);
        }
        to(F.drop.ms, { point: 'in', bin: into, ease: 'in', clip: into });
        const land = t;
        step({ kind: 'holdBin', bin: into, at: 0, ms: land, fade: 0 });
        step({ kind: 'lampHold', bin: into, at: 0, ms: land });
        step({ kind: 'light', bin: into, at: land, ms: F.lamp.ms, tone: revealed ? 'amber' : 'teal', grow: F.lamp.grow });
        step({ kind: 'squash', bin: into, at: land, ms: F.squash.ms });
        step({ kind: 'dust', bin: into, at: land, ms: F.dust.ms });
        step({ kind: 'jostle', bin: into, at: land, ms: F.jostle.ms });
        sound('thunk', land, 1);
        sound('tick', land + 30);
    }
    step({ kind: 'fly', at: 0, ms: t, beats, glow });
}

// Reduced motion: fades only, at their own times. A wrong drop dims the
// card on the rail and brings it back as its bin's lamp flashes red; a
// right one fades the card out where it is and in at its bin, the lamp
// lighting as it comes; the reveal, after the wrong drop's dim, glows the
// card amber, then fades it out and in at its bin.
function dropFaded(step, sound, { wrong, into, revealed }) {
    let t = 0;
    if (wrong) {
        step({ kind: 'lampHold', bin: wrong, at: 0, ms: F.flash.ms });
        step({ kind: 'flash', bin: wrong, at: 0, ms: F.flash.ms, stay: !into });
        sound('thunk', 0, 0.6);
        sound('tick', 30);
        sound('boing', 0);
        if (!into) step({ kind: 'dimCard', at: 0, ms: 2 * F.fade });
        t = 2 * F.fade;
    }
    if (into) {
        const beats = [{ at: 0, point: 'start' }];
        let glow = null;
        if (wrong) beats.push({ at: F.fade, point: 'start', opacity: 0.35 }, { at: t, point: 'start' });
        if (revealed) {
            glow = t;
            sound('whirr', t, (2 * F.fade) / 1000);
            t += F.fade;
            beats.push({ at: t, point: 'start' });
        }
        t += F.fade;
        beats.push({ at: t, point: 'start', opacity: 0 });
        step({ kind: 'fly', at: 0, ms: t, beats, glow });
        step({ kind: 'holdBin', bin: into, at: 0, ms: t, fade: F.fade });
        step({ kind: 'lampHold', bin: into, at: 0, ms: t });
        step({ kind: 'light', bin: into, at: t, ms: F.lamp.ms, tone: revealed ? 'amber' : 'teal', grow: 1 });
        sound('thunk', t, 1);
        sound('tick', t + 30);
    }
}

// The copy's keyframes along `beats` (pure), each beat resolved to a
// place on screen: { at (ms), x, y (its centre, px), k (its scale), ease,
// arc (px), lip (the y it sinks under, or null), opacity }. Baked every
// SORTFX.frame ms, so each segment keeps its own ease and its arc: at a
// segment's eased progress e, the line from the beat before plus an arc
// 4·arc·e·(1 − e) up; the scale follows e. Returns Web Animations
// keyframes with `offset`, `translate` (from the first beat), `scale`,
// `opacity` and `clipPath` (an inset whose bottom is the lip: what has
// sunk under it is hidden; nothing outside a sinking segment), for a copy
// `h` px tall whose box is centred on the first beat.
export function pathFrames(beats, h = SORTVIEW.card) {
    if (!Array.isArray(beats) || !beats.length) return [];
    const total = beats[beats.length - 1].at;
    const x0 = beats[0].x;
    const y0 = beats[0].y;
    const open = 'inset(-40px -40px -40px -40px)';
    const frame = (offset, x, y, k, opacity, lip) => {
        let clip = open;
        if (Number.isFinite(lip)) {
            const bottom = Math.max(-40, Math.min(h, h / 2 - (lip - y) / k));
            clip = `inset(-40px -40px ${bottom.toFixed(1)}px -40px)`;
        }
        return { offset: total > 0 ? Math.round(offset * 10000) / 10000 : 0, translate: `${(x - x0).toFixed(1)}px ${(y - y0).toFixed(1)}px`,
            scale: `${round3(k)}`, opacity: round3(opacity), clipPath: clip };
    };
    const op = (b) => (Number.isFinite(b.opacity) ? b.opacity : 1);
    const out = [frame(0, x0, y0, beats[0].k, op(beats[0]), beats[1] ? beats[1].lip : null)];
    for (let i = 1; i < beats.length; i++) {
        const a = beats[i - 1];
        const b = beats[i];
        const ease = EASES[b.ease] || EASES.linear;
        const n = Math.max(1, Math.ceil((b.at - a.at) / F.frame));
        for (let j = 1; j <= n; j++) {
            const u = j / n;
            const e = ease(u);
            const lift = b.arc ? 4 * b.arc * e * (1 - e) : 0;
            const x = a.x + (b.x - a.x) * e;
            const y = a.y + (b.y - a.y) * e - lift;
            const k = Math.max(0.05, a.k + (b.k - a.k) * e);
            const opacity = op(a) + (op(b) - op(a)) * u;
            // a beat's lip clips its own segment; the frame that ends it
            // also starts the next one, so it takes the lip of either
            const lip = Number.isFinite(b.lip) ? b.lip : j === n && beats[i + 1] ? beats[i + 1].lip : null;
            out.push(frame(total > 0 ? (a.at + (b.at - a.at) * u) / total : 1, x, y, k, opacity, lip));
        }
    }
    return out;
}

// The dust puffing from a bin's lip (pure): `count` specks along the lip
// of a bin `width` px wide, from its middle out: each { x (px from the
// bin's middle), dx, dy (where it drifts), size }: outward to its side
// and up, the outer ones further. `dust`: the table its drift comes from
// (SORTFX.dust; merge sorting's crates pass MERGEFX.dust, BACKLOG B-266).
export function dustSpecs(width, count = F.dust.count, dust = F.dust) {
    const n = Math.max(0, Math.floor(count) || 0);
    const w = Number.isFinite(width) && width > 0 ? width : 0;
    const half = Math.ceil(n / 2);
    return Array.from({ length: n }, (_, i) => {
        const side = i < n / 2 ? -1 : 1;
        const x = ((i + 0.5) / n - 0.5) * w * 0.8;
        // how far from the middle it starts (0 the nearest): the outer
        // ones drift further
        const j = Math.min(dust.out.length - 1, side < 0 ? half - 1 - i : i - (n - half));
        return { x: round1(x), dx: side * dust.out[Math.max(0, j)], dy: -dust.rise[i % 2], size: i % 2 ? 5 : 6 };
    });
}

// The red flash's keyframes (pure): `times` flashes of the lit lamp over
// the dark one, ending lit (`stay`: the render's red lamp takes over) or
// dark (the reveal: that lamp is dark).
export function flashFrames(times = F.flash.times, stay = true) {
    const n = Math.max(1, Math.floor(times) || 1);
    const frames = [{ opacity: 0, offset: 0 }];
    for (let i = 0; i < n; i++) {
        const a = i / n;
        const b = (i + 1) / n;
        frames.push({ opacity: 1, offset: round3(a + (b - a) * 0.15) }, { opacity: 1, offset: round3(a + (b - a) * 0.6) });
        if (i < n - 1) frames.push({ opacity: 0.1, offset: round3(a + (b - a) * 0.85) });
    }
    frames.push({ opacity: stay ? 1 : 0, offset: 1 });
    return frames;
}

// The bin's rattle (pure): ±deg, `times` times, back to rest (`r`:
// SORTFX.rattle, or merge sorting's MERGEFX.rattle, BACKLOG B-266).
export function rattleFrames(r = F.rattle) {
    const frames = [{ rotate: '0deg' }];
    for (let i = 0; i < r.times; i++) frames.push({ rotate: `${-r.deg}deg` }, { rotate: `${r.deg}deg` });
    frames.push({ rotate: '0deg' });
    return frames;
}

// The bin's squash as a card lands (pure): down to `to` tall (and `wide`
// wide) about its bottom, and back (`s`: SORTFX.squash, or merge
// sorting's MERGEFX.squash, BACKLOG B-266).
export function squashFrames(s = F.squash) {
    return [{ scale: '1 1' }, { scale: `${s.wide} ${s.to}`, offset: 0.4 }, { scale: '1 1' }];
}

// The cards already in a bin of `n` (the new one the last), each from its
// spot before (k of n - 1) to its spot now (k of n) (pure): per card k,
// [from, to] transforms at its `scales[k]`.
export function jostleOf(n, scales) {
    const out = [];
    for (let k = 0; k < n - 1; k++) {
        const s = Array.isArray(scales) && Number.isFinite(scales[k]) ? scales[k] : 1;
        out.push([stackTransform(k, n - 1, s), stackTransform(k, n, s)]);
    }
    return out;
}

const round1 = (v) => Math.round(v * 10) / 10;
const round3 = (v) => Math.round(v * 1000) / 1000;

// --- Playing it ---

// Render cache: the view (fxView) the last render showed, so a transition
// can be told from a re-render.
let last = null;
// DOM cache: the card element a press on settles its motion (listened to
// once). Never read to decide game logic.
let armed = null;

function reducedMotion() {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

const $ = (id) => document.getElementById(id);
const gone = (el) => () => el.remove();
const colOf = (bin) => [...document.querySelectorAll('#sort-bins .sort-col')].find((c) => c.dataset && c.dataset.bin === bin) || null;
const partOf = (col, cls) => (col ? col.querySelector(cls) : null);

// The motion of kind `prefix` on `el` stops (a newer one replaces it).
function cancel(el, prefix) {
    if (!el || !el.getAnimations) return;
    for (const a of el.getAnimations()) if (typeof a.id === 'string' && a.id.startsWith(prefix)) a.cancel();
}

// What a card's motion still holds goes: its copies in flight and the
// holds on the card and on the cards in the bins (a press on the card, a
// new drop). With `all` (a new word, the round over) the bins' own motion,
// the lamps' holds and lights and the dust go too.
function settle(all) {
    document.querySelectorAll('.sort-fly').forEach((el) => el.remove());
    cancel($('sort-card'), 'sort-');
    document.querySelectorAll('#sort-bins .bin-card').forEach((el) => cancel(el, 'sort-'));
    if (!all) return;
    document.querySelectorAll('.sort-temp, .sort-glint').forEach((el) => el.remove());
    document.querySelectorAll('#sort-bins .sort-bin, #sort-bins .bin-lamp').forEach((el) => cancel(el, 'sort-'));
}

// A press on the card while its copy is on its way: the copy goes and the
// card shows, under the finger.
function arm(card) {
    if (!card || armed === card) return;
    armed = card;
    card.addEventListener('pointerdown', () => settle(false), true);
}

export function renderSortFx(state) {
    const now = fxView(state);
    const prev = last;
    last = now;
    if (!now) {
        if (prev) {
            settle(true);
            stopSortSound();
        }
        return;
    }
    arm($('sort-card'));
    if (prev && SAME.every((k) => prev[k] === now[k])) return;
    const fresh = !prev || prev.key !== now.key || prev.round !== now.round;
    if (fresh) {
        settle(true);
        stopSortSound();
        // the hint glow's period (game.css sort-hint)
        const host = $('sort-bins');
        if (host && host.style) host.style.setProperty('--sort-hint', `${F.hint.ms}ms`);
    }
    const reduced = reducedMotion();
    const card = cardSpot();
    const plan = fxPlan(prev, now, { dragged: card.dragged, reduced });
    if (!plan.steps.length) return;
    if (!fresh) settle(false);
    play(plan, now, card, reduced);
    sortSound(plan.sounds);
}

// The card on the rail: its place (its box's middle) and where it is now
// (a drag's let-go: GSAP's translate and scale on it, read from its inline
// transform), in screen px.
function cardSpot() {
    const el = $('sort-card');
    const screen = $('screen-play');
    const none = { el, rest: { x: 0, y: 0 }, now: { x: 0, y: 0, k: 1 }, dragged: false };
    if (!el || !screen) return none;
    const m = matrixOf(el);
    const r = el.getBoundingClientRect();
    const home = screen.getBoundingClientRect();
    const h = el.offsetHeight || SORTVIEW.card;
    const rest = !el.hidden && r.width > 0
        ? { x: r.left + r.width / 2 - m.x, y: r.top + r.height / 2 - m.y }
        : { x: home.left + home.width / 2, y: home.top + (parseFloat(el.style.top) || 0) + h / 2 };
    return { el, rest, now: { x: rest.x + m.x, y: rest.y + m.y, k: m.k }, dragged: Math.abs(m.x) + Math.abs(m.y) > 2 };
}

// The translate and scale of an element's inline transform (GSAP's on the
// card), or none.
function matrixOf(el) {
    const t = el && el.style ? el.style.transform : '';
    if (!t || t === 'none' || typeof DOMMatrix === 'undefined') return { x: 0, y: 0, k: 1 };
    try {
        const d = new DOMMatrix(t);
        return { x: d.e || 0, y: d.f || 0, k: Math.hypot(d.a, d.b) || 1 };
    } catch (e) {
        return { x: 0, y: 0, k: 1 };
    }
}

function play(plan, now, card, reduced) {
    const fly = plan.steps.find((s) => s.kind === 'fly');
    const copy = fly ? makeCopy(now.word) : null;
    plan.steps.forEach((s) => {
        if (s.kind === 'fly' && copy) flyCopy(s, copy, card);
        else if (s.kind === 'holdCard') hold(card.el, s.ms, 0);
        else if (s.kind === 'fadeCard') fadeCard(card.el, s.ms);
        else if (s.kind === 'dimCard') dimCard(card.el, s.ms);
        else if (s.kind === 'holdBin') hold(binCardOf(s.bin, now.word), s.ms, s.fade);
        else if (s.kind === 'lampHold') lampHold(s);
        else if (s.kind === 'light') light(s, reduced);
        else if (s.kind === 'flash') flash(s);
        else if (s.kind === 'rattle') rattle(s);
        else if (s.kind === 'squash') squash(s);
        else if (s.kind === 'dust') dust(s);
        else if (s.kind === 'jostle') jostle(s, now.word);
    });
}

// The card's copy: the sign with its word, over the scene (game.css
// .sort-fly), no taps.
function makeCopy(word) {
    const screen = $('screen-play');
    if (!screen) return null;
    const copy = document.createElement('span');
    copy.className = 'sort-sign sort-temp sort-fly';
    copy.setAttribute('aria-hidden', 'true');
    copy.textContent = word;
    copy.style.setProperty('--card-font', `${cardFit(word).font}px`);
    screen.appendChild(copy);
    return copy;
}

// A bin's inside across (its cards' box, as sortview.js sized it), px.
const insideOf = (cards) => (cards ? parseFloat(cards.style.width) || cards.offsetWidth || 0 : 0);

// The card standing in bin `bin` with `word` (sortview.js's), or null.
function binCardOf(bin, word) {
    const cards = partOf(colOf(bin), '.bin-cards');
    if (!cards) return null;
    return [...cards.querySelectorAll('.bin-card')].find((el) => el.textContent === word) || null;
}

// Where the card is at each of its beats, in screen px: its place on the
// rail, a bin's mouth and the spot standing in it (the card in the bin, as
// sortview.js placed it, when it is there; else from the bin's lip), the
// rail's right end.
function placeOf(beat, card, w, h, word) {
    const { rest } = card;
    if (beat.point === 'start') return { ...card.now };
    if (beat.point === 'rail') return { ...rest, k: 1 };
    if (beat.point === 'bump') return { x: rest.x - F.slide.bump, y: rest.y, k: 1 };
    if (beat.point === 'lift') return { x: rest.x, y: rest.y - F.lift.px, k: F.lift.scale };
    if (beat.point === 'enter') {
        const rail = $('letter-boxes');
        const r = rail ? rail.getBoundingClientRect() : null;
        return { x: (r && r.width > 0 ? r.left + r.width : rest.x + 160) + w / 2, y: rest.y, k: 1 };
    }
    const bin = binBox(beat.bin, w, h, word);
    if (!bin) return { ...rest, k: 1 };
    return beat.point === 'mouth' ? { x: bin.x, y: bin.y - F.drop.fall, k: bin.k } : { x: bin.x, y: bin.y, k: bin.k };
}

// Bin `name`'s spot for a card `w` x `h` standing in it: { x, y, k, lip }
// (screen px; k its scale in the bin, sortview.js inBinScale).
function binBox(name, w, h, word) {
    const col = colOf(name);
    const binEl = partOf(col, '.sort-bin');
    if (!binEl) return null;
    const b = binEl.getBoundingClientRect();
    const v = SORTVIEW.view;
    const lip = b.top + (b.height * v.lip) / v.h;
    const inside = insideOf(partOf(col, '.bin-cards')) || (b.width * (v.inside[1] - v.inside[0])) / v.w;
    const own = binCardOf(name, word);
    if (own) {
        const r = own.getBoundingClientRect();
        if (r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: r.width / (w || r.width), lip };
    }
    const k = inBinScale(w, inside);
    return { x: b.left + b.width / 2, y: lip + SORTVIEW.sink * SORTVIEW.card * k - (h * k) / 2, k, lip };
}

// The copy flies along its beats (pathFrames), its box centred on its
// first place; then it goes. Its amber glow (the reveal) comes on at
// `glow`.
function flyCopy(s, copy, card) {
    const screen = $('screen-play');
    const home = screen.getBoundingClientRect();
    // its box as laid out (not yet moved: no rounding to whole px)
    const box = copy.getBoundingClientRect();
    const w = box.width || copy.offsetWidth || 0;
    const h = box.height || copy.offsetHeight || SORTVIEW.card;
    const resolved = s.beats.map((b) => {
        const p = placeOf(b, card, w, h, copy.textContent);
        const bin = b.clip ? binBox(b.clip, w, h, copy.textContent) : null;
        return { at: b.at, x: p.x, y: p.y, k: p.k, ease: b.ease, arc: b.arc || 0, lip: bin ? bin.lip : null, opacity: b.opacity };
    });
    const first = resolved[0];
    copy.style.left = `${(first.x - home.left - w / 2).toFixed(1)}px`;
    copy.style.top = `${(first.y - home.top - h / 2).toFixed(1)}px`;
    if (Number.isFinite(s.glow)) {
        const halo = document.createElement('span');
        halo.className = 'sort-halo';
        copy.appendChild(halo);
        halo.animate([{ opacity: 0 }, { opacity: 1 }], { id: 'sort-glow', duration: Math.max(1, Math.min(F.lift.ms, s.ms - s.glow)), delay: s.glow, fill: 'forwards' });
    }
    const frames = pathFrames(resolved, h);
    copy.animate(frames, { id: 'sort-fly', duration: Math.max(1, s.ms), fill: 'forwards' }).finished.then(gone(copy), () => {});
}

// `el` hidden for `ms`, then (`fade` ms) fading back in.
function hold(el, ms, fade) {
    if (!el || !el.animate) return;
    cancel(el, 'sort-hold');
    const total = ms + (fade || 0);
    const frames = fade ? [{ opacity: 0 }, { opacity: 0, offset: round3(ms / total) }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 0 }];
    el.animate(frames, { id: 'sort-hold', duration: Math.max(1, total) });
}

// Reduced motion: the new card fades in on the rail.
function fadeCard(el, ms) {
    if (!el || !el.animate) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { id: 'sort-fade', duration: ms });
}

// Reduced motion: a wrong drop dims the card on the rail and brings it back.
function dimCard(el, ms) {
    if (!el || !el.animate) return;
    el.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { id: 'sort-dim', duration: ms });
}

// A lamp held dark (its lit look's colour drained) until its card comes.
const DARK = 'saturate(0) brightness(0.4)';
function lampHold(s) {
    const lamp = partOf(colOf(s.bin), '.bin-lamp');
    if (!lamp || !lamp.animate) return;
    cancel(lamp, 'sort-lamp');
    lamp.animate([{ filter: DARK }, { filter: DARK }], { id: 'sort-lamp', duration: Math.max(1, s.at + s.ms) });
}

// A light over bin `bin`'s lamp (its column's, on the lamp's box), of
// `tone`: hidden until its animation starts (game.css), gone when it ends.
function glint(bin, tone) {
    const col = colOf(bin);
    const lamp = partOf(col, '.bin-lamp');
    if (!col || !lamp) return null;
    const c = col.getBoundingClientRect();
    const r = lamp.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = `sort-glint is-${tone}`;
    el.setAttribute('aria-hidden', 'true');
    el.style.left = `${(r.left - c.left).toFixed(1)}px`;
    el.style.top = `${(r.top - c.top).toFixed(1)}px`;
    el.style.width = `${r.width.toFixed(1)}px`;
    el.style.height = `${r.height.toFixed(1)}px`;
    col.appendChild(el);
    return el;
}

// The lamp's light coming on as the card lands: a flare round it that
// grows and fades (under reduced motion it only fades: a light).
function light(s, reduced) {
    const el = glint(s.bin, s.tone);
    if (!el) return;
    const g = reduced ? 1 : s.grow;
    el.animate([{ opacity: 0, scale: 1 }, { opacity: 1, scale: g, offset: 0.2 }, { opacity: 0, scale: 1 }],
        { id: 'sort-light', duration: s.ms, delay: s.at, easing: 'ease-out', fill: 'forwards' }).finished.then(gone(el), () => {});
}

// The wrong bin's lamp flashes red, `times` times (a light: also under
// reduced motion).
function flash(s) {
    const el = glint(s.bin, 'red');
    if (!el) return;
    el.animate(flashFrames(F.flash.times, s.stay), { id: 'sort-flash', duration: s.ms, delay: s.at, fill: 'forwards' })
        .finished.then(gone(el), () => {});
}

// The wrong bin rattles about its bottom middle (game.css).
function rattle(s) {
    const bin = partOf(colOf(s.bin), '.sort-bin');
    if (!bin || !bin.animate) return;
    cancel(bin, 'sort-rattle');
    bin.animate(rattleFrames(), { id: 'sort-rattle', duration: s.ms, delay: s.at, easing: 'ease-in-out' });
}

// The bin squashes as the card lands in it.
function squash(s) {
    const bin = partOf(colOf(s.bin), '.sort-bin');
    if (!bin || !bin.animate) return;
    cancel(bin, 'sort-squash');
    bin.animate(squashFrames(), { id: 'sort-squash', duration: s.ms, delay: s.at, easing: 'ease-out' });
}

// Cream specks of dust puff from the bin's lip as the card lands, out to
// the sides and up, fading (in the scene, over the bins: `sort-temp`).
function dust(s) {
    const screen = $('screen-play');
    const bin = partOf(colOf(s.bin), '.sort-bin');
    if (!screen || !bin) return;
    const home = screen.getBoundingClientRect();
    const b = bin.getBoundingClientRect();
    const host = document.createElement('span');
    host.className = 'sort-temp sort-dust';
    host.setAttribute('aria-hidden', 'true');
    host.style.left = `${(b.left + b.width / 2 - home.left).toFixed(1)}px`;
    host.style.top = `${(b.top + (b.height * SORTVIEW.view.lip) / SORTVIEW.view.h - home.top).toFixed(1)}px`;
    screen.appendChild(host);
    const runs = dustSpecs(b.width).map((d) => {
        const speck = document.createElement('span');
        speck.className = 'sort-speck';
        speck.style.left = `${d.x}px`;
        speck.style.width = `${d.size}px`;
        speck.style.height = `${d.size}px`;
        host.appendChild(speck);
        return speck.animate([
            { translate: '0px 0px', scale: 1, opacity: 0 },
            { opacity: 0.9, offset: 0.15 },
            { translate: `${d.dx}px ${d.dy}px`, scale: 0.4, opacity: 0 },
        ], { id: 'sort-dust', duration: s.ms, delay: s.at, easing: 'ease-out', fill: 'forwards' }).finished;
    });
    Promise.all(runs).then(gone(host), () => {});
}

// The cards already in the bin hold their spot until the new one lands,
// then jostle back to their spot behind it (sortview.js's transforms).
function jostle(s, word) {
    const cards = partOf(colOf(s.bin), '.bin-cards');
    if (!cards) return;
    const all = [...cards.querySelectorAll('.bin-card')].sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0));
    const older = all.filter((el) => el.textContent !== word);
    if (!older.length) return;
    const inside = insideOf(cards);
    const moves = jostleOf(older.length + 1, older.map((el) => inBinScale(el.offsetWidth || 0, inside)));
    older.forEach((el, k) => {
        if (!el.animate || !moves[k]) return;
        cancel(el, 'sort-jostle');
        el.animate([{ transform: moves[k][0] }, { transform: moves[k][1] }],
            { id: 'sort-jostle', duration: s.ms, delay: s.at, easing: F.jostle.ease, fill: 'backwards' });
    });
}
