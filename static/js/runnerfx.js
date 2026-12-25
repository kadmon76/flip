// runnerfx.js — the runner's feel (BACKLOG B-240, M8b; PROGRESSION.md
// "Games"; its track is runnerview.js's, its rules runner.js's). The only
// place the runner's one-shot motion starts. A state subscriber after
// runnerview.js: it compares the round's runner word with what it last
// rendered (its render cache, `last`) and plays a transition once; a
// re-render in the same state does nothing. It never mutates state. It
// plays on both of the track's games (runnerview.js TRACK_GAMES); a
// letters round's feel (BACKLOG B-261, B-262) is below the gates mode's.
// Web Animations only (no GSAP: character.js's tweens move his inner
// parts, these move the two layers round them, so neither undoes the
// other).
//   - a runner round starts: he rises from behind the console onto the
//     track (his two layers clipped at the track's bottom edge while they
//     rise into his lane), then the cream puffs start from the back of his
//     base ring, drifting back along the track
//   - the pace: the puffs run fast while a row rolls toward him and slow
//     once the word is answered (or while no row rolls); the dashes' own
//     speed is runnerview.js's, at the same calm share (TRACK.calm)
//   - a lane change: he leans toward the new lane (his nose turns to it,
//     as a car's as it changes lanes) and back within RUN.slideMs, while
//     runnerview.js slides him; his eyes and a small head turn lead it
//     (character.js runnerLane)
//   - a right pass: he zips through (a quick push forward and back), the
//     sign flips up (game.css, runnerview.js's class) with a teal flash
//     and a ring of cream and teal sparks, and the word's letters fly
//     from the sign into the slots one after another as the slots open
//     (the reveal's fly-in: motion.js flyIn's duration and stagger); then
//     celebrate.js pulses the slots (lettersLand)
//   - a wrong pass: he bumps the sign and bounces back; the sign shakes
//     (and flashes red and flips up, game.css)
//   - nobody steered: a soft bump, no red
//   - the reveal: the wrong pass's bump, then he slides himself into the
//     right lane (runnerview.js, after the bump: TRACK.revealSlideAt),
//     leaning, a pause, then he passes as on a right pass, in amber
// On a letters round (BACKLOG B-262; letterrun.js its rules), as gates
// mode's where they mean the same (his rise, the puffs, the lane lean, the
// bumps, the reveal's slide), and:
//   - a caught letter: he zips through, the gate's bar flashes teal
//     (runnerview.js's class turns it teal) and its block flies from the
//     gate into its slot (a copy of the slot's block: motion.js flyIn's
//     flight, then snap's seat, back.out(1.4)); the slot keeps its amber
//     ring, steady, while the block flies (it opens for it), and the ring
//     moves on to the next slot as the block lands; the gate's empty rods
//     flip up (game.css). No sparks per letter
//   - the word spelled: as the last letter lands, the ring of sparks
//     bursts round its slot; then celebrate.js pulses the slots
//     (catchLands)
//   - the pace: the puffs run at the row's speed (its trip, letterrun.js
//     letterMs, quickens per letter caught; the dashes are runnerview.js's,
//     at the same speed), and he leans into the run, turned toward the
//     oncoming rows, more as they quicken (leanOf), on his inner layers,
//     over the lane lean
//   - a wrong letter: gates mode's bump, the block shaking (it flashes red
//     and flips up, game.css); nobody steered: the soft bump
//   - the reveal: the bump and his slide into the right lane, the pause,
//     then he catches the row's letter in amber and the word's other empty
//     slots fill one after another, each letter flying in from the gate's
//     place (the reveal's fly-in stagger)
// His hint (the right sign's amber glow pulsing, as the dome's ready glow)
// is a CSS loop (game.css runner-hint), its period RUNFX.hint, set here.
// Reduced motion: no rise (he fades in), no puffs, no lean (at a lane
// change or into the run), no bump, no shake, no zip and no sparks; the
// flash stays (a light), the letters and the slots fade in at the same
// times (a letters word's caught block fades out of its gate and into its
// slot), and game.css turns the signs' flips into fades; the next slot's
// ring and the hint's glow are steady. The rows still roll and he changes
// lanes without sliding (runnerview.js, game.css).
// What it adds to the page (the flash, the sparks, the letters in flight)
// has the class `runner-temp` and goes when its motion ends or the word
// changes; while one is in the scene game.css clips the play screen, so
// nothing in flight can make the page scroll. The puffs (`run-puffs`, in
// his body's layer under him) go when the runner round ends; so does his
// lean into the run. The rail's motion-only classes (`run-catching` on it
// and `run-await` on the slot a letter flies to: the ring held) go as the
// letter lands or the word changes. Its sounds (audio.js runnerSound)
// play from the same plan (a wrong bump's clang; the bulb it costs
// fizzles in audio.js, BACKLOG B-246; in the letters mode the click a
// step higher per letter caught, audio.js catchSteps, and the clack as
// each caught letter lands); nothing here reads the mute: without sound
// every outcome still shows.

import { RUN, rowMs } from './runner.js';
import { TRACK, passKind, onTrack } from './runnerview.js';
import { LETTERS } from './letterrun.js';
import { MOTION } from './motion.js';
import { CANVAS } from './character.js';
import { runnerSound, catchSteps } from './audio.js';

// The numbers (ms, px and degrees; starting values the human tunes):
//   rise     a round starts: his two layers rise from under the track's
//            bottom edge to his lane, ease-out
//   lean     a lane change: `deg` toward the new lane and back, from `at`
//            (his eyes lead) for `ms`, within RUN.slideMs
//   puffs    `count` cream puffs, one every ms / count, each `ms` long at
//            the run pace: from `at` (puppet px on the 505 canvas, the back
//            of his base ring), `size` puppet px, drifting `drift` puppet
//            px (back and a little up) as they grow to `grow` and fade from
//            `show`
//   pace     the puffs' playback rate while a row rolls (`run`) and once
//            the word is answered or no row rolls (`calm`: TRACK.calm, the
//            dashes' share)
//   zip      a pass: he pushes `push` px forward and back
//   flash    the sign's flash as it flips up
//   sparks   a ring of `count` sparks bursting round the sign: from `from`
//            to `to` of its half width and half height (an ellipse)
//   letters  the letters flying from the sign into the slots: flyIn's
//            duration and stagger, its back.out(1.4) as a cubic bezier;
//            each slot opens over `box` as its letter sets off
//   bump     a wrong pass: he hits the sign (`hit` px forward), bounces
//            back `back` px by `ms`, then settles back in `settle`
//   soft     nobody steered: the soft bump, the same in small
//   shake    the sign he hit shakes ±`px` px
//   reveal   the pause after he slid into the right lane, before he passes
//   hint     the hint sign's amber glow pulse (the dome's ready glow's)
//   fade     a fade under reduced motion
// The letters mode's (BACKLOG B-262):
//   catch    a caught letter's block flies from its gate into its slot:
//            `fly` (motion.js flyIn's duration) with `ease` (GSAP's
//            power1.out, so it reads in the air), arriving
//            lifted (`lift`, the pick-up's scale, `drop` px over the slot),
//            then it seats in `snap` (motion.js snap's: a block into a
//            slot) with `snapEase` (back.out(1.4)); the reveal's other
//            letters set off `stagger` apart (flyIn's); under reduced
//            motion the flight and the seat are a `fade` (flyIn's)
//   spelled  the word spelled: RUNFX.sparks' ring bursts round its last
//            slot, from `from` to `to` of the slot's half size
//   runLean  he leans into the run: up to `deg` (at LETTERS.minMs; none at
//            LETTERS.approachMs, leanOf), turning to it over `ms` as each
//            row comes
export const RUNFX = {
    rise: { ms: 300, ease: 'ease-out' },
    lean: { deg: 8, at: 30, ms: RUN.slideMs - 30 },
    puffs: { count: 4, ms: 720, at: [204, 404], size: 36, drift: [-120, -26], grow: 2.2, show: 0.6 },
    pace: { run: 1, calm: TRACK.calm },
    zip: { push: 12, ms: 240 },
    flash: { ms: 260 },
    sparks: { count: 8, from: 0.7, to: 1.35, ms: 420 },
    letters: { ms: MOTION.flyIn.duration * 1000, stagger: MOTION.flyIn.stagger * 1000, ease: 'cubic-bezier(0.3, 1.4, 0.6, 1)', box: 160 },
    bump: { ms: 180, hit: 3, back: 14, settle: 160 },
    soft: { ms: 160, hit: 2, back: 6, settle: 140 },
    shake: { ms: 300, px: 4 },
    reveal: { pause: 300 },
    hint: { ms: 1200 },
    fade: 200,
    catch: {
        fly: MOTION.flyIn.duration * 1000,
        ease: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        lift: MOTION.pickup.scale,
        drop: 4,
        snap: MOTION.snap.duration * 1000,
        snapEase: 'cubic-bezier(0.3, 1.4, 0.6, 1)',
        stagger: MOTION.flyIn.stagger * 1000,
        fade: MOTION.flyIn.fade * 1000,
    },
    spelled: { from: 0.9, to: 2 },
    runLean: { deg: 6, ms: 400 },
};

const F = RUNFX;

// --- The pure part (no DOM) ---

// The pace of `current` (a runner word): 'run' while its row is on the
// clock and the word is not answered (it rolls toward him, or rolls off
// after a wrong pass), else 'calm' (answered, waiting for a tap, held, no
// row yet).
export function paceOf(current) {
    const row = current && current.row;
    if (!row || current.status === 'correct' || current.status === 'revealed') return 'calm';
    return !row.waiting && Number.isFinite(row.startAt) && !Number.isFinite(row.heldAt) ? 'run' : 'calm';
}

// His lean into the run on a letters row whose trip is `ms` (BACKLOG
// B-262; letterrun.js letterMs): none at LETTERS.approachMs (the word's
// first row), RUNFX.runLean.deg at LETTERS.minMs (its quickest), in a
// straight line between, never past either; none for anything that is not
// a number (degrees, 2 decimals).
export function leanOf(ms) {
    if (!Number.isFinite(ms)) return 0;
    const span = LETTERS.approachMs - LETTERS.minMs;
    const k = Math.max(0, Math.min(1, (LETTERS.approachMs - ms) / span));
    return Math.round(k * F.runLean.deg * 100) / 100;
}

// The letters caught on a letters word so far: its filled slots but the
// given one (stage 1's first letter, a `given` block in `tray`), as
// letterrun.js counts them for the rows' trip.
function caughtOf(c) {
    const given = new Set((c.tray || []).filter((t) => t.given).map((t) => t.id));
    return (c.placed || []).filter((p) => p && !given.has(p.tileId)).length;
}

// What the motion reads of `state`: null unless a runner word (of either
// mode, runnerview.js onTrack) is on the play screen; else its round, its
// key (the round, the word's place, the word), its row's seq, his lane, the
// row's right lane, the status, how its row passed (runnerview.js
// passKind), the lane of the pass, its letters' tile ids, the pace and
// whether it is a letters word (BACKLOG B-261); and its row's trip (`ms`,
// runner.js rowMs) and, on a letters word (BACKLOG B-262), the slot its
// row asks for (`slot`), the letters caught so far (`caught`), its empty
// slots (`empty`), the puffs' speed (`speed`: the row's against the
// word's first row's, LETTERS.approachMs; 1 in gates mode) and his lean
// into the run (`lean`: leanOf while the row runs, else none).
export function fxView(state) {
    if (!state || state.screen !== 'play' || !state.round || !onTrack(state.round.game)) return null;
    const c = state.current;
    if (!c || !c.word || !c.row) return null;
    const last = c.lastPass && c.lastPass.seq === c.row.seq ? c.lastPass : null;
    const letters = c.letters === true;
    const pace = paceOf(c);
    const ms = rowMs(c.row);
    return {
        round: state.roundsStarted,
        key: `${state.roundsStarted}:${state.round.index}:${c.word}`,
        word: c.word,
        seq: c.row.seq,
        lane: c.lane,
        right: c.row.right,
        status: c.status,
        pass: passKind(c),
        passLane: last ? last.lane : null,
        tiles: Array.isArray(c.tileIds) ? c.tileIds : [],
        pace,
        letters,
        ms,
        slot: letters && Number.isInteger(c.row.slot) ? c.row.slot : null,
        caught: letters ? caughtOf(c) : 0,
        empty: letters && Array.isArray(c.placed) ? c.placed.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0) : [],
        speed: letters && ms > 0 ? LETTERS.approachMs / ms : 1,
        lean: letters && pace === 'run' ? leanOf(ms) : 0,
    };
}

// The fields whose change is a transition (the rest follow from them).
const SAME = ['round', 'key', 'seq', 'lane', 'status', 'pass', 'pace', 'speed', 'lean'];

// The motion and sounds from view `prev` to `now` (fxView): { steps,
// sounds, length }. `steps` each { kind, at, ms, ... } (ms from now):
// 'rise', 'puffs' (they start), 'lean' (dir: 1 down, -1 up), 'bump' (hit,
// back, settle), 'shake' (lane), 'zip', 'flash' and 'sparks' (lane, tone
// 'teal' or 'amber'), 'letters' (lane, stagger, count); on a letters word
// (BACKLOG B-262) 'catch' (a block flying from the gate of `lane` into
// slot `slot`, its tile `tile`; `tone`; `own` the gate's own block, which
// leaves it; `hold` its slot keeps the ring until it lands) in place of
// the sign's sparks and letters, and 'ring' (the sparks round slot
// `slot`, the word spelled); `sounds` audio.js runnerSound's schedule
// ([name, seconds, ...args]); `length` ms until the last step ends.
// Nothing for a new word (the puffs run on). With `reduced` motion a
// letters word's block lands as its fade ends (catchLands), so its clack
// comes then.
export function fxPlan(prev, now, { reduced = false } = {}) {
    const plan = { steps: [], sounds: [], length: 0 };
    if (!now) return plan;
    const step = (s) => plan.steps.push(s);
    const sound = (name, ms, ...args) => plan.sounds.push([name, Math.round(ms) / 1000, ...args]);
    // he passes the right gate at `t`: he zips through, its sign flips up
    // TRACK.rightFlipAt later with the flash and the sparks, and the
    // letters set off
    const through = (t, tone) => {
        const flip = t + TRACK.rightFlipAt;
        step({ kind: 'zip', at: t, ms: F.zip.ms });
        step({ kind: 'flash', at: flip, ms: F.flash.ms, lane: now.right, tone });
        step({ kind: 'sparks', at: flip, ms: F.sparks.ms, lane: now.right, tone });
        step({ kind: 'letters', at: flip, ms: F.letters.ms, stagger: F.letters.stagger, lane: now.right, count: now.word.length });
        sound('click', flip);
    };
    // a letters word (BACKLOG B-262): he catches the row's letter at `t`,
    // zipping through; the bar flashes TRACK.rightFlipAt later with the
    // click (a step higher per letter caught, audio.js catchSteps; the
    // reveal's at the first's pitch), and the block flies into its slot,
    // landing with the clack. The kid's catch holds its slot's ring until
    // it lands, and the last one (the word spelled) bursts the sparks round
    // its slot as it lands. The reveal (amber) then flies the word's other
    // empty slots' letters in from the gate's place, RUNFX.catch.stagger
    // apart, with no clack (as classic's reveal fly-in).
    const caught = (t, tone) => {
        const flip = t + TRACK.rightFlipAt;
        const land = catchLands(reduced);
        const kid = tone === 'teal';
        const others = kid ? [] : (prev.empty || []).filter((i) => i !== now.slot);
        const slots = [now.slot, ...others].filter((i) => Number.isInteger(i));
        step({ kind: 'zip', at: t, ms: F.zip.ms });
        step({ kind: 'flash', at: flip, ms: F.flash.ms, lane: now.right, tone });
        slots.forEach((slot, k) => step({ kind: 'catch', at: t + k * F.catch.stagger, ms: land, lane: now.right, slot, tile: now.tiles[slot] || null,
            tone, own: k === 0, hold: kid }));
        sound('click', flip, kid ? catchSteps(now.caught) : 0);
        if (!kid) return;
        sound('clack', t + land);
        if (now.status === 'correct') step({ kind: 'ring', at: t + land, ms: F.sparks.ms, slot: now.slot, tone });
    };
    // he passes the right gate: a sign's (gates mode) or a letter's
    const pass = now.letters ? caught : through;
    // he hits the sign: `b` the bump's numbers (F.bump, or F.soft when
    // nobody steered: no shake); the sign (or a letters word's block) of
    // lane `lane` shakes
    const hits = (b, lane) => {
        step({ kind: 'bump', at: 0, ms: b.ms, hit: b.hit, back: b.back, settle: b.settle });
        if (lane !== null && b === F.bump) step({ kind: 'shake', at: 0, ms: F.shake.ms, lane });
    };
    if (!prev || prev.round !== now.round) {
        step({ kind: 'rise', at: 0, ms: F.rise.ms });
        step({ kind: 'puffs', at: F.rise.ms, ms: 0 });
    } else if (prev.key === now.key) {
        const passed = now.pass && !(prev.seq === now.seq && prev.pass) ? now.pass : null;
        if (passed === 'right') {
            pass(0, 'teal');
        } else if (passed === 'wrong' || passed === 'reveal') {
            hits(F.bump, now.passLane);
            // its clang; the bulb it costs fizzles (audio.js, BACKLOG B-246:
            // the low buzz that followed the clang is gone)
            sound('clang', 0);
            if (passed === 'reveal') {
                if (now.lane !== prev.lane) step({ kind: 'lean', at: TRACK.revealSlideAt, ms: F.lean.ms, dir: now.lane > prev.lane ? 1 : -1 });
                sound('whirr', TRACK.revealSlideAt, (RUN.slideMs + 120) / 1000);
                pass(TRACK.revealMs, 'amber');
            }
        } else if (passed === 'idle') {
            hits(F.soft, null);
            sound('thud', 0);
        } else if (now.lane !== prev.lane) {
            step({ kind: 'lean', at: F.lean.at, ms: F.lean.ms, dir: now.lane > prev.lane ? 1 : -1 });
            sound('whoosh', 0);
        }
    }
    plan.length = plan.steps.reduce((m, s) => Math.max(m, s.at + s.ms + (s.settle || 0) + (s.count ? (s.count - 1) * s.stagger : 0)), 0);
    plan.sounds.sort((a, b) => a[1] - b[1]);
    return plan;
}

// Ms from a right pass until the last of a `length`-letter word's letters
// has landed in its slot (celebrate.js pulses the slots then): the flip's
// wait, then one letter every stagger, each flyIn long (a fade under
// reduced motion).
export function lettersLand(length, reduced = false) {
    const n = Math.max(1, length || 0);
    return TRACK.rightFlipAt + (n - 1) * F.letters.stagger + (reduced ? F.fade : F.letters.ms);
}

// Ms from a letters word's catch until its block has landed in its slot
// (BACKLOG B-262; celebrate.js pulses the slots then on the last one,
// character.js's letterCaught glances up at it then): its flight and its
// seat (RUNFX.catch, motion.js flyIn and snap), or its fade under reduced
// motion.
export function catchLands(reduced = false) {
    return reduced ? F.catch.fade : F.catch.fly + F.catch.snap;
}

// --- Playing it ---

// Render cache: the view (fxView) the last render showed, so a transition
// can be told from a re-render.
let last = null;

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const layerEls = () => [document.querySelector('#screen-play .robot'), document.querySelector('#screen-play .robot-hands')].filter(Boolean);
// His inner layers: the puppet (his body and head) and his hands' runner
// layer (.hands-run, round .hands-in): character.js tweens neither, so
// their translate and rotate stay this module's alone.
const innerEls = () => [document.querySelector('#screen-play .puppet'), document.querySelector('#screen-play .hands-run')].filter(Boolean);
const gateEl = (lane) => document.querySelector(`#runner-gates .runner-gate[data-lane="${lane}"]`);
const gone = (el) => () => el.remove();

// His animations of kind `id` on `el` stop (a newer one replaces them).
function cancel(el, id) {
    if (!el.getAnimations) return;
    for (const a of el.getAnimations()) if (a.id === id) a.cancel();
}

// What it added and still runs, gone: the temps and the rail's
// motion-only classes (a new word), and with `all` (the runner round is
// over) the puffs and his own motion too (his lean into the run with it).
function clear(all) {
    document.querySelectorAll('.runner-temp').forEach((el) => el.remove());
    document.querySelectorAll('.run-await').forEach((el) => el.classList.remove('run-await'));
    document.querySelectorAll('.run-catching').forEach((el) => el.classList.remove('run-catching'));
    if (!all) return;
    document.querySelectorAll('.run-puffs').forEach((el) => el.remove());
    for (const el of [...layerEls(), ...innerEls()]) {
        if (!el.getAnimations) continue;
        for (const a of el.getAnimations()) if (typeof a.id === 'string' && a.id.startsWith('run-')) a.cancel();
    }
}

export function renderRunnerFx(state) {
    const now = fxView(state);
    const prev = last;
    last = now;
    if (!now) {
        if (prev) clear(true);
        return;
    }
    if (prev && SAME.every((k) => prev[k] === now[k])) return;
    if (prev && prev.key !== now.key) clear(false);
    const reduced = reducedMotion();
    const plan = fxPlan(prev, now, { reduced });
    if (plan.steps.length) play(plan, now, reduced);
    if (!prev || prev.pace !== now.pace || prev.round !== now.round || prev.speed !== now.speed) pace(now.pace, now.speed);
    const was = prev ? prev.lean : 0;
    if (was !== now.lean) runLean(was, now.lean, reduced);
    runnerSound(plan.sounds);
}

function play(plan, now, reduced) {
    plan.steps.forEach((s) => {
        if (s.kind === 'rise') rise(s, reduced);
        else if (s.kind === 'puffs') puffs(s, reduced);
        else if (s.kind === 'lean') lean(s, reduced);
        else if (s.kind === 'bump') bump(s, reduced);
        else if (s.kind === 'shake') shake(s, reduced);
        else if (s.kind === 'zip') zip(s, reduced);
        else if (s.kind === 'flash') flash(s);
        else if (s.kind === 'sparks') sparks(s, reduced);
        else if (s.kind === 'letters') letters(s, now, reduced);
        else if (s.kind === 'catch') catchFly(s, reduced);
        else if (s.kind === 'ring') ring(s, reduced);
    });
}

// He rises from behind the console onto the track: his two layers,
// clipped at the track's bottom edge, rise from under it to his lane (his
// inner layers move, so the slide's translate on the outer ones stays
// runnerview.js's). The hint glow's period is set on the track here.
// Reduced motion: his layers fade in where he stands.
function rise(s, reduced) {
    const layers = layerEls();
    const track = document.getElementById('runner-track');
    if (track) track.style.setProperty('--run-hint', `${F.hint.ms}ms`);
    if (layers.length < 2 || !track) return;
    const timing = { id: 'run-rise', duration: s.ms, delay: s.at, fill: 'backwards' };
    if (reduced) {
        layers.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], timing));
        return;
    }
    const box = layers[0].getBoundingClientRect();
    const t = track.getBoundingClientRect();
    const scale = box.height / CANVAS;
    const cut = t.bottom - box.top;
    const drop = Math.max(0, cut - TRACK.top * scale);
    const clip = `polygon(-9999px -9999px, 9999px -9999px, 9999px ${cut.toFixed(1)}px, -9999px ${cut.toFixed(1)}px)`;
    layers.forEach((el) => el.animate([{ clipPath: clip }, { clipPath: clip }], timing));
    innerEls().forEach((el) => el.animate([{ translate: `0px ${drop.toFixed(1)}px` }, { translate: '0px 0px' }], { ...timing, easing: F.rise.ease }));
    // the clip-path hides him under the track's edge but still counts for
    // the page's size: while he rises the play screen clips (a runner-temp
    // in the scene, game.css)
    const mark = document.createElement('span');
    mark.className = 'runner-temp run-mark';
    track.appendChild(mark);
    mark.animate([{ opacity: 0 }, { opacity: 0 }], { id: 'run-rise', duration: s.at + s.ms }).finished.then(gone(mark), () => {});
}

// The puffs from the back of his base ring, under him in his body's layer,
// looping from `s.at` at the run pace (pace() sets theirs). None under
// reduced motion.
function puffs(s, reduced) {
    const robot = layerEls()[0];
    if (!robot || reduced) return;
    robot.querySelectorAll('.run-puffs').forEach((el) => el.remove());
    const P = F.puffs;
    const host = document.createElement('div');
    host.className = 'run-puffs';
    host.setAttribute('aria-hidden', 'true');
    host.style.setProperty('--puff-x', String(P.at[0] - P.size / 2));
    host.style.setProperty('--puff-y', String(P.at[1] - P.size / 2));
    host.style.setProperty('--puff-size', String(P.size));
    robot.insertBefore(host, robot.firstChild);
    const dx = ((P.drift[0] / P.size) * 100).toFixed(1);
    const dy = ((P.drift[1] / P.size) * 100).toFixed(1);
    for (let i = 0; i < P.count; i++) {
        const puff = document.createElement('span');
        puff.className = 'run-puff';
        host.appendChild(puff);
        puff.animate([
            { translate: '0% 0%', scale: 0.5, opacity: 0 },
            { opacity: P.show, offset: 0.2 },
            { translate: `${dx}% ${dy}%`, scale: P.grow, opacity: 0 },
        ], { id: 'run-puff', duration: P.ms, delay: s.at + (i * P.ms) / P.count, iterations: Infinity, easing: 'ease-out' });
    }
}

// The puffs' pace: fast while a row rolls, slow once the word is answered;
// on a letters word at the row's `speed` (fxView: they quicken with the
// rows, as the dashes do, BACKLOG B-262).
function pace(kind, speed = 1) {
    const rate = (kind === 'run' ? F.pace.run : F.pace.calm) * (speed > 0 ? speed : 1);
    document.querySelectorAll('.run-puffs .run-puff').forEach((puff) => {
        if (!puff.getAnimations) return;
        for (const a of puff.getAnimations()) {
            if (a.updatePlaybackRate) a.updatePlaybackRate(rate);
            else a.playbackRate = rate;
        }
    });
}

// He leans toward his new lane and back (his nose down for a lane below,
// up for one above), about his middle (game.css).
function lean(s, reduced) {
    if (reduced) return;
    const deg = s.dir * F.lean.deg;
    innerEls().forEach((el) => {
        cancel(el, 'run-lean');
        el.animate([
            { rotate: '0deg', easing: 'ease-out' },
            { rotate: `${deg}deg`, offset: 0.4, easing: 'ease-in-out' },
            { rotate: '0deg' },
        ], { id: 'run-lean', duration: s.ms, delay: s.at });
    });
}

// He leans into the run on a letters word (BACKLOG B-262): from `from` to
// `to` degrees (leanOf), his top toward the oncoming rows (a positive
// angle turns clockwise), on his inner layers' `transform`, so the lane
// lean's `rotate` adds to it; it holds until the next change. None under
// reduced motion.
function runLean(from, to, reduced) {
    if (reduced) return;
    innerEls().forEach((el) => {
        cancel(el, 'run-pace');
        el.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
            { id: 'run-pace', duration: F.runLean.ms, easing: 'ease-in-out', fill: 'forwards' });
    });
}

// He hits the sign and bounces back, then settles where he was.
function bump(s, reduced) {
    if (reduced) return;
    const total = s.ms + s.settle;
    const frames = [
        { translate: '0px 0px', easing: 'ease-out' },
        { translate: `${s.hit}px 0px`, offset: (s.ms * 0.3) / total, easing: 'ease-out' },
        { translate: `${-s.back}px 0px`, offset: s.ms / total, easing: 'ease-in-out' },
        { translate: '0px 0px' },
    ];
    innerEls().forEach((el) => {
        cancel(el, 'run-bump');
        el.animate(frames, { id: 'run-bump', duration: total, delay: s.at });
    });
}

// The sign he hit shakes (its flash and flip are game.css's); on a letters
// word its letter block (BACKLOG B-262).
function shake(s, reduced) {
    const gate = gateEl(s.lane);
    const sign = gate ? gate.querySelector('.runner-sign') || gate.querySelector('.gate-block') : null;
    if (!sign || reduced) return;
    const p = F.shake.px;
    sign.animate([0, -p, p, -p * 0.75, p * 0.75, -p * 0.4, 0].map((x) => ({ translate: `${x}px 0px` })),
        { duration: s.ms, delay: s.at, easing: 'ease-in-out' });
}

// He zips through the gate: a quick push forward and back.
function zip(s, reduced) {
    if (reduced) return;
    innerEls().forEach((el) => {
        cancel(el, 'run-zip');
        el.animate([
            { translate: '0px 0px', easing: 'ease-out' },
            { translate: `${F.zip.push}px 0px`, offset: 0.4, easing: 'ease-in' },
            { translate: '0px 0px' },
        ], { id: 'run-zip', duration: s.ms, delay: s.at });
    });
}

// A burst over the sign of gate `lane`, in the gate (it rolls with the
// row, the track clips it): the flash's and the sparks' host.
function burstIn(lane, tone) {
    const gate = gateEl(lane);
    if (!gate) return null;
    const burst = document.createElement('span');
    burst.className = `runner-temp run-burst is-${tone}`;
    burst.setAttribute('aria-hidden', 'true');
    gate.appendChild(burst);
    return burst;
}

// The sign's flash as it flips up: teal on a right pass, amber on the
// reveal. A light: it stays under reduced motion.
function flash(s) {
    const burst = burstIn(s.lane, s.tone);
    if (!burst) return;
    const glow = document.createElement('span');
    glow.className = 'run-flash';
    burst.appendChild(glow);
    glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: s.ms, delay: s.at, fill: 'both' })
        .finished.then(gone(burst), () => {});
}

// The ring of sparks bursting round the sign (an ellipse its shape), cream
// and the tone's colour in turn. None under reduced motion.
function sparks(s, reduced) {
    if (reduced) return;
    const burst = burstIn(s.lane, s.tone);
    if (!burst) return;
    const box = burst.getBoundingClientRect();
    const rx = (burst.offsetWidth || box.width) / 2;
    const ry = (burst.offsetHeight || box.height) / 2;
    sparkRing(burst, s, rx, ry, F.sparks, 'both');
}

// RUNFX.sparks.count sparks in `burst`, a ring round its middle from
// `size.from` to `size.to` of `rx` x `ry`, cream and step `s`'s tone in
// turn, `s.ms` long from `s.at`, with `fill`; the burst goes when they
// end.
function sparkRing(burst, s, rx, ry, size, fill) {
    const n = F.sparks.count;
    const runs = [];
    for (let i = 0; i < n; i++) {
        const spark = document.createElement('span');
        spark.className = `run-spark ${i % 2 ? 'is-cream' : `is-${s.tone}`}`;
        burst.appendChild(spark);
        const a = (i / n) * 2 * Math.PI - Math.PI / 2;
        const at = (k) => `${(Math.cos(a) * rx * k).toFixed(1)}px ${(Math.sin(a) * ry * k).toFixed(1)}px`;
        const { from, to } = size;
        // out fast and bright, then they slow, shrink and fade
        runs.push(spark.animate([
            { translate: at(from), scale: 1, opacity: 1, easing: 'ease-out' },
            { translate: at(from + (to - from) * 0.75), scale: 0.85, opacity: 1, offset: 0.45, easing: 'ease-in' },
            { translate: at(to), scale: 0.4, opacity: 0 },
        ], { duration: s.ms, delay: s.at, fill }).finished);
    }
    Promise.all(runs).then(gone(burst), () => {});
}

// The word spelled (BACKLOG B-262): the ring of sparks bursts round its
// last slot as its letter lands, over the rail (a runner-temp in the play
// screen, which clips it). Its sparks wait hidden (game.css) until then,
// so `forwards` only. None under reduced motion.
function ring(s, reduced) {
    const screen = document.getElementById('screen-play');
    const rail = document.getElementById('letter-boxes');
    const box = rail && Number.isInteger(s.slot) ? rail.children[s.slot] : null;
    if (reduced || !screen || !box) return;
    const b = box.getBoundingClientRect();
    const home = screen.getBoundingClientRect();
    const burst = document.createElement('span');
    burst.className = `runner-temp run-burst run-ring is-${s.tone}`;
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${(b.left - home.left).toFixed(1)}px`;
    burst.style.top = `${(b.top - home.top).toFixed(1)}px`;
    burst.style.width = `${b.width.toFixed(1)}px`;
    burst.style.height = `${b.height.toFixed(1)}px`;
    screen.appendChild(burst);
    sparkRing(burst, s, b.width / 2, b.height / 2, F.spelled, 'forwards');
}

// A letters word's letter flies from its gate into slot `s.slot` (BACKLOG
// B-262): a copy of the slot's block (class runner-temp, over the track and
// the rail; hidden in game.css until it sets off, so `forwards` only)
// starts on the gate's block, at its size, flies to just over the slot
// (RUNFX.catch: flyIn's flight), lifted, and seats into it (snap's
// back.out(1.4)); the block in the slot shows as its copy lands. The kid's
// catch: the gate's block is gone at once (game.css), and the slot keeps
// its ring, steady, until the copy lands (`run-await` on it and
// `run-catching` on the rail, game.css), so the ring moves on to the next
// slot then. The reveal's own letter (`own`, amber) leaves its gate as it
// sets off. Reduced motion: no copy; the block in the slot fades in as it
// would set off (the gate's fades out, game.css; the reveal's here).
function catchFly(s, reduced) {
    const screen = document.getElementById('screen-play');
    const rail = document.getElementById('letter-boxes');
    if (!screen || !rail || !Number.isInteger(s.slot)) return;
    const C = F.catch;
    const box = rail.children[s.slot] || null;
    const tile = s.tile ? rail.querySelector(`[data-tile-id="${s.tile}"]`) : null;
    const gate = gateEl(s.lane);
    const block = gate ? gate.querySelector('.gate-block') : null;
    const holds = s.hold && box && tile;
    if (holds) {
        box.classList.add('run-await');
        rail.classList.add('run-catching');
    }
    const unhold = () => {
        if (!holds) return;
        box.classList.remove('run-await');
        if (!rail.querySelector('.run-await')) rail.classList.remove('run-catching');
    };
    if (s.own && !s.hold && block) {
        block.animate(reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0 }],
            { id: 'run-took', duration: reduced ? C.fade : 1, delay: s.at, fill: 'forwards' });
    }
    if (!tile) return;
    if (reduced) {
        tile.animate([{ opacity: 0 }, { opacity: 1 }], { id: 'run-land', duration: C.fade, delay: s.at, easing: 'ease-out', fill: 'backwards' })
            .finished.then(unhold, unhold);
        return;
    }
    tile.animate([{ opacity: 0 }, { opacity: 0 }], { id: 'run-land', duration: s.at + s.ms }).finished.then(unhold, unhold);
    if (!block) return;
    const rect = tile.getBoundingClientRect();
    const from = block.getBoundingClientRect();
    const home = screen.getBoundingClientRect();
    const copy = tile.cloneNode(true);
    copy.removeAttribute('data-tile-id');
    copy.classList.add('runner-temp', 'run-letter', 'run-catch');
    if (s.tone === 'amber') copy.classList.add('is-amber');
    copy.setAttribute('aria-hidden', 'true');
    const tileFont = parseFloat(getComputedStyle(tile).fontSize);
    copy.style.left = `${(rect.left - home.left).toFixed(1)}px`;
    copy.style.top = `${(rect.top - home.top).toFixed(1)}px`;
    copy.style.width = `${rect.width.toFixed(1)}px`;
    copy.style.height = `${rect.height.toFixed(1)}px`;
    if (tileFont > 0) copy.style.fontSize = `${tileFont}px`;
    screen.appendChild(copy);
    const k = from.width > 0 && rect.width > 0 ? from.width / rect.width : 1;
    const dx = (from.left + from.width / 2 - (rect.left + rect.width / 2)).toFixed(1);
    const dy = (from.top + from.height / 2 - (rect.top + rect.height / 2)).toFixed(1);
    copy.animate([
        { translate: `${dx}px ${dy}px`, scale: k, opacity: 1, easing: C.ease },
        { translate: `0px ${-C.drop}px`, scale: C.lift, opacity: 1, offset: C.fly / (C.fly + C.snap), easing: C.snapEase },
        { translate: '0px 0px', scale: 1, opacity: 1 },
    ], { id: 'run-catch', duration: s.ms, delay: s.at, fill: 'forwards' }).finished.then(gone(copy), () => {});
}

// Where each of a sign word's `n` letters is on screen (its middle): from
// the text itself where the browser measures it, else the word's box split
// evenly.
function letterSpots(el, n) {
    const r = el.getBoundingClientRect();
    const text = el.firstChild;
    const spots = [];
    for (let i = 0; i < n; i++) {
        let b = null;
        if (text && typeof document.createRange === 'function') {
            try {
                const range = document.createRange();
                range.setStart(text, i);
                range.setEnd(text, i + 1);
                b = range.getBoundingClientRect();
            } catch (e) {
                b = null;
            }
        }
        if (!b || !(b.width > 0)) b = { left: r.left + (r.width * i) / n, top: r.top, width: r.width / n, height: r.height };
        spots.push({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
    }
    return spots;
}

// The word's letters fly from the sign into the slots, one after the
// other: each slot opens as its letter sets off, and a copy of its block
// (class runner-temp, over the track and the rail) flies from the sign's
// letter, the sign's letter size, to it, landing as classic's reveal
// fly-in; the block in the slot shows as its copy lands. Reduced motion:
// each slot and its letter fade in at the same time.
function letters(s, now, reduced) {
    const screen = document.getElementById('screen-play');
    const rail = document.getElementById('letter-boxes');
    if (!screen || !rail) return;
    const gate = gateEl(s.lane);
    const word = gate ? gate.querySelector('.sign-word') : null;
    const spots = word ? letterSpots(word, now.tiles.length) : [];
    const home = screen.getBoundingClientRect();
    const signFont = word ? parseFloat(getComputedStyle(word).fontSize) : 0;
    // measured before any slot is scaled
    const items = now.tiles.map((id, i) => {
        const tile = rail.querySelector(`[data-tile-id="${id}"]`);
        const box = tile ? tile.parentElement : rail.children[i];
        return { tile, box, at: s.at + i * s.stagger, rect: tile ? tile.getBoundingClientRect() : null };
    });
    items.forEach(({ tile, box, at, rect }, i) => {
        if (box) {
            box.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }],
                { id: 'run-open', duration: reduced ? F.fade : F.letters.box, delay: at, easing: 'ease-out', fill: 'backwards' });
        }
        if (reduced || !tile || !rect || !spots[i]) return;
        tile.animate([{ opacity: 0 }, { opacity: 0 }], { id: 'run-land', duration: at + s.ms });
        const copy = tile.cloneNode(true);
        copy.removeAttribute('data-tile-id');
        copy.classList.add('runner-temp', 'run-letter');
        copy.setAttribute('aria-hidden', 'true');
        const tileFont = parseFloat(getComputedStyle(tile).fontSize);
        copy.style.left = `${(rect.left - home.left).toFixed(1)}px`;
        copy.style.top = `${(rect.top - home.top).toFixed(1)}px`;
        copy.style.width = `${rect.width.toFixed(1)}px`;
        copy.style.height = `${rect.height.toFixed(1)}px`;
        if (tileFont > 0) copy.style.fontSize = `${tileFont}px`;
        screen.appendChild(copy);
        const k = signFont > 0 && tileFont > 0 ? Math.max(0.4, Math.min(1.5, signFont / tileFont)) : 1;
        const dx = (spots[i].x - (rect.left + rect.width / 2)).toFixed(1);
        const dy = (spots[i].y - (rect.top + rect.height / 2)).toFixed(1);
        copy.animate([
            { translate: `${dx}px ${dy}px`, scale: k, opacity: 0 },
            { translate: `${dx}px ${dy}px`, scale: k, opacity: 1, offset: 0.01 },
            { translate: '0px 0px', scale: 1, opacity: 1 },
        ], { duration: s.ms, delay: at, easing: F.letters.ease, fill: 'backwards' }).finished.then(gone(copy), () => {});
    });
}
