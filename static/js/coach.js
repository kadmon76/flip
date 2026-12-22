// coach.js — the first word's tutorial (human, 2026-10-24): on a
// player's first word ever (`state.tutorial`, main.js), a ghost mitten
// shows what to do, with no words: it carries a letter from the bench to
// the first empty slot, over and over, until the kid places a letter;
// then, once every slot is full, it taps the check dome until the kid
// does. The robot says his tutorial lines at those moments (character.js
// tutorialDrag, tutorialPress, tutorialDone). After the word the tutorial
// never comes back for that player (players.js markTutored).
//
// A new game's first-time demo (BACKLOG B-237, B-241; newgame.js
// needsDemo): on a player's first round of a game with a demo
// (newgame.js DEMOS), its first word (`state.demo`, main.js), the same
// ghost mitten shows the game. Its step is the round's game's (demoCoach,
// by `state.round.game`). The screw puzzle's (screwCoach, B-248, which
// redoes B-237's): it taps a plain bolt, which spins out to the cup, then
// the bolt of the word's first letter, which flies to its slot, then a
// later letter of the word, which goes to the tray, then the next letter,
// which goes in and snaps the tray's letter in after it, and then lets the
// kid go on (no step fills the word's last slot, screw.js demoTaps; the
// demo round serves a 4+ letter word first, screw.js demoFirst); its taps are real taps of the round's game (renderCoach's
// `onTap`, main.js onDemoTap), and a tap of the kid's first ends a step or
// the demo. The runner's (runnerCoach, B-241): the word's first row waits at
// the track's right edge (main.js onTuned, runner.js startRow's `wait`)
// and the mitten taps the right gate's lane, over and over, until the kid
// taps a lane; then the row runs. Its taps only show the kid where to tap
// (they are no taps of the game), so the kid's own tap is the one that
// moves him and starts the row; the robot points at the right gate
// meanwhile (character.js runnerDemo).
//
// The first time on the menu screens (BACKLOG B-255): the first time a
// player's day's box is ready (daily.js `boxes` 0), on the theme screen,
// the mitten taps the box, over and over, until the kid opens it
// (boxCoach); the first time a player is on the lab screen with something
// they can buy, it taps the cheapest one there twice, the preview and the
// buy, over and over, until the kid taps a decoration (labCoach; main.js
// onLabTap then notes it, lab.js afterCoach). Their taps only show: the
// gears and the choice are the kid's.
//
// coachStep, dragTarget, screwCoach, runnerCoach, demoCoach, boxCoach,
// labCoach and menuCoach are pure (no DOM), so character.js reads the same
// step for the robot and a Django test runs them through node.
// renderCoach is a subscriber; it
// never mutates state. Its DOM cache is the mitten (one fixed image on
// <body>) and its render cache the step and target it last showed (and
// where the screw demo's mitten last pressed, and where the menu mitten
// was placed, so it follows a scroll: followCoach), so a re-render in the
// same step does not restart the motion; neither is read to decide game
// logic.

import { free, spelled } from './screw.js';
import { boxState, clean as cleanDay } from './daily.js';
import { firstToBuy, clean as cleanLab } from './lab.js';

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
// The runner's demo (BACKLOG B-241, starting values, DECISIONS
// 2026-12-14): once its row has slid in, the mitten comes as the screw
// demo's does (`demo.lead`, `demo.from`, `demo.move`) to its fingertip
// `inset` px inside the left edge of the right gate's sign, at its middle
// (pointing at the word, the hand over the lane before it, the word left
// readable), turned `turn`; then it taps there on a loop of `loop` ms, as
// the tutorial's taps at the dome (pressed to `demo.scale`, lifted
// `demo.lift` px). Reduced motion: still there, fading in and out on the
// tutorial's `loop.drag`.
// The first time on the menu screens (BACKLOG B-255, starting values,
// DECISIONS 2026-12-22): `wait` ms after its screen shows (the screen's
// fade, screens.js FADE, so it comes once the screen is clear), the mitten
// comes as the runner demo's does (`demo.lead`, `demo.move`; from `from`
// px off its target) to its fingertip on its target, turned `turn`: the
// day's box's centre (`box`, the mitten below left of it, coming from
// below right), then taps it on a loop of `loop` ms as the tutorial's taps
// at the dome; the middle of the drawing of the cheapest decoration on the
// lab's bench (`lab`, the mitten reaching down onto it from above, so it
// stays inside the frame over the leftmost column and leaves its price
// plate in sight; its fingertip `down` of the way down the drawing's box,
// as the drawings stand on its bottom; coming from above right), then taps
// it twice on a loop
// of `loop` ms, each tap pressed
// (to `demo.scale`, as the dome's, over `demo.press` ms) at `taps` ms into
// the loop and lifted `demo.lift` px between them (the second 900 ms after
// the first, more than labview.js RETAP_MS, so it reads as two taps and
// not a double tap), then rests. Reduced motion: still on its target, fading in
// and out on the tutorial's `loop.drag`.
export const COACH = {
    src: '/static/images/ui/robot/hand-point.png',
    width: 72,
    tip: [0.95, 0.42],
    turn: { drag: -40, press: 30 },
    loop: { drag: 2200, press: 1400 },
    demo: { lead: 450, from: [34, 46], move: 520, press: 170, release: 160, rest: 520, out: 260, lift: 10, scale: 0.88, turn: 30 },
    run: { inset: 6, turn: 12, loop: 1400 },
    box: { wait: 200, turn: -40, from: [34, 46], loop: 1400 },
    lab: { wait: 200, turn: 90, from: [24, -40], down: 0.6, loop: 2600, taps: [320, 1220] },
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

// The screw puzzle's demo step for `state` (BACKLOG B-248, which redoes
// B-237's): the bolt the mitten taps next, `{ kind, bolt }`, or null (no
// demo, not on the play screen, not a screw word, the picture not tuned
// in yet, a tap on its way (`pressed`), the word not in play (spelled,
// answered or stuck), or the demo over). On the demo word, in order, each
// a free bolt, the first in the board's order: while the cup and the tray
// are empty and none of the word's letters is in, a plain bolt ('plain',
// to the cup); then its first letter ('letter', to its slot); then, with
// one letter in, the tray empty and none sent there yet, the letter after
// the next ('tray': a later letter of the word, to the tray; only when it
// is not the same letter as the next); then, with that letter alone in the
// tray, the next letter ('snap': it goes in, and the tray's letter snaps
// in after it). No step fills the word's last slot (screw.js demoTaps,
// DECISIONS 2026-12-19): the first letter only with 2 or more slots
// empty, the snap only with 3 or more (it fills two), so on a word with 3
// letters to place the demo stops with its letter in the tray and the
// kid's tap brings it in. The tray costs the demo word nothing (main.js
// onBolt, newgame.js freeMiss). screw.js makeBoard made the demo's board
// with those bolts free.
export function screwCoach(state) {
    const current = state && state.current;
    const board = state && state.round ? state.round.board : null;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.screw || !board || !state.tuned || state.pressed) return null;
    if (current.status !== 'playing' || spelled(current)) return null;
    const open = free(board);
    const bolt = (letter) => open.find((id) => board.bolts[id].letter === letter) || null;
    const step = (kind, id) => (id ? { kind, bolt: id } : null);
    const given = new Set((current.tray || []).filter((t) => t.given).map((t) => t.id));
    const placed = current.placed.filter((p) => p && !given.has(p.tileId)).length;
    const held = board.tray.filter((id) => id !== null);
    const next = current.placed.findIndex((p) => !p);
    const empty = current.placed.filter((p) => !p).length;
    const later = current.word[next + 1];
    const traySteps = !!later && later !== current.word[next];
    if (placed === 0 && !held.length) {
        if (!board.cup.length) {
            const plain = step('plain', bolt(null));
            if (plain) return plain;
        }
        return empty >= 2 ? step('letter', bolt(current.word[next])) : null;
    }
    if (placed === 1 && !held.length && !(current.trays > 0) && traySteps) return step('tray', bolt(later));
    if (placed === 1 && held.length === 1 && traySteps && empty >= 3 && board.bolts[held[0]].letter === later) return step('snap', bolt(current.word[next]));
    return null;
}

// The runner's demo step for `state` (BACKLOG B-241): `{ kind: 'tap',
// lane }`, the lane of the right gate the mitten taps, while the demo
// word's first row waits at the track's right edge for the kid's first
// tap; else null (no demo, not on the play screen, not a runner word, the
// picture not tuned in yet, the row rolling (the kid tapped a lane, so
// the demo is over), a later row, or the word answered).
export function runnerCoach(state) {
    const current = state && state.current;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.row || !state.tuned) return null;
    if (current.status !== 'playing') return null;
    const { row } = current;
    if (row.seq !== 1 || !row.waiting || row.passed) return null;
    return { kind: 'tap', lane: row.right };
}

// Each game's demo step (newgame.js DEMOS has their ids): the runner's
// and the screw puzzle's.
export const DEMO_STEPS = { runner: runnerCoach, screw: screwCoach };

// The demo's step for `state`, by the round's game (`state.round.game`,
// DEMO_STEPS; BACKLOG B-241): null for a game with no demo, or with no
// step now.
export function demoCoach(state) {
    const game = state && state.round ? state.round.game : null;
    if (typeof game !== 'string' || !Object.prototype.hasOwnProperty.call(DEMO_STEPS, game)) return null;
    return DEMO_STEPS[game](state);
}

// The first box's step for `state` (BACKLOG B-255): `{ kind: 'box' }`
// while the theme screen shows a player's day's box ready for the first
// time (daily.js boxState 'ready' with `boxes` 0: none opened yet) and its
// opening is not playing; else null (once the kid opens it, `boxes` is 1).
export function boxCoach(state) {
    if (!state || state.screen !== 'theme' || state.dayGift || !state.daily) return null;
    if (cleanDay(state.daily).boxes !== 0 || boxState(state.daily, null) !== 'ready') return null;
    return { kind: 'box' };
}

// The lab bench's step for `state` (BACKLOG B-255): `{ kind: 'buy', id }`,
// the cheapest decoration the player can buy (lab.js firstToBuy), while the
// lab screen shows and the player has not had it (lab.js `coached`, set by
// the kid's first tap on a decoration while it shows); else null (nothing
// they can buy, or had).
export function labCoach(state) {
    if (!state || state.screen !== 'lab' || !state.lab) return null;
    if (cleanLab(state.lab).coached) return null;
    const id = firstToBuy(state.lab, state.gears);
    return id ? { kind: 'buy', id } : null;
}

// The menu screens' step for `state` (they are on different screens, so
// at most one): the first box's, else the lab bench's.
export function menuCoach(state) {
    return boxCoach(state) || labCoach(state);
}

// DOM cache: the mitten image. Render cache: the step and target it
// shows, and the point the demo's mitten last pressed (null when it is
// not showing), and the point the menu mitten was placed on with its step
// (null while it is not placed; BACKLOG B-255, followCoach).
let hand = null;
let shown = null;
let pressedAt = null;
let menuAt = null;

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
    menuAt = null;
    if (!hand) return;
    hand.getAnimations().forEach((a) => a.cancel());
    hand.style.opacity = '0';
    hand.style.translate = '';
}

// The screw demo's mitten (BACKLOG B-237, B-248) on bolt `step.bolt`: it fades in
// near it (or, after a tap, lifts, rests while that bolt spins out and
// moves over), presses it and then calls `onTap(step)`, once, if the step
// is still the one shown; then it lifts. Reduced motion: it shows at the
// bolt, still, for the same time, then taps.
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
        onTap(step);
    }, () => {});
}

// The runner demo's mitten (BACKLOG B-241) on lane `step.lane`: once the
// row has slid in to the track's right edge (runnerview.js's entry on
// `.runner-row-in`), it fades in near the right gate's sign, moves onto
// it and taps it, over and over (COACH.run), until the step is gone (the
// kid tapped a lane: demoOut). Its taps call nothing: they only show the
// kid where to tap. Reduced motion: still on the sign, fading in and out.
function laneTap(step, key) {
    pressedAt = null;
    const gate = document.querySelector(`#runner-gates .runner-gate[data-lane="${step.lane}"]`);
    const el = mitten();
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0';
    if (!gate) return;
    const inner = gate.closest('.runner-row-in');
    const slid = inner ? inner.getAnimations().map((a) => a.finished.catch(() => {})) : [];
    Promise.all(slid).then(() => {
        if (shown !== key) return;
        const sign = gate.querySelector('.runner-sign') || gate;
        const r = sign.getBoundingClientRect();
        const at = { x: r.left + COACH.run.inset, y: r.top + r.height / 2 };
        const d = COACH.demo;
        const t = COACH.run.turn;
        el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
        if (reducedMotion()) {
            el.style.transform = frame(at, t);
            el.style.opacity = '1';
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        const up = `translate(-${d.lift}px, -${d.lift}px)`;
        const down = `scale(${d.scale})`;
        const off = { x: at.x + d.from[0], y: at.y + d.from[1] };
        const duration = d.lead + d.move;
        const come = el.animate([
            { transform: frame(off, t, up), opacity: 0, offset: 0 },
            { transform: frame(off, t, up), opacity: 0.95, offset: d.lead / duration, easing: 'ease-in-out' },
            { transform: frame(at, t, up), opacity: 0.95, offset: 1 },
        ], { duration, fill: 'forwards' });
        come.finished.then(() => {
            if (shown !== key) return;
            el.style.transform = frame(at, t, up);
            el.style.opacity = '0.95';
            come.cancel();
            el.animate([
                { transform: frame(at, t, up), offset: 0 },
                { transform: frame(at, t, down), offset: 0.35 },
                { transform: frame(at, t, up), offset: 0.7 },
                { transform: frame(at, t, up), offset: 1 },
            ], { duration: COACH.run.loop, iterations: Infinity, easing: 'ease-in-out' });
        }, () => {});
    });
}

// The first time's mitten on a menu screen (BACKLOG B-255): once its
// screen is clear (COACH[kind].wait), it fades in near its target (the
// day's box, or the drawing of decoration `step.id` on the lab's bench),
// moves onto it and taps it, over and over: the box once a loop, the
// decoration twice (the preview and the buy). Its taps call nothing: they
// only show the kid where to tap. Reduced motion: still on its target,
// fading in and out. A scroll carries it with its target (followCoach).
function menuTap(step, key) {
    pressedAt = null;
    const c = step.kind === 'box' ? COACH.box : COACH.lab;
    const el = mitten();
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0';
    const wait = el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: c.wait });
    wait.finished.then(() => {
        if (shown !== key) return;
        const at = menuPoint(step);
        if (!at) return;
        menuAt = { step, x: at.x, y: at.y };
        el.style.translate = '';
        const t = c.turn;
        const d = COACH.demo;
        el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
        if (reducedMotion()) {
            el.style.transform = frame(at, t);
            el.style.opacity = '1';
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        const up = frame(at, t, `translate(-${d.lift}px, -${d.lift}px)`);
        const down = frame(at, t, `scale(${d.scale})`);
        const off = { x: at.x + c.from[0], y: at.y + c.from[1] };
        const duration = d.lead + d.move;
        const come = el.animate([
            { transform: frame(off, t, `translate(-${d.lift}px, -${d.lift}px)`), opacity: 0, offset: 0 },
            { transform: frame(off, t, `translate(-${d.lift}px, -${d.lift}px)`), opacity: 0.95, offset: d.lead / duration, easing: 'ease-in-out' },
            { transform: up, opacity: 0.95, offset: 1 },
        ], { duration, fill: 'forwards' });
        come.finished.then(() => {
            if (shown !== key) return;
            el.style.transform = up;
            el.style.opacity = '0.95';
            come.cancel();
            el.animate(tapFrames(step.kind, up, down), { duration: c.loop, iterations: Infinity, easing: 'ease-in-out' });
        }, () => {});
    }, () => {});
}

// Where the menu mitten's fingertip goes for `step` now (BACKLOG B-255):
// the day's box's centre, or `COACH.lab.down` of the way down the drawing
// of decoration `step.id` on the lab's bench; null when it is not there.
function menuPoint(step) {
    const c = step.kind === 'box' ? COACH.box : COACH.lab;
    const target = step.kind === 'box'
        ? document.getElementById('day-box')
        : document.querySelector(`#lab-bench .lab-stand[data-decor="${step.id}"] .lab-item`);
    if (!target) return null;
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * (c.down || 0.5) };
}

// The page scrolled (main.js's scroll listener, as the menu robot's,
// BACKLOG B-243): the menu mitten (B-255) moves with its target, which a
// scroll carries while the mitten (fixed) stays. It is shifted by how far
// the target has moved since the mitten was placed on it (`translate`, on
// top of its animated `transform`), so its loop runs on, never restarted;
// nothing while it is not placed yet (it reads the target's box when it
// comes) or the target is gone.
export function followCoach() {
    if (!menuAt || !hand || !shown || !shown.startsWith('menu:')) return;
    const at = menuPoint(menuAt.step);
    if (!at) return;
    hand.style.translate = `${at.x - menuAt.x}px ${at.y - menuAt.y}px`;
}

// One loop of the menu mitten's taps (BACKLOG B-255; pure): the box's, the
// dome's (pressed at 0.35, lifted by 0.7); the bench's, two taps, each
// pressed over COACH.demo.press ms up to its time in COACH.lab.taps and
// lifted as long after it, then a rest. `up` and `down` its transforms
// lifted and pressed.
export function tapFrames(kind, up, down) {
    if (kind === 'box') {
        return [
            { transform: up, offset: 0 },
            { transform: down, offset: 0.35 },
            { transform: up, offset: 0.7 },
            { transform: up, offset: 1 },
        ];
    }
    const { taps, loop } = COACH.lab;
    const press = COACH.demo.press;
    const frames = [{ transform: up, offset: 0 }];
    for (const at of taps) {
        frames.push({ transform: up, offset: round4((at - press) / loop) });
        frames.push({ transform: down, offset: round4(at / loop) });
        frames.push({ transform: up, offset: round4((at + press) / loop) });
    }
    frames.push({ transform: up, offset: 1 });
    return frames;
}

const round4 = (n) => Math.round(n * 10000) / 10000;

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

// `onTap(step)`: the demo's tap of its step (main.js onDemoTap; BACKLOG
// B-237, B-248: the screw puzzle's bolt); the runner's mitten calls none
// (B-241). The demo's step is the round's game's (demoCoach).
export function renderCoach(state, onTap = () => {}) {
    // the first time on the menu screens (BACKLOG B-255): the first box,
    // the lab's bench
    const menu = menuCoach(state);
    if (menu) {
        const key = `menu:${menu.kind}:${menu.id || ''}`;
        if (key === shown) return;
        shown = key;
        stop();
        menuTap(menu, key);
        return;
    }
    if (shown && shown.startsWith('menu:')) {
        // the kid tapped it, or the screen changed: it goes
        shown = null;
        stop();
    }
    const demo = demoCoach(state);
    if (demo || (shown && shown.startsWith('demo:'))) {
        const at = demo ? (demo.kind === 'tap' ? demo.lane : demo.bolt) : null;
        // a screw word's board has the round's seed (B-248), a runner word its own
        const seed = state.current.screw && state.round && state.round.board ? state.round.board.seed : state.current.seed;
        const key = demo ? `demo:${state.current.word}:${seed}:${demo.kind}:${at}` : null;
        if (key === shown) return;
        shown = key;
        if (!demo) demoOut();
        else if (demo.kind === 'tap') laneTap(demo, key);
        else demoStep(demo, key, onTap);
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
// demo's mitten from where it is now). A scroll only moves the menu
// mitten (followCoach).
export function resetCoach() {
    if (shown && shown.startsWith('demo:')) {
        stop();
        pressedAt = null;
    }
    shown = null;
}
