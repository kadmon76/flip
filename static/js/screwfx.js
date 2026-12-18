// screwfx.js — the screw puzzle's one-shot motion (BACKLOG B-248, which
// redoes B-236's for one board per round; its board is screwview.js's,
// its rules screw.js's, its tray card.js's bulbs). The only place a bolt,
// a plate, the screw puzzle's letters or its tray's bulbs move. A state
// subscriber after screwview.js: it compares the board and the word with
// what it last rendered (its render cache, `last`) and plays a transition
// once; a re-render in the same state does nothing. It never mutates
// state. Web Animations only; what it draws in motion are copies (class
// `screw-temp`) of what the render has already put where it now is (a
// bolt out of the board, a plate fallen, a tray letter gone to its slot),
// each removed when its motion ends or the board changes, so the render
// of state is what stays.
//   - a bolt the kid taps: it unscrews (two turns and a lift), then a
//     plain bolt drops into the cup on the console, the word's next letter
//     flies to its slot as the letter block, landing like classic's reveal
//     fly-in (motion.js flyIn's ease and duration), and any other letter
//     flies up to its tray slot on the TV's plate and clinks in as the
//     bulb goes off; a plate whose last bolt is out tilts and falls out of
//     view
//   - letters snapping from the tray (after a tap, or as a new word
//     starts): each lifts out of its bulb with a bright click as the bulb
//     comes back on and flies to its slot, one after the other
//   - a letter that finds the tray full: its bolt jiggles (it won't come
//     out) and every tray slot flashes red
// (The tray's last free slot pulses while it is the last: game.css, from
// card.js's `last-free`.) Reduced motion: fades only, at the same times (a
// copy fades out where it was, a letter fades in where it lands, the
// bulb's light fades, the jiggling bolt dips, the flash is a fade). While
// any of it runs, game.css clips the play screen (#screen-play with a
// `screw-temp` in it), so a falling plate never makes the page scroll. Its
// sounds (audio.js screwSound: a ratchet as a bolt turns, a clink as it
// lands in its slot or the cup, a clang as a plate falls, the tray's
// clink, a snap's click, a thunk for a full tray) play from the same plan,
// under reduced motion too.

import { isIn, boardKey } from './screw.js';
import { MOTION } from './motion.js';
import { screwSound } from './audio.js';

// The numbers (ms and px; starting values the human tunes):
//   spin     a bolt unscrewing: `turns` turns while it lifts to `lift`
//   fly      a letter flying from its bolt to its slot: motion.js flyIn's
//            duration and stagger, its back.out(1.4) as a cubic bezier
//   tray     a letter flying from its bolt up to its tray slot, landing
//            with a little overshoot; the bulb's light fades out in `off`
//            as it lands
//   snap     a tray letter lifting out to its slot: a new word's first
//            one `lead` after the word shows (its empty slots read first),
//            the next ones `gap` apart; it flies as `fly`; its bulb's
//            light comes back in `on`
//   drop     a plain bolt falling into the cup, shrinking to `scale`
//   fall     a plate tilting (`tilt` degrees) and falling `drop` px as it
//            shrinks to `scale` and fades out in its second half
//   jiggle   the bolt whose letter found the tray full, turning back and
//            forth, `turn` degrees at most
//   flash    the tray slots' red flash
//   fade     a fade under reduced motion
export const SCREW_FX = {
    spin: { ms: 350, turns: 2, lift: 1.18 },
    fly: { ms: MOTION.flyIn.duration * 1000, stagger: MOTION.flyIn.stagger * 1000, ease: 'cubic-bezier(0.3, 1.4, 0.6, 1)' },
    tray: { ms: 520, ease: 'cubic-bezier(0.3, 1.25, 0.6, 1)', off: 140 },
    snap: { lead: 320, gap: 160, on: 160 },
    drop: { ms: 420, scale: 0.35, ease: 'cubic-bezier(0.55, 0, 0.85, 0.5)' },
    fall: { ms: 450, tilt: 18, drop: 140, scale: 0.85, ease: 'cubic-bezier(0.55, 0, 1, 0.45)' },
    jiggle: { ms: 360, turn: 16 },
    flash: { ms: 600 },
    fade: 200,
};

const F = SCREW_FX;

// What the motion reads of a screw round (state.round.board, its index,
// state.current): the board (by its bolt ids, screw.js boardKey), the word
// on the TV (its index and word), its slots, its status and the bolt that
// found the tray full. null with no board or not a screw word.
export function fxView(board, current, index = 0) {
    if (!board || !current || !current.word || !current.screw) return null;
    return {
        key: boardKey(board),
        board,
        word: `${index}:${current.word}`,
        placed: current.placed,
        status: current.status,
        stuck: current.stuck || null,
    };
}

// The motion and sounds from view `prev` to `now` (fxView): { steps,
// sounds, out, fell, length }. `out` the bolts that left the board and
// `fell` the plates that fell (the copies drawn); `steps` each { kind, at,
// ms, ... } (ms from now): 'spin' (bolt), 'drop' (bolt), 'fly' (bolt,
// slot), 'tray' (bolt, tray: its tray slot), 'snap' (bolt, tray: the slot
// it leaves, slot), 'fall' (plate), 'jiggle' (bolt), 'flash' (tray);
// `sounds` audio.js screwSound's schedule ([name, seconds, ...args]);
// `length` ms until the last step ends (main.js waits it before settling
// a word the motion spells). Nothing for a new board, or none.
export function fxPlan(prev, now) {
    const plan = { steps: [], sounds: [], out: [], fell: [], length: 0 };
    if (!prev || !now || prev.key !== now.key) return plan;
    const P = prev.board;
    const N = now.board;
    const out = Object.keys(N.bolts).filter((id) => isIn(P, id) && !isIn(N, id));
    const fell = N.fallen.filter((id) => !P.fallen.includes(id));
    plan.out = out;
    plan.fell = fell;
    const step = (s) => plan.steps.push(s);
    const sound = (name, ms, ...args) => plan.sounds.push([name, Math.round(ms) / 1000, ...args]);
    const slotOf = (id) => now.placed.findIndex((p) => !!p && p.tileId === id);

    // a letter that found the tray full: its bolt jiggles, the tray flashes
    if (now.status === 'stuck' && prev.status !== 'stuck') {
        if (now.stuck) step({ kind: 'jiggle', bolt: now.stuck, at: 0, ms: F.jiggle.ms });
        N.tray.forEach((id, tray) => step({ kind: 'flash', tray, at: 0, ms: F.flash.ms }));
        sound('thunk', 0);
    }

    // the bolt tapped: it turns out, then goes where it goes
    let landed = 0;
    out.forEach((id) => {
        step({ kind: 'spin', bolt: id, at: 0, ms: F.spin.ms });
        sound('ratchet', 0, F.spin.ms / 1000);
        const off = F.spin.ms;
        if (N.cup.includes(id) && !P.cup.includes(id)) {
            step({ kind: 'drop', bolt: id, at: off, ms: F.drop.ms });
            sound('clink', off + F.drop.ms);
            landed = Math.max(landed, off + F.drop.ms);
        } else if (N.tray.includes(id)) {
            step({ kind: 'tray', bolt: id, tray: N.tray.indexOf(id), at: off, ms: F.tray.ms });
            sound('tray', off + F.tray.ms);
            landed = Math.max(landed, off + F.tray.ms);
        } else if (slotOf(id) !== -1) {
            step({ kind: 'fly', bolt: id, slot: slotOf(id), at: off, ms: F.fly.ms });
            sound('clink', off + F.fly.ms);
            landed = Math.max(landed, off + F.fly.ms);
        }
    });
    // a plate falls as its last bolt leaves
    fell.forEach((plate) => {
        step({ kind: 'fall', plate, at: F.spin.ms, ms: F.fall.ms });
        sound('clang', F.spin.ms);
    });
    // the tray's letters that snapped to their slots, in the order they
    // fill them: after the letter that let them in has landed, or, as a
    // word starts, a moment after
    const snapped = P.tray.filter((id) => id !== null && !N.tray.includes(id) && slotOf(id) !== -1).sort((a, b) => slotOf(a) - slotOf(b));
    const first = out.length ? landed : F.snap.lead;
    snapped.forEach((id, k) => {
        const at = first + k * F.snap.gap;
        step({ kind: 'snap', bolt: id, tray: P.tray.indexOf(id), slot: slotOf(id), at, ms: F.fly.ms });
        sound('snap', at);
    });
    plan.length = plan.steps.reduce((m, s) => Math.max(m, s.at + s.ms), 0);
    plan.sounds.sort((a, b) => a[1] - b[1]);
    return plan;
}

// The side a plate tilts to as it falls: away from the board's middle.
export function tiltOf(plate) {
    return plate.x + plate.w / 2 < 50 ? -1 : 1;
}

// --- Playing it ---

// Render cache: the view (fxView) the last render showed, so a transition
// can be told from a re-render.
let last = null;

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function renderScrewFx(state) {
    const round = state.round || {};
    const now = state.screen === 'play' ? fxView(round.board, state.current, round.index) : null;
    const prev = last;
    last = now;
    if (!now || !prev || prev.key !== now.key) {
        clearTemps();
        return;
    }
    if (prev.board === now.board && prev.status === now.status && prev.placed === now.placed) return;
    const plan = fxPlan(prev, now);
    if (!plan.steps.length) return;
    play(plan, prev, reducedMotion());
    screwSound(plan.sounds);
}

function clearTemps() {
    document.querySelectorAll('.screw-temp').forEach((el) => el.remove());
}

const boardEl = () => document.querySelector('#screw-panel .screw-board');
const tileEl = (id) => document.querySelector(`#screen-play .letter-box [data-tile-id="${id}"]`);
const bulbEl = (k) => {
    const row = document.getElementById('tv-bulbs');
    return row ? row.children[k] || null : null;
};
const centreOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};
const gone = (el) => () => el.remove();

function play(plan, prev, reduced) {
    const board = boardEl();
    if (!board) return;
    // copies of what left the board or fell, where they were
    const copies = new Map();
    plan.out.forEach((id) => {
        const real = board.querySelector(`.screw-bolt[data-bolt="${id}"]`);
        if (!real) return;
        const copy = real.cloneNode(true);
        copy.classList.remove('out', 'covered');
        copy.classList.add('screw-temp');
        copy.removeAttribute('data-bolt');
        copy.disabled = true;
        copy.tabIndex = -1;
        copy.setAttribute('aria-hidden', 'true');
        board.appendChild(copy);
        copies.set(id, copy);
    });
    const falls = new Map();
    plan.fell.forEach((id) => {
        const real = board.querySelector(`.screw-plate[data-plate="${id}"]`);
        if (!real) return;
        const wrap = document.createElement('div');
        wrap.className = 'screw-temp screw-fall';
        wrap.style.zIndex = real.style.zIndex;
        const copy = real.cloneNode(true);
        copy.classList.remove('fallen');
        copy.removeAttribute('data-plate');
        copy.style.zIndex = '0';
        wrap.appendChild(copy);
        const left = parseFloat(real.style.left) || 0;
        const top = parseFloat(real.style.top) || 0;
        wrap.style.transformOrigin = `${left + real.offsetWidth / 2}px ${top + real.offsetHeight / 2}px`;
        board.appendChild(wrap);
        const plate = prev.board.plates.find((p) => p.id === id);
        falls.set(id, { wrap, tilt: plate ? tiltOf(plate) : 1 });
    });

    plan.steps.forEach((s) => {
        if (s.kind === 'spin') spin(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'drop') drop(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'fly') fly(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'tray') toTray(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'snap') snap(prev.board.bolts[s.bolt], s, reduced);
        else if (s.kind === 'fall') fall(falls.get(s.plate), s, reduced);
        else if (s.kind === 'jiggle') jiggle(board.querySelector(`.screw-bolt[data-bolt="${s.bolt}"]`), s, reduced);
        else if (s.kind === 'flash') flash(s);
    });
}

// A bolt unscrews where it is: two turns as it lifts (its copy goes as it
// drops into the cup or its letter flies off). Reduced motion: it stays
// until it fades.
function spin(copy, s, reduced) {
    if (!copy || reduced) return;
    copy.querySelector('.bolt-head').animate([
        { rotate: '0deg', scale: 1 },
        { rotate: `${F.spin.turns * 360}deg`, scale: F.spin.lift },
    ], { duration: s.ms, delay: s.at, easing: 'ease-in-out', fill: 'forwards' });
}

// A plain bolt drops from where it turned into the cup; the cup's new
// bolt shows as it lands.
function drop(copy, s, reduced) {
    if (!copy) return;
    const cup = document.getElementById('screw-cup');
    const pip = cup ? cup.querySelector(`.cup-pip[data-bolt="${s.bolt}"]`) : null;
    if (pip) pip.animate([{ opacity: 0 }, { opacity: 0 }], { duration: s.at + (reduced ? 0 : s.ms) });
    if (reduced || !cup) {
        copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: F.fade, delay: s.at - F.spin.ms, fill: 'forwards' }).finished.then(gone(copy), () => {});
        return;
    }
    const from = centreOf(copy);
    const to = centreOf(cup);
    copy.animate([
        { translate: '0px 0px', scale: 1, opacity: 1 },
        { opacity: 1, offset: 0.8 },
        { translate: `${(to.x - from.x).toFixed(1)}px ${(to.y - from.y).toFixed(1)}px`, scale: F.drop.scale, opacity: 0 },
    ], { duration: s.ms, delay: s.at, easing: F.drop.ease, fill: 'forwards' }).finished.then(gone(copy), () => {});
}

// Element `el` lands where it is from the point `from` (its centre and
// width there), round, over s.ms from s.at, hidden until it sets off
// (`radius` its own corner at rest). Reduced motion: it fades in there.
function landFrom(el, from, s, radius, ease) {
    if (!el) return;
    const to = centreOf(el);
    const size = from && from.w > 0 && to.w > 0 ? from.w / to.w : 1;
    const dx = from ? from.x - to.x : 0;
    const dy = from ? from.y - to.y : 0;
    el.animate([
        { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: size, borderRadius: '50%', opacity: 0, zIndex: 30 },
        { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: size, borderRadius: '50%', opacity: 1, zIndex: 30, offset: 0.01 },
        { translate: '0px 0px', scale: 1, borderRadius: radius, opacity: 1, zIndex: 30 },
    ], { duration: s.ms, delay: s.at, easing: ease, fill: 'backwards' });
}

function fadeIn(el, s) {
    if (el) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: F.fade, delay: s.at + s.ms - F.fade, fill: 'backwards' });
}

// The bolt's copy goes as its letter leaves (at once; reduced motion: it
// fades out).
function leave(copy, s, reduced) {
    if (!copy) return null;
    const head = copy.querySelector('.bolt-head');
    const from = head ? centreOf(head) : null;
    copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? F.fade : 1, delay: s.at, fill: 'forwards' }).finished.then(gone(copy), () => {});
    return from;
}

// A letter flies from its bolt into its slot: the block in the slot
// starts at the bolt, the bolt's size and round, and lands as classic's
// reveal fly-in does.
function fly(copy, s, reduced) {
    const from = leave(copy, s, reduced);
    const tile = tileEl(s.bolt);
    if (reduced) fadeIn(tile, s);
    else landFrom(tile, from, s, '7px', F.fly.ease);
}

// A letter flies from its bolt up to its tray slot on the TV's plate (the
// bulb's letter, card.js) and clinks in as the bulb goes off: the bulb's
// light (a copy of it) stays on until the letter lands, then fades.
function toTray(copy, s, reduced) {
    const from = leave(copy, s, reduced);
    const bulb = bulbEl(s.tray);
    if (!bulb) return;
    const disc = bulb.querySelector(`.tray-letter[data-bolt="${s.bolt}"]`);
    if (reduced) fadeIn(disc, s);
    else landFrom(disc, from, s, '50%', F.tray.ease);
    const light = document.createElement('i');
    light.className = 'screw-temp tray-light';
    bulb.appendChild(light);
    const end = s.at + s.ms;
    light.animate([{ opacity: 1 }, { opacity: 1, offset: end / (end + F.tray.off) }, { opacity: 0 }], { duration: end + F.tray.off, fill: 'forwards' })
        .finished.then(gone(light), () => {});
}

// A tray letter snaps out to its slot: until it lifts, a copy of the dark
// bulb with its letter stays where it was; then the bulb's light comes
// back on and the letter (the block in the slot) flies there from the
// bulb.
function snap(bolt, s, reduced) {
    const bulb = bulbEl(s.tray);
    const tile = tileEl(s.bolt);
    const from = bulb ? centreOf(bulb) : null;
    if (bulb && bolt) {
        const held = document.createElement('i');
        held.className = 'screw-temp tray-held';
        const disc = document.createElement('i');
        disc.className = 'tray-letter';
        disc.textContent = bolt.letter;
        held.appendChild(disc);
        bulb.appendChild(held);
        held.animate([{ opacity: 1 }, { opacity: 1, offset: s.at / (s.at + F.snap.on) || 0 }, { opacity: 0 }], { duration: s.at + F.snap.on, fill: 'forwards' })
            .finished.then(gone(held), () => {});
    }
    if (reduced) fadeIn(tile, s);
    else landFrom(tile, from ? { ...from, w: from.w * 0.9 } : null, s, '7px', F.fly.ease);
}

// A plate tilts and falls out of view.
function fall(f, s, reduced) {
    if (!f) return;
    if (reduced) {
        f.wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: F.fade, delay: s.at, fill: 'forwards' }).finished.then(gone(f.wrap), () => {});
        return;
    }
    const end = `translateY(${F.fall.drop}px) rotate(${f.tilt * F.fall.tilt}deg) scale(${F.fall.scale})`;
    f.wrap.animate([
        { transform: 'translateY(0px) rotate(0deg) scale(1)', opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { transform: end, opacity: 0 },
    ], { duration: s.ms, delay: s.at, easing: F.fall.ease, fill: 'both' }).finished.then(gone(f.wrap), () => {});
}

// The bolt whose letter found the tray full turns back and forth: it
// won't come out (reduced motion: it dips).
function jiggle(bolt, s, reduced) {
    const head = bolt ? bolt.querySelector('.bolt-head') : null;
    if (!head) return;
    if (reduced) {
        head.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], { duration: s.ms, delay: s.at });
        return;
    }
    const a = F.jiggle.turn;
    head.animate([
        { rotate: '0deg' }, { rotate: `${-a}deg` }, { rotate: `${a}deg` }, { rotate: `${-a * 0.6}deg` }, { rotate: `${a * 0.4}deg` }, { rotate: '0deg' },
    ], { duration: s.ms, delay: s.at, easing: 'ease-in-out' });
}

// A tray slot flashes red: the tray is full.
function flash(s) {
    const bulb = bulbEl(s.tray);
    if (!bulb) return;
    const red = document.createElement('i');
    red.className = 'screw-temp tray-flash';
    bulb.appendChild(red);
    red.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.2, offset: 0.5 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: s.ms, delay: s.at, fill: 'both' })
        .finished.then(gone(red), () => {});
}
