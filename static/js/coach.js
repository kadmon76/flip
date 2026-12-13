// coach.js — the first word's tutorial (human, 2026-10-24): on a
// player's first word ever (`state.tutorial`, main.js), a ghost mitten
// shows what to do, with no words: it carries a letter from the bench to
// the first empty slot, over and over, until the kid places a letter;
// then, once every slot is full, it taps the check dome until the kid
// does. The robot says his tutorial lines at those moments (character.js
// tutorialDrag, tutorialPress, tutorialDone). After the word the tutorial
// never comes back for that player (players.js markTutored).
//
// A new game's first-time demo (BACKLOG B-237; newgame.js needsDemo): on a
// player's first round of a new game, its first word (`state.demo`,
// main.js), the same ghost mitten shows the game by playing it. The screw
// puzzle's (screwCoach): it taps a plain bolt, which spins out to the cup,
// then the bolt of the next slot's letter, which flies to its slot, and
// then lets the kid go on. Its taps are real taps of the round's game
// (renderCoach's `onTap`, main.js onDemoTap); a tap of the kid's first
// ends a step or the demo.
//
// coachStep, dragTarget and screwCoach are pure (no DOM), so character.js
// reads the same step for the robot and a Django test runs them through
// node. renderCoach is a subscriber; it never mutates state. Its DOM
// cache is the mitten (one fixed image on <body>) and its render cache
// the step and target it last showed (and where the demo's mitten last
// pressed), so a re-render in the same step does not restart the motion;
// neither is read to decide game logic.

import { hintPlan, free } from './screw.js';

// The ghost mitten: the robot's pointing mitten (a puppet part), its
// fingertip at the target. Its numbers: shown this wide (CSS px), the
// fingertip's place in the image (fractions), its turn per step, one
// loop's length.
// The demo's numbers (BACKLOG B-237, starting values, DECISIONS
// 2026-12-13): ms before the mitten shows once the picture has locked
// (`lead`, it fades in `from` px off the bolt), its move to a bolt, its
// press (scaled to `scale`, as screwfx.js's tap), its lift after a tap
// (`release`, `lift` px up and left) and its rest there while the bolt
// spins out, before the next bolt; its fade when the demo is over (`out`);
// its turn.
export const COACH = {
    src: '/static/images/ui/robot/hand-point.png',
    width: 72,
    tip: [0.95, 0.42],
    turn: { drag: -40, press: 30 },
    loop: { drag: 2200, press: 1400 },
    demo: { lead: 450, from: [34, 46], move: 520, press: 170, release: 160, rest: 520, out: 260, lift: 10, scale: 0.88, turn: 30 },
};

// The tutorial's step for `state`: 'drag' (the word is on the TV, the kid
// has placed no letter yet), 'press' (every slot is full, the word not
// checked yet) or null (no tutorial, not on the play screen, the picture
// not tuned in yet, a letter placed but slots still empty, a wrong check
// waiting for a move, the word answered).
export function coachStep(state) {
    const current = state && state.current;
    if (!state || !state.tutorial || state.screen !== 'play' || !current || !current.word || !state.tuned) return null;
    if (current.status !== 'playing') return null;
    const placed = current.placed || [];
    if (placed.length && placed.every(Boolean)) return 'press';
    if (!placed.some((p) => p && !p.locked)) return 'drag';
    return null;
}

// Where the drag shows a letter going: the first empty slot and a bench
// tile holding that slot's right letter (not placed, not gone; the
// first such tile in tray order), else any free tile. Null when there is
// no empty slot or no free tile.
export function dragTarget(current) {
    if (!current || !current.word) return null;
    const index = (current.placed || []).findIndex((p) => !p);
    if (index === -1) return null;
    const free = (current.tray || []).filter((t) => !t.used && !t.gone);
    const tile = free.find((t) => t.letter === current.word[index]) || free[0];
    return tile ? { index, tileId: tile.id } : null;
}

// The screw puzzle's demo step for `state` (BACKLOG B-237): the bolt the
// mitten taps next, `{ kind: 'plain' | 'letter', bolt }`, or null (no
// demo, not on the play screen, not a screw word, the picture not tuned
// in yet, a tap on its way (`pressed`), a wrong bolt waiting for the next
// tap, the word answered, or the demo over: a letter of the word placed
// that was not given). The plain bolt: the first that holds a plate over
// the next letter's bolt (screw.js hintPlan's `clear`, the top plate's
// first), else, while the cup is empty, the first free plain bolt; then
// the next letter's bolt (hintPlan's `bolt`).
export function screwCoach(state) {
    const current = state && state.current;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.panel || !state.tuned || state.pressed) return null;
    if (current.status !== 'playing') return null;
    if ((current.tray || []).some((t) => t && !t.given)) return null;
    const plan = hintPlan(current);
    if (!plan) return null;
    if (plan.clear.length) return { kind: 'plain', bolt: plan.clear[0] };
    const panel = current.panel;
    if (!(panel.cup || []).length) {
        const plain = free(panel).find((id) => panel.bolts[id].letter === null);
        if (plain) return { kind: 'plain', bolt: plain };
    }
    return { kind: 'letter', bolt: plan.bolt };
}

// DOM cache: the mitten image. Render cache: the step and target it
// shows, and the point the demo's mitten last pressed (null when it is
// not showing).
let hand = null;
let shown = null;
let pressedAt = null;

function reducedMotion() {
    try {
        return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function centre(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function mitten() {
    if (hand) return hand;
    hand = document.createElement('img');
    hand.className = 'coach-hand';
    hand.src = COACH.src;
    hand.alt = '';
    hand.setAttribute('aria-hidden', 'true');
    hand.style.width = `${COACH.width}px`;
    document.body.appendChild(hand);
    return hand;
}

// Place the mitten so its fingertip is at `at`, turned `turn` degrees.
function frame(at, turn, extra = '') {
    const w = COACH.width;
    const h = w * (118 / 203);
    const x = at.x - w * COACH.tip[0];
    const y = at.y - h * COACH.tip[1];
    return `translate(${x}px, ${y}px) rotate(${turn}deg) ${extra}`;
}

function stop() {
    if (!hand) return;
    hand.getAnimations().forEach((a) => a.cancel());
    hand.style.opacity = '0';
}

// The demo's mitten (BACKLOG B-237) on bolt `step.bolt`: it fades in near
// it (or, after a tap, lifts, rests while that bolt spins out and moves
// over), presses it and then calls `onTap(bolt)`, once, if the step is
// still the one shown; then it lifts. Reduced motion: it shows at the bolt,
// still, for the same time, then taps.
function demoStep(step, key, onTap) {
    const head = document.querySelector(`#screw-panel .screw-bolt[data-bolt="${step.bolt}"] .bolt-head`);
    if (!head) {
        pressedAt = null;
        return;
    }
    const d = COACH.demo;
    const el = mitten();
    el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    const at = centre(head);
    const up = `translate(-${d.lift}px, -${d.lift}px)`;
    const down = `scale(${d.scale})`;
    const from = pressedAt;
    let frames;
    let duration;
    if (reducedMotion()) {
        el.style.transform = frame(at, d.turn);
        el.style.opacity = '0.95';
        frames = [{ opacity: from ? 0.95 : 0 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0.95 }];
        duration = (from ? d.release + d.rest : d.lead) + d.move + d.press;
    } else if (from) {
        duration = d.release + d.rest + d.move + d.press;
        const o = (ms) => ms / duration;
        frames = [
            { transform: frame(from, d.turn, down), opacity: 0.95, offset: 0 },
            { transform: frame(from, d.turn, up), opacity: 0.95, offset: o(d.release), easing: 'ease-out' },
            { transform: frame(from, d.turn, up), opacity: 0.95, offset: o(d.release + d.rest), easing: 'ease-in-out' },
            { transform: frame(at, d.turn, up), opacity: 0.95, offset: o(d.release + d.rest + d.move), easing: 'ease-in' },
            { transform: frame(at, d.turn, down), opacity: 0.95, offset: 1 },
        ];
    } else {
        duration = d.lead + d.move + d.press;
        const o = (ms) => ms / duration;
        const off = { x: at.x + d.from[0], y: at.y + d.from[1] };
        frames = [
            { transform: frame(off, d.turn, up), opacity: 0, offset: 0 },
            { transform: frame(off, d.turn, up), opacity: 0.95, offset: o(d.lead), easing: 'ease-in-out' },
            { transform: frame(at, d.turn, up), opacity: 0.95, offset: o(d.lead + d.move), easing: 'ease-in' },
            { transform: frame(at, d.turn, down), opacity: 0.95, offset: 1 },
        ];
    }
    pressedAt = at;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0.95';
    const run = el.animate(frames, { duration, fill: 'forwards' });
    run.finished.then(() => {
        if (shown !== key) return;
        onTap(step.bolt);
    }, () => {});
}

// The demo is over (its letter landed, the kid took over, the word or the
// screen changed): the mitten fades from where it is.
function demoOut() {
    pressedAt = null;
    if (!hand) return;
    const look = getComputedStyle(hand);
    const transform = look.transform;
    const opacity = Number(look.opacity) || 0;
    hand.getAnimations().forEach((a) => a.cancel());
    hand.style.transform = transform === 'none' ? '' : transform;
    hand.style.opacity = '0';
    if (opacity > 0 && !reducedMotion()) hand.animate([{ opacity }, { opacity: 0 }], { duration: COACH.demo.out });
}

// `onTap(bolt)`: the demo's tap of a bolt (main.js onDemoTap), BACKLOG
// B-237.
export function renderCoach(state, onTap = () => {}) {
    const demo = screwCoach(state);
    if (demo || (shown && shown.startsWith('demo:'))) {
        const key = demo ? `demo:${state.current.word}:${state.current.seed}:${demo.kind}:${demo.bolt}` : null;
        if (key === shown) return;
        shown = key;
        if (demo) demoStep(demo, key, onTap);
        else demoOut();
        return;
    }
    const step = coachStep(state);
    const target = step === 'drag' ? dragTarget(state.current) : null;
    const key = step ? `${step}:${state.current.word}:${target ? `${target.index}:${target.tileId}` : ''}` : null;
    if (key === shown) return;
    shown = key;
    stop();
    if (!step) return;
    const el = mitten();
    el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    const still = reducedMotion();
    if (step === 'drag' && target) {
        const tile = document.querySelector(`.draggable-letter[data-tile-id="${target.tileId}"]`);
        const slot = document.querySelectorAll('#letter-boxes .letter-box')[target.index];
        if (!tile || !slot) return;
        const from = centre(tile);
        const to = centre(slot);
        const t = COACH.turn.drag;
        el.style.opacity = '1';
        if (still) {
            el.style.transform = frame(to, t);
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        el.animate([
            { transform: frame(from, t), opacity: 0, offset: 0 },
            { transform: frame(from, t, 'scale(0.9)'), opacity: 0.95, offset: 0.15 },
            { transform: frame(to, t, 'scale(0.9)'), opacity: 0.95, offset: 0.65, easing: 'ease-in-out' },
            { transform: frame(to, t), opacity: 0.95, offset: 0.8 },
            { transform: frame(to, t), opacity: 0, offset: 1 },
        ], { duration: COACH.loop.drag, iterations: Infinity, easing: 'ease-in-out' });
        return;
    }
    if (step === 'press') {
        const dome = document.getElementById('check-btn');
        if (!dome) return;
        const at = centre(dome);
        const t = COACH.turn.press;
        el.style.opacity = '1';
        if (still) {
            el.style.transform = frame(at, t);
            return;
        }
        el.animate([
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 0 },
            { transform: frame(at, t, 'scale(0.88)'), opacity: 0.95, offset: 0.35 },
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 0.7 },
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 1 },
        ], { duration: COACH.loop.press, iterations: Infinity, easing: 'ease-in-out' });
    }
}

// The window was resized: the targets moved, so show the step again (the
// demo's mitten from where it is now).
export function resetCoach() {
    if (shown && shown.startsWith('demo:')) {
        stop();
        pressedAt = null;
    }
    shown = null;
}
