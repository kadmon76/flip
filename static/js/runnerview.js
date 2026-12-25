// runnerview.js — the runner on the play screen (BACKLOG B-239, M8b;
// PROGRESSION.md "Games"; runner.js is its pure part), in both its modes:
// gates mode and the letters mode (BACKLOG B-261, M8d; letterrun.js is its
// pure part; TRACK_GAMES): the test track in
// the bench's place (#runner-track: under the rail, above the console, the
// bench's own box; game.css keyed on body[data-game="runner"] and
// body[data-game="letters"] shows it and
// hides the bench and the lever), its three lanes split by two brass guide
// rails, the cream dashes on the lane floors scrolling while a row rolls,
// the row of gates (#runner-gates), and the robot lifted onto the track: his
// two layers (.robot and .robot-hands, inside .console) placed together on
// his lane's middle at RUN.runnerX of the track's width, his whole puppet
// about TRACK.robotH px tall, sliding between lanes in RUN.slideMs (a CSS
// transition, game.css; none under reduced motion).
//
// A subscriber after card.js (renderRunner); it never mutates state and
// keeps only a DOM cache (`built`: the track's lanes, the row of gates it
// drew and the track's geometry, measured from the DOM on every render and
// on resize). Every frame main.js calls renderRunClock (from gsap.ticker,
// as bossview.js's clock): the row's place from runner.js rowAt (time,
// never a per-frame setState). A lane is its own tap target, its full width
// and height: a tap steers him there, a swipe up or down moves him one lane
// (`taps.onLane`, `taps.onSwipe`; main.js, through its `tap`); the robot and
// the gates take no taps. Its own motion is plain (BACKLOG B-239): the rows
// roll, the dashes scroll (fast at the row's speed while it rolls, slower
// once the word is answered: TRACK.calm, BACKLOG B-240), he slides, a right
// sign flips up and turns teal, a wrong one flashes red, the hint sign
// glows amber; the feel's one-shots (his rise, lean, bump and zip, the
// puffs, the flash, the sparks, the letters flying to the slots) are
// runnerfx.js's (B-240), which reads TRACK's timeline numbers.
//
// The look (DECISIONS 2026-12-14, starting values): drawn in code (CSS, lit
// from the upper left, in the palette), a new scene object until a design
// pass. A gate is a brass frame the lane's height on two posts striped amber
// and charcoal (hazard stripes), holding a cream enamel sign (a brass rim,
// two rivets) with its word in Andika Bold, lowercase, ink, as large as
// fits (TRACK.font: 24px down to 18px). No text but the words on the signs:
// the picture's word and two other words of its theme (DESIGN "Words on
// screen"); labels are aria only. In the letters mode (BACKLOG B-261,
// DECISIONS 2026-12-24) a gate holds one letter in place of the sign: a
// cream clay letter block (the bench's block look, TRACK.block px, Andika
// Bold, ink) hanging from the brass bar on two short brass rods, the gate
// as narrow as the block allows (letterGateWidth); its classes are the
// signs' (signsOf): the caught one's bar teal and its block gone (a copy
// of it flies into its slot and its rods flip up empty, runnerfx.js,
// B-262), a wrong one red, the hinted one glowing amber, the revealed one
// amber.

import { RUN, rowAt, rowMs } from './runner.js';

const $ = (id) => document.getElementById(id);

// The track's numbers (starting values the human tunes):
//   rail          a guide rail between two lanes (px)
//   robotH        his whole puppet, the top of his cap to his base ring, at
//                 most (px)
//   robotPad      kept clear above and below him in his lane (px), so a
//                 lane under robotH + 2 robotPad shrinks him
//   top, base     his cap's top and his base ring's bottom on the puppet's
//                 canvas (puppet px, character.js's 505 canvas)
//   centre        the point of the canvas on his lane's middle (puppet px):
//                 his head's and body's middle across, a little under his
//                 middle down, so his pop (character.js TIMING.pop, on his
//                 float) stays in his lane and the 4px under the rail
//   reach         his right side at rest (his right mitten), right of his
//                 centre (puppet px)
//   nose          a row stops this far from his right side (px)
//   edge          a row at the right edge stands this far inside it (px)
//   font          a sign's word: as large as fits, max down to min (px)
//   text          the widest word on a sign (px); a row's signs are all as
//                 wide as its widest word's
//   pad           a sign's room left and right of its word (px)
//   post          a gate's post (px)
//   rim           a sign's brass rim (px)
//   enterMs       a row slides in from past the right edge as it appears
//   holdMs        a wrong pass (or nobody steering): the row stands at him
//                 while the sign he hit flashes, then flips up
//   revealMs      a reveal: the row stands at him while he bumps the wrong
//                 sign, slides into the right lane and pauses (runnerfx.js
//                 RUNFX.bump.ms + RUN.slideMs + RUNFX.reveal.pause, BACKLOG
//                 B-240), then he passes it as a right one
//   revealSlideAt a reveal: his slide into the right lane waits for his
//                 bump (RUNFX.bump.ms; game.css --run-slide-at)
//   rightFlipAt   a pass: the right sign flips up this long after he
//                 reaches it (game.css --run-right; on a reveal after
//                 revealMs, --run-reveal)
//   flipMs        a sign flipping up
//   exitMs        then the row rolls off past him, out of the track's left
//                 edge, before the next one (RUN.gapMs) comes
//   dash          the dashes' (and the guide rails' rivets') period (px);
//                 they scroll at the rolling row's own speed
//   calm          once the word is answered they scroll on at this share
//                 of it (BACKLOG B-240; runnerfx.js's puffs slow as much)
//   swipe         a swipe moves him one lane: at least this far up or down
//                 (px), more up or down than across
//   block         the letters mode's letter block on a gate (px; BACKLOG
//                 B-261: game.css's .gate-block, 44px, Andika Bold 30px)
//   blockGap      between the block and a post (px)
export const TRACK = {
    rail: 4,
    robotH: 72,
    robotPad: 3,
    top: 62,
    base: 420,
    centre: [241, 233],
    reach: 152,
    nose: 2,
    edge: 4,
    font: { max: 24, min: 18 },
    text: 104,
    pad: 9,
    post: 7,
    rim: 2,
    enterMs: 320,
    holdMs: 360,
    revealMs: 660,
    revealSlideAt: 180,
    rightFlipAt: 80,
    flipMs: 200,
    exitMs: 500,
    dash: 32,
    calm: 0.35,
    swipe: 28,
    block: 44,
    blockGap: 3,
};

// The games played on the track (games.js ids): the runner's gates mode
// (BACKLOG B-239) and its letters mode (BACKLOG B-261).
export const TRACK_GAMES = ['runner', 'letters'];

// Whether a round of game `id` plays on the track.
export const onTrack = (id) => TRACK_GAMES.includes(id);

// --- The pure part (no DOM) ---

// The lanes of a track `height` px tall: each lane's height and top (px),
// RUN.lanes of them, TRACK.rail apart.
export function lanesOf(height) {
    const h = Math.max(0, (height - (RUN.lanes - 1) * TRACK.rail) / RUN.lanes);
    return { h, tops: Array.from({ length: RUN.lanes }, (_, i) => i * (h + TRACK.rail)) };
}

// His size in a lane `laneH` px tall: px per puppet px, so his whole puppet
// (TRACK.top to TRACK.base) is TRACK.robotH px tall, or less in a lane too
// short for that with TRACK.robotPad above and below.
export function robotScale(laneH) {
    const tall = Math.max(0, Math.min(TRACK.robotH, laneH - 2 * TRACK.robotPad));
    return tall / (TRACK.base - TRACK.top);
}

// The track's geometry for a track `width` x `height` px: its lanes, his
// scale and centre across (RUN.runnerX of the width), and his front, where
// a row reaching him stops (his right side, TRACK.reach, and TRACK.nose).
export function geometry(width, height) {
    const lanes = lanesOf(height);
    const scale = robotScale(lanes.h);
    const cx = RUN.runnerX * width;
    return { width, height, lanes, scale, cx, front: cx + TRACK.reach * scale + TRACK.nose };
}

// Where his puppet's canvas goes on the track (its top left, px) for him in
// lane `lane` of geometry `geo`: his centre (TRACK.centre) on `cx` and on
// the lane's middle.
export function robotSpot(geo, lane) {
    const top = geo.lanes.tops[Math.max(0, Math.min(RUN.lanes - 1, lane))] || 0;
    return {
        x: geo.cx - TRACK.centre[0] * geo.scale,
        y: top + geo.lanes.h / 2 - TRACK.centre[1] * geo.scale,
    };
}

// A row's signs, from its widest word's width `widest` at TRACK.font.max px:
// the font size that fits it in TRACK.text (no larger than max, no smaller
// than min) and the width of the word box then.
export function signFit(widest) {
    const { max, min } = TRACK.font;
    if (!(widest > 0)) return { font: max, text: 0 };
    const font = Math.max(min, Math.min(max, (max * TRACK.text) / widest));
    return { font, text: (widest * font) / max };
}

// A gate's width (px) for a word box `text` px wide: its sign (the word,
// its room, its rim) between its two posts.
export function gateWidth(text) {
    return text + 2 * (TRACK.pad + TRACK.rim + TRACK.post);
}

// A letters mode gate's width (px; BACKLOG B-261): as narrow as its letter
// block allows, the block (TRACK.block) and TRACK.blockGap each side of it
// between its two posts.
export function letterGateWidth() {
    return TRACK.block + 2 * (TRACK.blockGap + TRACK.post);
}

// How the row of `current` (a runner word) has passed him: 'right' (the
// right gate: the word answered), 'wrong' (another gate he was steered
// into), 'idle' (another gate, nobody steering), 'reveal' (the word
// revealed); null while it has not passed. From main.js's `lastPass`.
export function passKind(current) {
    const row = current && current.row;
    if (!row || !row.passed) return null;
    if (current.status === 'revealed') return 'reveal';
    const last = current.lastPass;
    return last && last.seq === row.seq ? last.kind : 'idle';
}

// The x (px) of a row's gates' left edge on the track at `p` (runner.js
// rowAt: 0 at the right edge, 1 at him, rolling on past him), for a row
// `ms` long (rowMs) that passed `kind` (passKind; null: not yet), its gates
// `gw` px wide, on geometry `geo`: from TRACK.edge inside the right edge to
// his front; there a passed row stands while its sign flashes or he bumps
// and slides in (TRACK.holdMs, TRACK.revealMs; a right one does not
// stand), then rolls
// off past the left edge in TRACK.exitMs, faster and faster. A row that
// reached him and has not passed yet stands at his front.
export function gateX(p, kind, ms, gw, geo) {
    const front = geo.front;
    const start = Math.max(front, geo.width - gw - TRACK.edge);
    if (p <= 1) return start + (front - start) * Math.max(0, p);
    if (!kind) return front;
    const since = (p - 1) * ms;
    const hold = kind === 'right' ? 0 : kind === 'reveal' ? TRACK.revealMs : TRACK.holdMs;
    if (since <= hold) return front;
    const e = Math.min(1, (since - hold) / TRACK.exitMs);
    return front - (front + gw + 8) * e * e;
}

// The class of each lane's sign on the row of `current` (top lane first;
// '' for none; a letters word's gates take the same, BACKLOG B-261): the right sign 'is-right' once it is passed (flips up,
// teal), 'is-revealed' on a reveal (flips up, amber), else 'is-hint' while
// his hint is on (glows amber); the sign he hit on a wrong pass 'is-wrong'
// (flashes red, then flips up), on a pass nobody steered 'is-bumped' (flips
// up).
export function signsOf(current) {
    const row = current && current.row;
    if (!row) return [];
    const kind = passKind(current);
    const last = current.lastPass && current.lastPass.seq === row.seq ? current.lastPass : null;
    return row.words.map((word, lane) => {
        if (lane === row.right) {
            if (kind === 'right') return 'is-right';
            if (kind === 'reveal') return 'is-revealed';
            return current.hint ? 'is-hint' : '';
        }
        if (last && last.lane === lane && (last.kind === 'wrong' || last.kind === 'idle')) return last.kind === 'wrong' ? 'is-wrong' : 'is-bumped';
        return '';
    });
}

// Whether the row of `current` shows on the track: once it has appeared
// (runner.js startRow, at the picture's lock; a waiting row), and after it
// has passed. A new word's first row does not show during the tune-in.
export function rowShown(row) {
    return !!row && (Number.isFinite(row.startAt) || row.waiting || row.passed);
}

// Whether the track runs at `now` (its dashes scroll): a row has left the
// right edge and is not waiting or held; once the word is answered it runs
// on, calmer (BACKLOG B-240: dashSpeed).
export function running(current, now) {
    const row = current && current.row;
    if (!row || row.waiting || Number.isFinite(row.heldAt) || !Number.isFinite(row.startAt)) return false;
    return now >= row.startAt;
}

// Whether `current` (a runner word) is answered: correct or revealed.
const answered = (current) => current.status === 'correct' || current.status === 'revealed';

// The dashes' speed (px per ms): the row's own (rowSpeed) while the word
// is played, TRACK.calm of it once it is answered (BACKLOG B-240).
export function dashSpeed(current, gw, geo) {
    const speed = rowSpeed(current.row, gw, geo);
    return answered(current) ? speed * TRACK.calm : speed;
}

// The row's own speed (px per ms) from the right edge to him, for its
// gates `gw` px wide on geometry `geo`: the dashes scroll at it while the
// word is played (dashSpeed: TRACK.calm of it once answered, BACKLOG B-240).
export function rowSpeed(row, gw, geo) {
    const start = Math.max(geo.front, geo.width - gw - TRACK.edge);
    return (start - geo.front) / rowMs(row);
}

// The row's key: a new word (its seed) or a new row of it (its seq) draws
// a new row of gates.
export const rowKey = (current) => `${current.seed}:${current.word}:${current.row.seq}`;

// --- The render ---

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function make(tag, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
}

// DOM cache: the track's lanes and guide rails (made once), the row of
// gates last drawn ({ key, el, inner, gates, gw, entered, speed }), the
// track's geometry (measured on every render) and whether his two layers
// are placed on it (`placed`). Rebuilt from state; never read to decide
// game logic.
let built = null;

// The lane a tap's target is in, or null.
function laneOf(target) {
    const lane = target && target.closest ? target.closest('.runner-lane') : null;
    return lane ? Number(lane.dataset.lane) : null;
}

// The track's lanes and guide rails, and its taps: a tap on a lane (its
// gate included: the gates take none) steers him there, a swipe up or
// down moves him one lane. The gesture under way lives in the listeners'
// own closure.
function buildTrack(track, taps) {
    const gates = $('runner-gates') || make('div', 'runner-gates');
    gates.id = 'runner-gates';
    gates.innerHTML = '';
    gates.setAttribute('aria-hidden', 'true');
    track.innerHTML = '';
    const lanes = [];
    for (let i = 0; i < RUN.lanes; i++) {
        const lane = make('button', 'runner-lane');
        lane.type = 'button';
        lane.dataset.lane = String(i);
        lane.setAttribute('aria-label', `Lane ${i + 1}`);
        track.appendChild(lane);
        lanes.push(lane);
    }
    const guides = [];
    for (let i = 0; i < RUN.lanes - 1; i++) {
        const guide = make('div', 'runner-guide');
        guide.setAttribute('aria-hidden', 'true');
        track.appendChild(guide);
        guides.push(guide);
    }
    track.appendChild(gates);
    track.style.setProperty('--run-hold', `${TRACK.holdMs}ms`);
    track.style.setProperty('--run-right', `${TRACK.rightFlipAt}ms`);
    track.style.setProperty('--run-reveal', `${TRACK.revealMs + TRACK.rightFlipAt}ms`);
    track.style.setProperty('--run-flip', `${TRACK.flipMs}ms`);
    track.style.setProperty('--run-dash', `${TRACK.dash}px`);

    let start = null;
    track.addEventListener('pointerdown', (e) => {
        start = { id: e.pointerId, x: e.clientX, y: e.clientY, lane: laneOf(e.target) };
    });
    track.addEventListener('pointerup', (e) => {
        if (!start || start.id !== e.pointerId) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const { lane } = start;
        start = null;
        if (Math.abs(dy) >= TRACK.swipe && Math.abs(dy) > Math.abs(dx)) taps.onSwipe(dy > 0 ? 1 : -1);
        else if (lane !== null) taps.onLane(lane);
    });
    track.addEventListener('pointercancel', () => {
        start = null;
    });
    // a lane chosen from the keyboard (Enter or Space on it: a click with
    // no pointer)
    track.addEventListener('click', (e) => {
        if (e.detail !== 0) return;
        const lane = laneOf(e.target);
        if (lane !== null) taps.onLane(lane);
    });
    return { track, lanes, guides, gates, row: null, geo: null, placed: false };
}

// The row of gates of `current`: one gate per lane with a word, each a
// brass frame on two hazard-striped posts holding a cream sign with its
// word; the signs' word as large as fits the row's widest (signFit, all of
// a row's gates as wide). A letters word's (BACKLOG B-261): each gate
// (`is-letter`) holds its letter on a letter block hanging from the bar on
// two brass rods, every gate letterGateWidth wide.
function buildRow(current) {
    const letters = current.letters === true;
    const el = make('div', 'runner-row');
    const inner = make('div', 'runner-row-in');
    el.appendChild(inner);
    const gates = current.row.words.map((word, lane) => {
        if (typeof word !== 'string') return null;
        const gate = make('div', letters ? 'runner-gate is-letter' : 'runner-gate');
        gate.dataset.lane = String(lane);
        gate.append(make('span', 'gate-post gate-post-l'), make('span', 'gate-post gate-post-r'), make('span', 'gate-bar'));
        if (letters) {
            const block = make('span', 'gate-block');
            block.textContent = word;
            gate.append(make('span', 'gate-hang'), block);
        } else {
            const sign = make('span', 'runner-sign');
            const text = make('span', 'sign-word');
            text.textContent = word;
            sign.appendChild(text);
            gate.appendChild(sign);
        }
        inner.appendChild(gate);
        return gate;
    });
    built.gates.replaceChildren(el);
    // the widest sign until the words are measured
    const row = { key: rowKey(current), el, inner, gates, gw: letters ? letterGateWidth() : gateWidth(TRACK.text), entered: false };
    el.style.setProperty('--gate-w', `${row.gw}px`);
    if (letters) return row;
    fitRow(row);
    // fitted again once the web fonts are in, if they were not yet
    if (document.fonts && document.fonts.status !== 'loaded') {
        document.fonts.ready.then(() => {
            if (built && built.row === row) fitRow(row);
        });
    }
    return row;
}

// The signs' size: measured at TRACK.font.max, then fitted (signFit).
function fitRow(row) {
    row.el.style.setProperty('--sign-font', `${TRACK.font.max}px`);
    const words = row.gates.filter(Boolean).map((g) => g.querySelector('.sign-word'));
    const widest = Math.max(0, ...words.map((w) => w.offsetWidth));
    if (!(widest > 0)) return;
    const fit = signFit(widest);
    row.gw = gateWidth(fit.text);
    row.el.style.setProperty('--sign-font', `${fit.font.toFixed(2)}px`);
    row.el.style.setProperty('--gate-w', `${row.gw.toFixed(1)}px`);
}

// His two layers on the track, at `spot` (robotSpot) and scale `scale`:
// both get the same place and the same --ppx, so they move as one; placed
// at once the first time (no slide in from his place behind the console;
// runnerfx.js raises him). On a reveal (`revealed`) his slide into the
// right lane waits for his bump (TRACK.revealSlideAt, BACKLOG B-240).
function placeRobot(spot, scale, revealed) {
    const console = document.querySelector('#screen-play .console');
    const layers = [document.querySelector('#screen-play .robot'), document.querySelector('#screen-play .robot-hands')];
    if (!console || layers.some((el) => !el)) return;
    const c = console.getBoundingClientRect();
    const t = built.track.getBoundingClientRect();
    const x = t.left - c.left + spot.x;
    const y = t.top - c.top + spot.y;
    const first = !built.placed;
    for (const el of layers) {
        if (first) el.style.transition = 'none';
        el.style.setProperty('--ppx', `${scale.toFixed(4)}px`);
        el.style.setProperty('--run-slide', `${RUN.slideMs}ms`);
        el.style.setProperty('--run-slide-at', `${revealed ? TRACK.revealSlideAt : 0}ms`);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    if (first) {
        void layers[0].offsetWidth;
        for (const el of layers) el.style.transition = '';
    }
    built.placed = true;
}

// Off a runner round: his layers back behind the console (their inline
// place and size gone), the row of gates gone.
function unplace() {
    if (!built) return;
    if (built.placed) {
        for (const el of [document.querySelector('#screen-play .robot'), document.querySelector('#screen-play .robot-hands')]) {
            if (!el) continue;
            el.style.removeProperty('--ppx');
            el.style.removeProperty('--run-slide');
            el.style.removeProperty('--run-slide-at');
            el.style.removeProperty('transform');
            el.style.removeProperty('transition');
        }
        built.placed = false;
    }
    if (built.row) {
        built.gates.replaceChildren();
        built.row = null;
    }
    built.track.classList.remove('is-rolling');
}

// The dashes and the rivets scroll at `speed` (dashSpeed: the row's own,
// calmer once the word is answered): their CSS animations (game.css
// runner-dash, runner-rivets: TRACK.dash px per second) sped up or slowed
// down to it, keeping their place.
function setDashSpeed(speed) {
    const rate = Math.max(0, speed * 1000 / TRACK.dash);
    if (!built.track.getAnimations) return;
    for (const a of built.track.getAnimations({ subtree: true })) {
        if (a.animationName === 'runner-dash' || a.animationName === 'runner-rivets') {
            if (Math.abs(a.playbackRate - rate) > 0.001) a.playbackRate = rate;
        }
    }
}

// The runner's play screen from `state` (a subscriber after card.js):
// `taps` { onLane(lane), onSwipe(dir) }.
export function renderRunner(state, taps) {
    const track = $('runner-track');
    if (!track) return;
    const { current } = state;
    const on = state.screen === 'play' && state.round && onTrack(state.round.game) && !!current.word && !!current.row;
    if (!on) {
        unplace();
        return;
    }
    if (!built || built.track !== track) built = buildTrack(track, taps);
    const box = track.getBoundingClientRect();
    if (!(box.width > 0) || !(box.height > 0)) return;
    built.geo = geometry(box.width, box.height);
    const { lanes } = built.geo;
    built.lanes.forEach((lane, i) => {
        lane.style.top = `${lanes.tops[i].toFixed(1)}px`;
        lane.style.height = `${lanes.h.toFixed(1)}px`;
    });
    built.guides.forEach((guide, i) => {
        guide.style.top = `${(lanes.tops[i] + lanes.h).toFixed(1)}px`;
    });

    if (!built.row || built.row.key !== rowKey(current)) built.row = buildRow(current);
    const row = built.row;
    row.gates.forEach((gate, lane) => {
        if (!gate) return;
        gate.style.top = `${lanes.tops[lane].toFixed(1)}px`;
        gate.style.height = `${lanes.h.toFixed(1)}px`;
    });
    const signs = signsOf(current);
    row.gates.forEach((gate, lane) => {
        if (!gate) return;
        for (const cls of ['is-right', 'is-revealed', 'is-hint', 'is-wrong', 'is-bumped']) gate.classList.toggle(cls, signs[lane] === cls);
    });
    // a row not shown yet keeps its box (visibility), so its signs can be
    // measured
    const shown = rowShown(current.row);
    row.el.classList.toggle('is-away', !shown);
    if (shown && !row.entered) {
        row.entered = true;
        // it slides in from past the right edge (a fade under reduced
        // motion); clipped by the track
        if (reducedMotion()) row.inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TRACK.enterMs });
        else row.inner.animate([{ transform: `translateX(${(row.gw + TRACK.edge + 8).toFixed(1)}px)` }, { transform: 'none' }], { duration: TRACK.enterMs, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    }
    setDashSpeed(dashSpeed(current, row.gw, built.geo));
    placeRobot(robotSpot(built.geo, current.lane), built.geo.scale, current.status === 'revealed');
    renderRunClock(state, performance.now());
}

// Every frame (main.js, gsap.ticker): the row's place from its clock
// (runner.js rowAt; gateX) and whether the track runs (its dashes).
export function renderRunClock(state, now) {
    if (!built || !built.row || !built.geo || state.screen !== 'play') return;
    const { current } = state;
    if (!current.row || built.row.key !== rowKey(current)) return;
    const { row } = built;
    const x = gateX(rowAt(current.row, now), passKind(current), rowMs(current.row), row.gw, built.geo);
    row.el.style.transform = `translateX(${x.toFixed(1)}px)`;
    built.track.classList.toggle('is-rolling', running(current, now));
}
