// screwfx.js — the screw puzzle's one-shot motion (BACKLOG B-236, M8a; its
// panel is screwview.js's, its rules screw.js's). The only place a bolt, a
// plate, the screw puzzle's letters or the robot's hint bolt move. A state
// subscriber after screwview.js: it compares the word with what it last
// rendered (its render cache, `last`) and plays a transition once; a
// re-render in the same state does nothing. It never mutates state. Web
// Animations only; what it draws in motion are copies (class `screw-temp`)
// of what the render has already put where it now is (a bolt out of the
// panel, a plate fallen), each removed when its motion ends or the word
// changes, so the render of state is what stays.
//   - a bolt the kid taps: it unscrews (two turns and a lift), then a
//     letter bolt flies to its slot as the letter block, landing like
//     classic's reveal fly-in (motion.js flyIn's ease and duration), and
//     a plain bolt drops into the cup on the console; a plate whose last
//     bolt is out tilts and falls out of view
//   - a wrong bolt (the word's own misses one more): it jiggles, and the
//     slot it was tapped for flashes red
//   - his letter on the word's second miss (screw.js hintBolt): after the
//     wrong bolt's jiggle, his bolt glows while his mitten (coach.js's
//     pointing mitten) taps it; the plain bolts over it unscrew
//     into the cup one after the other, top plate first, plates falling as
//     they empty; then his bolt unscrews and flies to its slot
//   - the reveal (screw.js revealAll): the word's letters fly from their
//     bolts into the slots one after the other (flyIn's stagger), then the
//     plates left fall, the top one first, with their bolts
// Reduced motion: fades only, at the same times (a copy fades out where it
// was, a letter fades in in its slot, the wrong bolt dips, the flash and
// the glow are fades already, his mitten fades in and out where it taps).
// While any of it runs, game.css clips the play screen (#screen-play with
// a `screw-temp` in it), so a falling plate never makes the page scroll. Its sounds (audio.js screwSound: a ratchet
// as a bolt turns, a clink as it lands, a clang as a plate falls, a thunk
// for a wrong bolt) play from the same plan, under reduced motion too.

import { isIn } from './screw.js';
import { MOTION } from './motion.js';
import { screwSound } from './audio.js';
import { panelKey } from './screwview.js';
import { COACH } from './coach.js';

// The numbers (ms and px; starting values the human tunes):
//   spin     a bolt unscrewing: `turns` turns while it lifts to `lift`
//   fly      a letter flying from its bolt to its slot: motion.js flyIn's
//            duration and stagger, its back.out(1.4) as a cubic bezier
//   drop     a plain bolt falling into the cup, shrinking to `scale`
//   fall     a plate tilting (`tilt` degrees) and falling `drop` px as it
//            shrinks to `scale` and fades out in its second half
//   jiggle   a wrong bolt turning back and forth, `turn` degrees at most
//   flash    the slot's red flash
//   glow     his bolt's glow before he unscrews it
//   tap      his mitten's tap on it, during the glow: it comes in `back` px
//            back along its arm, turned `turn` degrees (pointing down and
//            in; mirrored for a bolt on the panel's left half), presses to
//            `press` with its fingertip `aim` of a head's width up and back
//            from the bolt's middle, and goes; `show` its opacity
//   gap      ms between the plain bolts he takes out for his letter
//   after    ms from the last of them leaving to his own bolt turning
//   plates   ms between the plates a reveal drops, the top one first
//   fade     a fade under reduced motion
export const SCREW_FX = {
    spin: { ms: 350, turns: 2, lift: 1.18 },
    fly: { ms: MOTION.flyIn.duration * 1000, stagger: MOTION.flyIn.stagger * 1000, ease: 'cubic-bezier(0.3, 1.4, 0.6, 1)' },
    drop: { ms: 420, scale: 0.35, ease: 'cubic-bezier(0.55, 0, 0.85, 0.5)' },
    fall: { ms: 450, tilt: 18, drop: 140, scale: 0.85, ease: 'cubic-bezier(0.55, 0, 1, 0.45)' },
    jiggle: { ms: 300, turn: 14 },
    flash: { ms: 450 },
    glow: { ms: 500 },
    tap: { turn: 30, back: 10, press: 0.88, aim: 0.25, show: 0.95 },
    gap: 400,
    after: 150,
    plates: 120,
    fade: 200,
};

const F = SCREW_FX;

// What the motion reads of a word (state.current): its panel (by its bolt
// ids, screwview.js panelKey), slots, status, misses and the bolt of its
// last wrong tap (`missBolt`, kept through his letter and the reveal).
// null for a word with no panel.
export function fxView(current) {
    if (!current || !current.word || !current.panel) return null;
    return {
        key: panelKey(current.panel),
        panel: current.panel,
        placed: current.placed,
        status: current.status,
        misses: current.misses || 0,
        missBolt: current.missBolt || null,
    };
}

// The motion and sounds from word view `prev` to `now` (fxView): { steps,
// sounds, out, fell, length }. `out` the bolts that left the panel and
// `fell` the plates that fell (the copies drawn); `steps` each { kind, at,
// ms, ... } (ms from now): 'spin' (bolt), 'fly' (bolt, slot), 'drop'
// (bolt), 'fall' (plate, riders: the bolts that fall with it), 'jiggle'
// (bolt), 'flash' (slot), 'glow' (bolt), 'tap' (bolt: his mitten, with the
// glow); `sounds` audio.js screwSound's
// schedule ([name, seconds, ...args]); `length` ms until the last step
// ends (main.js waits it before a word the motion finishes is settled).
// Nothing for a new word, or none.
export function fxPlan(prev, now) {
    const plan = { steps: [], sounds: [], out: [], fell: [], length: 0 };
    if (!prev || !now || prev.key !== now.key) return plan;
    const P = prev.panel;
    const N = now.panel;
    const out = Object.keys(N.bolts).filter((id) => isIn(P, id) && !isIn(N, id));
    const fell = N.fallen.filter((id) => !P.fallen.includes(id));
    plan.out = out;
    plan.fell = fell;
    const step = (s) => plan.steps.push(s);
    const sound = (name, ms, ...args) => plan.sounds.push([name, Math.round(ms) / 1000, ...args]);
    const slotOf = (id) => now.placed.findIndex((p) => !!p && p.tileId === id);
    let t = 0;

    // a wrong bolt: it jiggles, the slot it was tapped for flashes
    if (now.misses > prev.misses) {
        const slot = prev.placed.findIndex((p) => !p);
        if (now.missBolt) step({ kind: 'jiggle', bolt: now.missBolt, at: 0, ms: F.jiggle.ms });
        if (slot !== -1) step({ kind: 'flash', slot, at: 0, ms: F.flash.ms });
        sound('thunk', 0);
        if (out.length || fell.length) t = F.jiggle.ms;
    }

    // when each bolt out leaves the panel (its plate may then fall)
    const leaves = new Map();
    const riders = new Map();
    if (now.status === 'revealed' && prev.status !== 'revealed') {
        // the reveal: the letters fly in, then the plates left fall with
        // their bolts, the top one first
        const letters = out.filter((id) => slotOf(id) !== -1).sort((a, b) => slotOf(a) - slotOf(b));
        letters.forEach((id, k) => {
            const at = t + k * F.fly.stagger;
            step({ kind: 'fly', bolt: id, slot: slotOf(id), at, ms: F.fly.ms });
            leaves.set(id, at);
            sound('clink', at + F.fly.ms);
        });
        const flown = letters.length ? t + (letters.length - 1) * F.fly.stagger + F.fly.ms : t;
        out.filter((id) => slotOf(id) === -1).forEach((id) => {
            const plate = P.bolts[id].plate;
            riders.set(plate, [...(riders.get(plate) || []), id]);
        });
        const layer = (id) => P.plates.find((p) => p.id === id).layer;
        const order = [...fell].sort((a, b) => layer(b) - layer(a));
        order.forEach((plate, k) => {
            const at = flown + k * F.plates;
            step({ kind: 'fall', plate, riders: riders.get(plate) || [], at, ms: F.fall.ms });
            if (k === 0) sound('clang', at);
        });
    } else {
        // a tap, or his letter: the plain bolts he takes out first (in
        // the order they went to the cup), then the bolt for the slot
        const hint = now.placed.findIndex((p, i) => !!p && !!p.hint && !(prev.placed[i] && prev.placed[i].hint));
        const cupped = N.cup.filter((id) => !P.cup.includes(id) && out.includes(id));
        const slotted = out.filter((id) => slotOf(id) !== -1);
        if (hint !== -1) {
            const his = now.placed[hint].tileId;
            step({ kind: 'glow', bolt: his, at: t, ms: F.glow.ms });
            step({ kind: 'tap', bolt: his, at: t, ms: F.glow.ms });
            t += F.glow.ms;
        }
        cupped.forEach((id, k) => {
            const at = t + k * F.gap;
            step({ kind: 'spin', bolt: id, at, ms: F.spin.ms });
            step({ kind: 'drop', bolt: id, at: at + F.spin.ms, ms: F.drop.ms });
            leaves.set(id, at + F.spin.ms);
            sound('ratchet', at, F.spin.ms / 1000);
            sound('clink', at + F.spin.ms + F.drop.ms);
        });
        const after = cupped.length ? t + (cupped.length - 1) * F.gap + F.spin.ms + F.after : t;
        slotted.forEach((id) => {
            step({ kind: 'spin', bolt: id, at: after, ms: F.spin.ms });
            step({ kind: 'fly', bolt: id, slot: slotOf(id), at: after + F.spin.ms, ms: F.fly.ms });
            leaves.set(id, after + F.spin.ms);
            sound('ratchet', after, F.spin.ms / 1000);
            sound('clink', after + F.spin.ms + F.fly.ms);
        });
        // a plate falls as its last bolt leaves
        fell.forEach((plate) => {
            const own = P.plates.find((p) => p.id === plate).bolts;
            const at = own.reduce((m, id) => Math.max(m, leaves.has(id) ? leaves.get(id) : t), t);
            step({ kind: 'fall', plate, riders: [], at, ms: F.fall.ms });
            sound('clang', at);
        });
    }
    plan.length = plan.steps.reduce((m, s) => Math.max(m, s.at + s.ms), 0);
    plan.sounds.sort((a, b) => a[1] - b[1]);
    return plan;
}

// The side a plate tilts to as it falls: away from the panel's middle.
export function tiltOf(plate) {
    return plate.x + plate.w / 2 < 50 ? -1 : 1;
}

// --- Playing it ---

// Render cache: the word view (fxView) the last render showed, so a
// transition can be told from a re-render.
let last = null;

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function renderScrewFx(state) {
    const now = state.screen === 'play' ? fxView(state.current) : null;
    const prev = last;
    last = now;
    if (!now || !prev || prev.key !== now.key) {
        clearTemps();
        return;
    }
    if (prev.panel === now.panel && prev.misses === now.misses && prev.status === now.status && prev.placed === now.placed) return;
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
const centreOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};
const gone = (el) => () => el.remove();

function play(plan, prev, reduced) {
    const board = boardEl();
    if (!board) return;
    // copies of what left the panel or fell, where they were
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
        const plate = prev.panel.plates.find((p) => p.id === id);
        falls.set(id, { wrap, tilt: plate ? tiltOf(plate) : 1 });
    });

    plan.steps.forEach((s) => {
        if (s.kind === 'spin') spin(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'drop') drop(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'fly') fly(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'fall') fall(falls.get(s.plate), s, copies, reduced);
        else if (s.kind === 'jiggle') jiggle(copies.get(s.bolt) || board.querySelector(`.screw-bolt[data-bolt="${s.bolt}"]`), s, reduced);
        else if (s.kind === 'flash') flash(s);
        else if (s.kind === 'glow') glow(copies.get(s.bolt), s, reduced);
        else if (s.kind === 'tap') tap(board, copies.get(s.bolt), prev.panel.bolts[s.bolt], s, reduced);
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
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    copy.animate([
        { translate: '0px 0px', scale: 1, opacity: 1 },
        { opacity: 1, offset: 0.8 },
        { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: F.drop.scale, opacity: 0 },
    ], { duration: s.ms, delay: s.at, easing: F.drop.ease, fill: 'forwards' }).finished.then(gone(copy), () => {});
}

// A letter flies from its bolt into its slot: the block in the slot
// starts at the bolt, the bolt's size and round, and lands as classic's
// reveal fly-in does; the bolt's copy goes as it leaves. Hidden until it
// leaves. Reduced motion: the bolt fades out and the letter fades in.
function fly(copy, s, reduced) {
    const tile = tileEl(s.bolt);
    const head = copy ? copy.querySelector('.bolt-head') : null;
    const to = tile ? centreOf(tile) : null;
    const from = head ? centreOf(head) : to;
    const headW = head ? head.getBoundingClientRect().width : 0;
    if (copy) {
        copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? F.fade : 1, delay: s.at, fill: 'forwards' }).finished.then(gone(copy), () => {});
    }
    if (!tile) return;
    if (reduced) {
        tile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: F.fade, delay: s.at, fill: 'backwards' });
        return;
    }
    const size = headW > 0 && to.w > 0 ? headW / to.w : 1;
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    tile.animate([
        { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: size, borderRadius: '50%', opacity: 0, zIndex: 30 },
        { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: size, borderRadius: '50%', opacity: 1, zIndex: 30, offset: 0.01 },
        { translate: '0px 0px', scale: 1, borderRadius: '7px', opacity: 1, zIndex: 30 },
    ], { duration: s.ms, delay: s.at, easing: F.fly.ease, fill: 'backwards' });
}

// A plate tilts and falls out of view, the bolts still on it with it.
function fall(f, s, copies, reduced) {
    if (!f) return;
    s.riders.forEach((id) => {
        const copy = copies.get(id);
        if (copy) f.wrap.appendChild(copy);
    });
    if (reduced) {
        f.wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: F.fade, delay: s.at, fill: 'forwards' }).finished.then(gone(f.wrap), () => {});
        return;
    }
    const end = `translateY(${F.fall.drop}px) rotate(${f.tilt * F.fall.tilt}deg) scale(${F.fall.scale})`;
    f.wrap.animate([
        { transform: 'translateY(0px) rotate(0deg) scale(1)', opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { transform: end, opacity: 0 },
    ], { duration: s.ms, delay: s.at, easing: F.fall.ease, fill: 'forwards' }).finished.then(gone(f.wrap), () => {});
}

// A wrong bolt turns back and forth (reduced motion: dips).
function jiggle(bolt, s, reduced) {
    if (!bolt) return;
    const head = bolt.querySelector('.bolt-head');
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

// The slot the wrong bolt was tapped for flashes red.
function flash(s) {
    const box = document.getElementById('letter-boxes').children[s.slot];
    if (!box) return;
    const red = document.createElement('span');
    red.className = 'screw-temp slot-flash';
    box.appendChild(red);
    red.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: s.ms, delay: s.at, fill: 'both' }).finished.then(gone(red), () => {});
}

// His bolt glows amber before he unscrews it.
function glow(copy, s, reduced) {
    if (!copy) return;
    const ring = document.createElement('span');
    ring.className = 'screw-temp screw-glow';
    copy.appendChild(ring);
    const frames = reduced
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
        : [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1.15, offset: 0.4 }, { opacity: 0.8, scale: 1, offset: 0.7 }, { opacity: 0, scale: 1.1 }];
    ring.animate(frames, { duration: s.ms, delay: s.at, fill: 'both' }).finished.then(gone(ring), () => {});
}

// His mitten taps his bolt as it glows (BACKLOG M8a: "his mitten tapping
// it"): coach.js's pointing mitten, in the panel over the plates, its
// fingertip a little up and back from the bolt's middle so the letter
// shows; from the upper left, or the upper right (mirrored) for a bolt on
// the panel's left half, so it stays on the panel. It takes no taps and
// goes when the glow ends. Reduced motion: it fades in and out where it
// taps.
function tap(board, copy, bolt, s, reduced) {
    if (!copy || !bolt) return;
    const T = F.tap;
    const left = bolt.x < 50;
    const head = copy.querySelector('.bolt-head');
    const size = head ? head.getBoundingClientRect().width : 0;
    const w = COACH.width;
    const h = w * (118 / 203);
    const dir = left ? 1 : -1;
    const at = {
        x: (parseFloat(copy.style.left) || 0) + copy.offsetWidth / 2 + dir * T.aim * size,
        y: (parseFloat(copy.style.top) || 0) + copy.offsetHeight / 2 - T.aim * size,
    };
    const turn = left ? -T.turn : T.turn;
    const flip = left ? ' scaleX(-1)' : '';
    const frame = (extra = '') => `translate(${(at.x - w * COACH.tip[0]).toFixed(1)}px, ${(at.y - h * COACH.tip[1]).toFixed(1)}px) rotate(${turn}deg)${flip} ${extra}`;
    const hand = document.createElement('img');
    hand.className = 'screw-temp screw-mitten';
    hand.src = COACH.src;
    hand.alt = '';
    hand.setAttribute('aria-hidden', 'true');
    hand.style.width = `${w}px`;
    hand.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    board.appendChild(hand);
    const away = `translate(${-T.back}px, ${-T.back}px)`;
    const frames = reduced
        ? [{ transform: frame(), opacity: 0 }, { transform: frame(), opacity: T.show, offset: 0.3 },
            { transform: frame(), opacity: T.show, offset: 0.7 }, { transform: frame(), opacity: 0 }]
        : [{ transform: frame(away), opacity: 0 }, { transform: frame(away), opacity: T.show, offset: 0.2 },
            { transform: frame(`scale(${T.press})`), opacity: T.show, offset: 0.45 },
            { transform: frame(away), opacity: T.show, offset: 0.75 }, { transform: frame(away), opacity: 0 }];
    hand.animate(frames, { duration: s.ms, delay: s.at, fill: 'both', easing: 'ease-in-out' }).finished.then(gone(hand), () => {});
}
