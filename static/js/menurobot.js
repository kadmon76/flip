// menurobot.js — the robot on the menu screens (BACKLOG B-243, ROADMAP
// M10): the theme screen, the stage map and the round end, where his
// greeting, his round-end line, his key line and his theme-open line play.
// He is drawn whole and hovering from his puppet parts (his body, his head
// with the visor's eyes and scope mouth drawn in code as on the play
// screen, his eyebrows and his mittens), as the start screen and a new
// game's crate build him, about 84px from his cap to his base ring
// (MENU_ROBOT), with the DESIGN contact shadow, and he takes no taps.
//
// One puppet, in a host the three screens share (#menu-robot: fixed, the
// scene's column, overflow hidden, so he never adds to the page's scroll
// size; over the screens and under the screen fade's veil, the header and
// the frame; game.css), placed on every render from the measured boxes of
// what he stands by (MENU_SPOTS, spotOf): on the theme screen bottom left,
// beside the sticker book button; on the stage map beside the station the
// kid plays next (progress.js stations' start, startOf), in the empty half
// of its row, past the other column's stations, turned toward it and
// pointing at it (at the thief's face on it while its boss waits); on the
// round end left of the stars (game.css moves them and the stage bulbs
// right), his base about level with the stage bulbs. Hidden while a new
// game's crate plays (state.crate: the crate's robot is him), then back
// with a short fade (MENU_ROBOT.back).
//
// Alive as on the play screen, from character.js's numbers (AMBIENT): he
// floats, breathes, his mittens drift, his eyebrows bob, he blinks (now and
// then twice) and his eyes wander (not while he points). Web Animations
// only: GSAP never touches him. His moments there are character.js's
// (menuMoments, menuScript, menuRest, stagesPick, MENU_POP): each step a
// still pose swapped in with his pop and its flourish; this module only
// places and plays them, once per transition, never on a re-render, the
// screen's first one once the screen fade has cleared, stageCleared as the
// cleared stage's bulb flares (BACKLOG B-244; his cap's flash with his
// double pump) and keyEarned as the key pops in (menuStarts). While his voice plays his scope mouth draws it
// and his eyes pulse (renderMenuTalk: main.js hands it audio.js voiceWave
// every frame; character.js scopeLine, talkLights). Reduced motion: no
// float, breath, drift, bob, wander, pop or flourish; blinks and pose swaps
// only.
//
// It never mutates state. Its caches: the puppet it built (a DOM cache,
// `built`), what it last rendered (a render cache, `last`: the snapshot,
// the screen, whether he was on a menu screen and shown, the stage map's
// pick, the look he shows, when it last changed and his eyes' wander) and
// the talking's level (a render cache, `talk`). Its timers are Web
// Animations of the puppet's clock layer (`.mr-clock`), found with
// getAnimations and cancelled when he leaves. MENU_ROBOT, MENU_SPOTS,
// scaleOf, menuShown, startOf, spotOf, keyAt and menuStarts are pure; a
// Django test runs them, and the render with a stand-in DOM, through node.

import {
    snapshot, menuMoments, menuScript, menuRest, stagesPick, MENU_SCREENS, MENU_POP, NONE, AMBIENT, TIMING, CHANGE_MS,
    CANVAS, HAND_SHAPES, fxFor, pct, startDelay, scopeLine, talkLights, loudness, smoothLevel,
} from './character.js';
import { stations } from './progress.js';
import { spareDone, stageClearAt } from './celebrate.js';
import { FADE, fades } from './screens.js';

// His size and the canvas points his places are measured from (starting
// values, DECISIONS 2026-12-15, B-243): `height` px from the top of his cap
// (canvas y `cap`, head.png) to the bottom of his base ring (canvas y
// `base`, body.png), at every width (the stations, the stars and the
// buttons he stands by do not scale either); his middle at canvas x `axis`
// (PIVOT.body's). Back after a crate he fades in over `back` ms.
export const MENU_ROBOT = { height: 84, cap: 62, base: 420, axis: 241, back: 200 };

// Where he stands on each menu screen (starting values, DECISIONS
// 2026-12-15, B-243), in canvas px of his parts (the 505 canvas) and CSS
// px; his base centre (spotOf) is:
//   - theme: left of the sticker book button, `gap` px between it and his
//     waving mitten's reach (`reach`: the canvas x of its right edge, his
//     greeting's wave, HANDS.wave R), his base `floor` px above the
//     button's bottom, which is the safe area's end (so his contact shadow
//     stays inside the frame, as on the stage map);
//   - stages: beside the next station, in the empty half of its row (the
//     stations zigzag about the column's middle, so the other half of its
//     row is empty), at that half's outer edge: his outer mitten at rest
//     (`reach`: the canvas x of his left mitten's left edge and his right
//     mitten's right edge) `gap` px inside the stations' column (0: on its
//     edge, the safe area's; so his ears clear the corners of the other
//     column's stations above him even at the top of his pop), his base
//     `below` px under the station's bottom (his ear then clears the
//     station above in the other column, at 360x640 too), but at most down
//     to `floor` px above the stations' column's bottom, the safe area's
//     end (so his base ring and its contact shadow stay inside the frame
//     when the next station is in the bottom row), and never above the
//     station's own bottom; his mitten reaches into the free half toward
//     it;
//   - round-end: left of the stars, `gap` px between them and his pointing
//     mitten's reach (`reach`: HANDS.point R's right edge, his point at the
//     key), his base `below` px under the stage bulbs' row (the round
//     panel and the buttons are below him, so he never nears the safe
//     area's end there).
export const MENU_SPOTS = {
    theme: { reach: 451, gap: 8, floor: 3 },
    stages: { reach: [107, 377], gap: 0, below: 8, floor: 3 },
    'round-end': { reach: 456, gap: 4, below: 3 },
};

// CSS px per canvas px.
export function scaleOf() {
    return MENU_ROBOT.height / (MENU_ROBOT.base - MENU_ROBOT.cap);
}

// Whether he shows (pure): on a menu screen, and no new game's crate
// playing.
export function menuShown(state) {
    return MENU_SCREENS.includes(state.screen) && !state.crate;
}

// The stage map's next station (pure): progress.js stations' start for the
// theme whose map shows, { stage, boss } (boss: its boss waits), or null.
export function startOf(state) {
    const theme = (state.themes || []).find((t) => t.name === state.theme);
    if (!theme) return null;
    const start = stations(theme.stages, (state.progress || {})[theme.name]).find((s) => s.start);
    return start ? { stage: start.stage, boss: !!start.boss } : null;
}

// His base centre on menu screen `screen` (pure), { x, y } in the frame
// of `boxes`, measured boxes ({ left, top, right, bottom }): `stickers`
// (the theme screen's button), `station` and `column` (the stage map's
// next station and the stations' column), `stars` and `bulbs` (the round
// end's); on the stage map also `side`, where the station is from him.
// null when a box is missing.
export function spotOf(screen, boxes = {}) {
    const s = scaleOf();
    const R = MENU_ROBOT;
    const spot = MENU_SPOTS[screen];
    if (screen === 'theme') {
        const b = boxes.stickers;
        return b ? { x: b.left - spot.gap - (spot.reach - R.axis) * s, y: b.bottom - spot.floor } : null;
    }
    if (screen === 'round-end') {
        const { stars, bulbs } = boxes;
        return stars && bulbs ? { x: stars.left - spot.gap - (spot.reach - R.axis) * s, y: bulbs.bottom + spot.below } : null;
    }
    if (screen === 'stages') {
        const { station: b, column: c } = boxes;
        if (!b || !c) return null;
        const y = Math.min(b.bottom + spot.below, Math.max(c.bottom - spot.floor, b.bottom));
        // the station left of the middle: he stands right, the station on
        // his left
        if ((b.left + b.right) / 2 < (c.left + c.right) / 2) {
            return { x: c.right - spot.gap - (spot.reach[1] - R.axis) * s, y, side: 'left' };
        }
        return { x: c.left + spot.gap + (R.axis - spot.reach[0]) * s, y, side: 'right' };
    }
    return null;
}

// Seconds after the round end shows when the key it earned pops in
// (pure; celebrate.js popKey's delay): after the stars, the spare bulb's
// pop when the round earned one, and, when it cleared its stage, the stage
// bulb's flare (celebrate.js stageClearAt, BACKLOG B-244).
export function keyAt(stars, spare, cleared) {
    return cleared ? stageClearAt(stars, spare, true).key : spareDone(stars, spare);
}

// When each of `moments` starts on a menu screen (pure; menuScript's `at`):
// the first once the screen fade has cleared when the screen just changed
// (`faded`: screens.js FADE.ms; so his pop is seen), stageCleared as the
// cleared stage's bulb flares (celebrate.js stageClearAt's flare, after
// the stars and the spare bulb; BACKLOG B-244), but not before the fade
// has cleared, keyEarned as the key pops in (keyAt, from the round end's
// `stars`, `spare` and `cleared`), any other when the one before takes its
// last step (null).
export function menuStarts(moments, { faded = false, stars = 0, spare = false, cleared = false } = {}) {
    const fade = faded ? FADE.ms / 1000 : 0;
    return moments.map((m, i) => {
        if (m === 'keyEarned') return keyAt(stars, spare, cleared);
        if (m === 'stageCleared') return Math.max(fade, stageClearAt(stars, spare, false).flare);
        if (i === 0) return fade;
        return null;
    });
}

// --- Render ---

// DOM cache: the puppet built in #menu-robot, its parts by name. Made once;
// never read to decide anything.
let built = null;

// Render cache: what it last rendered (the snapshot, to tell a moment from
// a re-render; the screen; whether he was on a menu screen and shown; the
// stage map's pick; the look he shows now, when it last changed
// (performance.now() ms, to keep changes CHANGE_MS apart) and his eyes'
// wander). Not game state; nothing else reads it.
const AWAY = { snap: NONE, screen: null, on: false, shown: false, pick: null, look: null, changedAt: -Infinity, wander: [0, 0] };
let last = AWAY;

// Render cache of the talking: the level it last drew and whether it has
// drawn him quiet since he last talked.
let talk = { level: 0, still: true };

const SRC = '/static/images/ui/robot/';
const SVG = 'http://www.w3.org/2000/svg';
// sine in-out, his loops' ease (the play screen's GSAP 'sine.inOut')
const SINE = 'cubic-bezier(0.37, 0, 0.63, 1)';
// a clock tick: a Web Animation that changes nothing, run for its finish
const TICK = [{ opacity: 0 }, { opacity: 0 }];
// the eyes: where each sits in the visor, and its happy arc
const EYE_AT = { L: [590, 452], R: [748, 480] };
const ARC = { L: 'M-30 10 Q0 -28 30 10', R: 'M-26 10 Q0 -24 26 10' };

function reducedMotion() {
    try {
        return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function make(tag, className, parent) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (parent) parent.appendChild(el);
    return el;
}

function vector(tag, attrs, parent) {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (parent) parent.appendChild(el);
    return el;
}

function picture(className, file, parent) {
    const img = make('img', className, parent);
    img.src = SRC + file;
    img.alt = '';
    img.draggable = false;
    return img;
}

// The puppet, from his parts, inside `host`: the box (placed, his shadow)
// > the pop > the float > his body, his head (the head image, the visor
// with his eyes and scope mouth, his eyebrows) and his two mittens (each
// at its rest point: the pose, the drift, the flourish, every shape
// stacked and one shown).
function build(host) {
    if (built && built.host === host) return built;
    const box = make('div', 'mr', host);
    const clock = make('div', 'mr-clock', box);
    const pop = make('div', 'mr-pop mr-part', box);
    const float = make('div', 'mr-float mr-part', pop);
    const body = picture('mr-body mr-part', 'body.png', float);
    const head = make('div', 'mr-head mr-part', float);
    picture('mr-part', 'head.png', head);
    const visor = vector('svg', { class: 'visor mr-visor mr-part', viewBox: '0 0 1264 1264', 'aria-hidden': 'true' }, head);
    const defs = vector('defs', {}, visor);
    const filter = vector('filter', { id: 'mr-glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    vector('feGaussianBlur', { stdDeviation: 9, result: 'b' }, filter);
    const merge = vector('feMerge', {}, filter);
    for (const input of ['b', 'b', 'SourceGraphic']) vector('feMergeNode', { in: input }, merge);
    const clip = vector('clipPath', { id: 'mr-visor-clip' }, defs);
    vector('ellipse', { cx: 666, cy: 464, rx: 194, ry: 116, transform: 'rotate(10 666 464)' }, clip);
    // his cap's flash, the streak's sparks (as the play screen's visor;
    // BACKLOG B-244: his cheer as a stage is cleared), hidden at rest
    const glow = vector('radialGradient', { id: 'mr-cap-glow' }, defs);
    for (const [cls, at] of [['cap-hi', 0], ['cap-mid', 0.5], ['cap-lo', 1]]) vector('stop', { class: cls, offset: at }, glow);
    const capFlash = vector('g', { class: 'cap-flash' }, visor);
    vector('ellipse', { cx: 722, cy: 186, rx: 110, ry: 60, fill: 'url(#mr-cap-glow)' }, capFlash);
    const sparks = vector('g', { class: 'sparks', filter: 'url(#mr-glow)' }, capFlash);
    for (const d of ['M700 170 l-14 -40 l16 -6 l-12 -36', 'M735 168 l10 -44 l-16 -4 l12 -34', 'M760 178 l30 -28 l-12 -10 l26 -24']) {
        vector('path', { d }, sparks);
    }
    const lit = vector('g', { filter: 'url(#mr-glow)' }, vector('g', { 'clip-path': 'url(#mr-visor-clip)' }, visor));
    const eyes = vector('g', { class: 'mr-eyes' }, lit);
    const wander = vector('g', { class: 'mr-wander' }, eyes);
    const blink = {};
    const ball = {};
    const arc = {};
    for (const side of ['L', 'R']) {
        const eye = vector('g', { class: `visor-eye visor-eye-${side}`, transform: `translate(${EYE_AT[side].join(' ')})` }, wander);
        blink[side] = vector('g', { class: 'mr-blink' }, eye);
        ball[side] = vector('ellipse', { class: 'ball', rx: 34, ry: 48 }, blink[side]);
        arc[side] = vector('path', { class: 'arc', d: ARC[side], opacity: 0 }, eye);
    }
    const scope = vector('path', { class: 'scope', d: 'M556 548 L776 548', opacity: 0.28 }, vector('g', { transform: 'rotate(10 666 464)' }, lit));
    const brow = {};
    const browImg = {};
    for (const side of ['L', 'R']) {
        brow[side] = make('div', `mr-brow mr-brow-${side} mr-part`, head);
        browImg[side] = picture('mr-part', `brow${side}.png`, brow[side]);
    }
    const hand = {};
    const drift = {};
    const flip = {};
    const shapes = { L: {}, R: {} };
    for (const side of ['L', 'R']) {
        hand[side] = make('div', `mr-hand mr-hand-${side} mr-part`, float);
        drift[side] = make('div', 'mr-drift mr-part', hand[side]);
        flip[side] = make('div', 'mr-flip mr-part', drift[side]);
        for (const [shape, files] of Object.entries(HAND_SHAPES)) {
            const cls = `mr-shape mr-shape-${shape}${side === 'L' && shape !== 'rest' ? ' mirror' : ''}`;
            shapes[side][shape] = { img: picture(cls, `hand-${files[side]}.png`, flip[side]), cls };
        }
    }
    built = { host, box, clock, pop, float, body, head, eyes, wander, blink, ball, arc, scope, capFlash, brow, browImg, hand, drift, flip, shapes };
    return built;
}

// Swap in still look `look` (character.js menuScript, menuRest): his
// eyes, eyebrows, mittens, head turn and gaze, at once. While he points
// his eyes stay on what he points at (the wander goes).
function setLook(d, look) {
    for (const side of ['L', 'R']) {
        const e = look.eyes[side];
        d.ball[side].setAttribute('rx', String(e.rx));
        d.ball[side].setAttribute('ry', String(e.ry));
        d.ball[side].setAttribute('opacity', look.eyes.arc ? '0' : '1');
        d.arc[side].setAttribute('opacity', look.eyes.arc ? '1' : '0');
        const b = look.brows[side];
        d.brow[side].style.transform = `translateY(${pct(b.y)}%) rotate(${b.rotation}deg)`;
        const h = look.hands[side];
        d.hand[side].style.transform = `translate(${pct(h.x)}%, ${pct(h.y)}%) rotate(${h.rotation}deg)`;
        for (const [shape, s] of Object.entries(d.shapes[side])) s.img.className = shape === h.shape ? `${s.cls} on` : s.cls;
    }
    d.head.style.transform = `rotate(${look.head}deg)`;
    d.eyes.setAttribute('transform', `translate(${look.look[0]} ${look.look[1]})`);
    if (pointing(look)) {
        cancel(d.wander);
        last = { ...last, wander: [0, 0] };
    }
    last = { ...last, look, changedAt: performance.now() };
}

const pointing = (look) => !!look && /^point/.test(look.names.hands);

// Every Web Animation of `el` (with `id`, only those) stops.
function cancel(el, id = null) {
    for (const a of el.getAnimations()) if (id === null || a.id === id) a.cancel();
}

// A clock tick of `ms` (the puppet's clock layer), calling `fn` when it
// ends; cancelled with the clock's others.
function after(d, ms, id, fn) {
    const t = d.clock.animate(TICK, { duration: Math.max(0, ms), id });
    t.onfinish = fn;
    return t;
}

// His pop (MENU_POP): up and back down, twice for 2, half as high for
// 'small'.
function popNow(d, kind) {
    const p = MENU_POP;
    const k = kind === 1 || kind === 2 ? 1 : p.small;
    const n = kind === 2 ? 2 : 1;
    const each = p.up + p.down;
    const frames = [];
    for (let i = 0; i < n; i++) {
        frames.push({ transform: 'translateY(0)', offset: (i * each) / (n * each), easing: p.ease });
        frames.push({ transform: `translateY(${-p.px * k}px)`, offset: (i * each + p.up) / (n * each), easing: p.downEase });
    }
    frames.push({ transform: 'translateY(0)', offset: 1 });
    cancel(d.pop);
    d.pop.animate(frames, { duration: n * each, id: 'pop' });
}

// A flourish (character.js FX, fxFor): its moves of a mitten (flipL,
// flipR), each a there and back `repeat + 1` times, and his cap's flash
// (capFlash, BACKLOG B-244: the streak's sparks, a light, so it plays under
// reduced motion too); flourishes of other parts have no layer of their
// own here and are not played (the menu moments use the clap, the wag and
// the double pump).
function flourish(d, name, reduced) {
    for (const t of fxFor(name, reduced)) {
        if (t.part === 'capFlash') {
            cancel(d.capFlash, 'fx');
            d.capFlash.animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: t.duration * 1000, delay: (t.delay || 0) * 1000, easing: 'ease-out', id: 'fx',
            });
            continue;
        }
        const el = t.part === 'flipL' ? d.flip.L : t.part === 'flipR' ? d.flip.R : null;
        if (!el || !t.to) continue;
        const x = Number(String(t.to.x || 0).replace('=', ''));
        const y = Number(String(t.to.y || 0).replace('=', ''));
        el.animate([{ transform: 'translate(0, 0)' }, { transform: `translate(${pct(x)}%, ${pct(y)}%)` }], {
            duration: t.duration * 1000,
            iterations: (t.repeat || 0) + 1,
            direction: t.yoyo ? 'alternate' : 'normal',
            delay: (t.delay || 0) * 1000,
            easing: 'ease-in-out',
            id: 'fx',
        });
    }
}

// One step of a script: its look, its pop and its flourish (none of
// either under reduced motion). A step that changes his pose (it has a
// pop) ends the flourish of the pose before (his clap as he points at
// the key).
function applyStep(d, step, reduced) {
    if (step.pop) for (const side of ['L', 'R']) cancel(d.flip[side], 'fx');
    setLook(d, step.look);
    if (!reduced && step.pop) popNow(d, step.pop);
    if (step.fx) flourish(d, step.fx, reduced);
}

// Play `script` (menuScript) from now, its first step no sooner than
// CHANGE_MS after his last change; the steps an older script still had
// waiting are dropped.
function play(d, script, reduced) {
    cancel(d.clock, 'step');
    const lead = startDelay(performance.now() - last.changedAt);
    for (const step of script) {
        const ms = step.at * 1000 + lead;
        if (ms <= 0) applyStep(d, step, reduced);
        else after(d, ms, 'step', () => applyStep(d, step, reduced));
    }
}

const between = ([least, extra]) => least + Math.random() * extra;

// A blink (AMBIENT.blink), now and then twice; none on happy or squinting
// eyes. Then the next one, a while later.
function blinkSoon(d) {
    after(d, between(AMBIENT.blink.every) * 1000, 'blink', () => {
        const b = AMBIENT.blink;
        const names = last.look ? last.look.names : { eyes: 'idle' };
        if (names.eyes !== 'happy' && names.eyes !== 'squint') {
            const close = b.close * 1000;
            const open = b.open * 1000;
            const frames = [
                { transform: 'scaleY(1)', easing: 'ease-in' },
                { transform: `scaleY(${b.scaleY})`, offset: close / (close + open), easing: 'ease-out' },
                { transform: 'scaleY(1)' },
            ];
            const twice = Math.random() < b.twice;
            for (const side of ['L', 'R']) {
                d.blink[side].animate(frames, { duration: close + open, id: 'blink' });
                if (twice) d.blink[side].animate(frames, { duration: close + open, delay: b.gap * 1000, id: 'blink' });
            }
        }
        blinkSoon(d);
    });
}

// His eyes wander (AMBIENT.wander) about the look he has, not while he
// points; then again, a while later.
function wanderSoon(d) {
    after(d, between(AMBIENT.wander.every) * 1000, 'wander', () => {
        if (!pointing(last.look)) {
            const w = AMBIENT.wander;
            const to = [Math.round((Math.random() - 0.5) * w.x), Math.round((Math.random() - 0.5) * w.y)];
            const from = last.wander;
            cancel(d.wander);
            d.wander.animate([{ transform: `translate(${from[0]}px, ${from[1]}px)` }, { transform: `translate(${to[0]}px, ${to[1]}px)` }], {
                duration: TIMING.look.duration * 1000, easing: 'ease-out', fill: 'forwards', id: 'look',
            });
            last = { ...last, wander: to };
        }
        wanderSoon(d);
    });
}

// His ambient life starts (he comes on a menu screen): his loops and his
// blinks; under reduced motion only the blinks.
function startLife(d, reduced) {
    blinkSoon(d);
    if (reduced) return;
    const a = AMBIENT;
    const loop = (el, to, t, from = 'translate(0, 0)') => el.animate([{ transform: from }, { transform: to }], {
        duration: t.duration * 1000, delay: (t.delay || 0) * 1000, iterations: Infinity, direction: 'alternate', easing: SINE, id: 'life',
    });
    loop(d.float, `translateY(${pct(a.float.y)}%)`, a.float, 'translateY(0)');
    loop(d.body, `scale(${a.breathe.scaleX}, ${a.breathe.scaleY})`, a.breathe, 'scale(1, 1)');
    loop(d.drift.L, `translate(${pct(a.handL.x)}%, ${pct(a.handL.y)}%)`, a.handL);
    loop(d.drift.R, `translate(${pct(a.handR.x)}%, ${pct(a.handR.y)}%)`, a.handR);
    loop(d.browImg.L, `translateY(${pct(a.browL.y)}%)`, a.browL, 'translateY(0)');
    loop(d.browImg.R, `translateY(${pct(a.browR.y)}%) rotate(${a.browR.rotation}deg)`, a.browR, 'translateY(0) rotate(0deg)');
    wanderSoon(d);
}

// He leaves the menu screens: everything he was doing stops, his mouth
// and eyes are quiet again, and the host hides.
function leave(host) {
    for (const a of host.getAnimations({ subtree: true })) a.cancel();
    const d = built;
    if (d) {
        const flat = scopeLine(null, 0);
        d.scope.setAttribute('d', flat.d);
        d.scope.setAttribute('opacity', String(flat.opacity));
        for (const side of ['L', 'R']) d.ball[side].style.transform = '';
    }
    host.hidden = true;
}

// The boxes of what he stands by on `screen` (spotOf's), measured now.
function boxesOf(screen, start) {
    const box = (el) => (el ? el.getBoundingClientRect() : null);
    const $ = (id) => document.getElementById(id);
    if (screen === 'theme') return { stickers: box($('stickers-btn')) };
    if (screen === 'round-end') return { stars: box($('round-stars')), bulbs: box($('round-stages')) };
    if (screen === 'stages') {
        const station = start ? document.querySelector(`#stage-stations .station[data-stage="${start.stage}"]`) : null;
        return { column: box($('stage-stations')), station: box(station) };
    }
    return {};
}

// He stands at `spot` (his base centre, in the viewport): the box is the
// canvas at his size, in the host's own frame (the scene's column).
function place(d, spot) {
    if (!spot) return;
    const s = scaleOf();
    const h = d.host.getBoundingClientRect();
    const st = d.box.style;
    st.left = `${(spot.x - h.left - MENU_ROBOT.axis * s).toFixed(2)}px`;
    st.top = `${(spot.y - h.top - MENU_ROBOT.base * s).toFixed(2)}px`;
    st.width = `${(CANVAS * s).toFixed(2)}px`;
    st.height = `${(CANVAS * s).toFixed(2)}px`;
}

export function renderMenuRobot(state) {
    const host = document.getElementById('menu-robot');
    if (!host) return;
    const snap = snapshot(state);
    const prev = last;
    const on = MENU_SCREENS.includes(state.screen);
    if (!on) {
        if (prev.on) leave(host);
        last = { ...AWAY, snap, screen: state.screen, changedAt: prev.changedAt };
        return;
    }
    const d = build(host);
    const reduced = reducedMotion();
    host.hidden = false;
    const start = state.screen === 'stages' ? startOf(state) : null;
    const spot = spotOf(state.screen, boxesOf(state.screen, start));
    place(d, spot);
    // away during a crate, and with nothing to stand by (no spot)
    const shown = menuShown(state) && !!spot;
    const pick = state.screen === 'stages' ? stagesPick({ side: spot ? spot.side : 'right', boss: !!(start && start.boss) }) : null;
    d.box.className = shown ? 'mr' : 'mr is-away';
    last = { ...prev, snap, screen: state.screen, on, shown, pick };
    if (!prev.on) startLife(d, reduced);
    // a new screen, or the stage map's next station moved: he stands in
    // the screen's look (his point at the station), the steps an older
    // moment still had waiting dropped
    // (a cut with the screen, not a change of his: his first moment there
    // need not wait CHANGE_MS after it)
    if (prev.screen !== state.screen || pick !== prev.pick) {
        cancel(d.clock, 'step');
        setLook(d, menuRest(state.screen, pick));
        last = { ...last, changedAt: -Infinity };
    }
    const moments = menuMoments(prev.snap, snap);
    if (moments.length) {
        const at = menuStarts(moments, {
            faded: fades(prev.screen, state.screen),
            stars: snap.stars || 0,
            spare: !!state.round.spareEarned,
            cleared: !!state.round.justCleared,
        });
        play(d, menuScript(moments, { stagesShown: pick }, state.screen, at), reduced);
    }
    // back after a crate, on the same screen: a short fade in
    if (shown && prev.on && !prev.shown && prev.screen === state.screen) {
        cancel(d.box);
        d.box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MENU_ROBOT.back, easing: 'ease-out', id: 'back' });
    }
}

// Every frame (main.js, audio.js voiceWave): `wave` is his voice's samples
// while one of his clips plays, else null. His scope mouth draws it and his
// eyes pulse (character.js scopeLine, talkLights), while he shows; does
// nothing once he is quiet and drawn so.
export function renderMenuTalk(wave) {
    const talking = !!wave;
    const level = smoothLevel(talk.level, loudness(wave));
    const quiet = !talking && level < 0.001;
    if (quiet && talk.still) return;
    talk = { level: quiet ? 0 : level, still: quiet };
    const d = built;
    if (!d || !last.shown) return;
    const scope = scopeLine(wave, talk.level);
    d.scope.setAttribute('d', scope.d);
    d.scope.setAttribute('opacity', String(scope.opacity));
    const lights = talkLights(talk.level);
    for (const side of ['L', 'R']) d.ball[side].style.transform = `scale(${lights.eyes})`;
}
