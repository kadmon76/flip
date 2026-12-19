// machinefx.js — the part going into its machine (BACKLOG B-249,
// PROGRESSION.md "Bosses"): the one-shot motion of a boss win's end card.
// After the thief bursts and the stage's part drops into the console's
// window (bossfx.js), the end card shows (main.js bossCard: `fitting`):
// the theme's machine slides up into view with its sockets (bossview.js
// drew it, machine.js; its art box clips it), the part flies from the
// window into its own socket on a high arc, spinning, turns the last
// quarter to fit and clicks in, with a clunk and a puff of dust, and the
// socket's outline lights once; about 1.5 s. With that part the last one
// (the machine whole) it then powers on once, about 2 s: its lamps come on
// one by one, its parts move once each (the motor hums and its wheel
// spins, the drum bounces, the bellows squeeze, the pipes stretch, the
// horn wobbles, the bulb swells and lights), its cogs turn. A machine with
// an empty socket never moves or sounds. Its sounds are audio.js
// machineSound's (the clunk, the power-on), stopped by stopMachineSound
// when the moment is cut short (a tap on the card skips it, main.js
// onBossSkip; leaving the boss). Reduced motion: the machine fades in, the
// part fades in at its socket at the click, the outline's light fades in
// and out, the lamps and the bulb fade on together; nothing flies, turns,
// puffs or moves; the sounds still play.
//
// renderMachineFx(state) is a subscriber after bossview.js: it plays the
// moment once per boss run whose card shows it (fittingRun) and, when
// `fitting` goes (its end, a tap, leaving), stops whatever is still
// running: the render has already drawn the end (the part in its socket, a
// whole machine lit), so nothing jumps. It never mutates state; its render
// cache is the run it plays (`last`). It moves only what bossview.js drew
// on the card (the machine, its socket's part, outline and light, its
// lamps, parts and cogs) with Web Animations (GSAP never touches them),
// and its own copies (the part in flight, the dust; class `machine-temp`,
// in #boss-end, whose box clips them: nothing can scroll the page), each
// removed when its motion ends or the moment stops. flightFrames,
// dustSpecs, lampAt, moveAt and fittingRun are pure; a Django test runs
// them, and the subscriber with a stand-in DOM, through node.

import { MACHINE, POWER_MOVES, partIcon, partOf, isWhole, machineSounds } from './machine.js';
import { machineSound, stopMachineSound } from './audio.js';
import { STAGES } from './stage.js';

const $ = (id) => document.getElementById(id);

// Render cache: the boss run whose moment plays now, or null.
let last = { run: null };

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// The boss run whose part goes into its machine now (pure): on the boss
// screen, a boss won with its end card up while `fitting`; else null.
export function fittingRun(state) {
    const b = state && state.screen === 'boss' ? state.boss : null;
    return b && b.phase === 'won' && b.card && b.fitting ? b.run : null;
}

const round1 = (n) => Math.round(n * 10) / 10;

// The part's flight (pure): Web Animations keyframes for a copy `size` px
// square placed at its host's top left, from the console's window's
// centre `from` ({ x, y } in the host's box) at `fromScale` of its size,
// up over a high arc (`lift` px over the higher of the two), spinning, to
// the socket's centre `to`, the last quarter of a turn still off
// (MACHINE.moment.off), then turning into place at `toScale`, a little
// bigger as it turns. One animation of `fly` and `turn` (moment's), the
// turn's share at its end.
export function flightFrames(from, to, fromScale, toScale, size = MACHINE.moment.size, lift = 60) {
    const m = MACHINE.moment;
    const at = (p, r, k) => `translate(${round1(p.x - size / 2)}px, ${round1(p.y - size / 2)}px) rotate(${r}deg) scale(${Math.round(k * 1000) / 1000})`;
    const fly = m.fly[1];
    const turn = m.turn[1];
    const arrive = fly / (fly + turn);
    const apex = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
    return [
        { transform: at(from, 0, fromScale), offset: 0, easing: 'cubic-bezier(.3,0,.6,1)' },
        { transform: at(apex, -180, 1), offset: round1(arrive * 0.5 * 1000) / 1000, easing: 'cubic-bezier(.4,0,.6,1)' },
        { transform: at(to, -360 - m.off, toScale * 1.08), offset: Math.round(arrive * 1000) / 1000, easing: 'cubic-bezier(.3,1.5,.6,1)' },
        { transform: at(to, -360, toScale), offset: 1 },
    ];
}

// The puff of dust as the part clicks in (pure): `n` specks round the
// socket's centre, at even turns from straight up, flying near and far by
// turns (MACHINE.moment.dustFar); { dx, dy, size } each, px.
export function dustSpecs(n = MACHINE.moment.dust, far = MACHINE.moment.dustFar) {
    return Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        const d = far[i % 2];
        return { dx: round1(Math.cos(a) * d), dy: round1(Math.sin(a) * d), size: i % 2 ? 5 : 7 };
    });
}

// When lamp `i` comes on as the machine powers on (pure; ms from the
// card): one by one, MACHINE.power.lamp apart; under reduced motion all
// at once.
export function lampAt(i, reduced = false) {
    const p = MACHINE.power;
    return reduced ? p.at : p.at + i * p.lamp;
}

// When the part of the `i`-th stage (STAGES order) moves as the machine
// powers on (pure; ms from the card).
export function moveAt(i) {
    const p = MACHINE.power;
    return p.at + p.moveAt + i * p.stagger;
}

export function renderMachineFx(state) {
    const run = fittingRun(state);
    const prev = last.run;
    last = { run };
    if (run === prev) return;
    if (prev !== null) stop();
    if (run !== null) play(state.boss, isWhole((state.progress || {})[state.boss.theme]));
}

// The centre of `r` in the box `box` (both client rects).
function centre(r, box) {
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
}

function play(boss, whole) {
    const host = $('boss-end');
    const art = $('boss-end-art');
    const machine = art ? art.querySelector('.machine') : null;
    if (!host || !machine) return;
    const m = MACHINE.moment;
    const reduced = reducedMotion();
    const socket = machine.querySelector(`.mc-socket[data-stage="${boss.stage}"]`);
    const hole = socket ? socket.querySelector('.mc-hole') : null;
    // measured before anything moves: where the machine comes to rest
    const box = host.getBoundingClientRect();
    const holeBox = hole ? hole.getBoundingClientRect() : null;
    const win = $('boss-window');
    const winPart = win ? win.querySelector('.boss-part') : null;
    const winBox = (winPart || win) ? (winPart || win).getBoundingClientRect() : null;

    machineSound(machineSounds(whole));

    // the machine slides up into view (its art box clips it)
    machine.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(105%)' }, { transform: 'none' }],
        { duration: reduced ? m.fade : m.rise, easing: 'cubic-bezier(.2,.7,.3,1)' });

    if (socket && holeBox) fit(host, socket, boss.stage, centre(holeBox, box), holeBox.width, winBox ? centre(winBox, box) : null, winBox, reduced);
    if (whole) powerOn(machine, reduced);
}

// The part flies from the window into its socket and clicks in: the copy
// in flight (gone at the click), then the socket's own part pressed in,
// its outline gone, its light lit once, the dust.
function fit(host, socket, stage, to, holeW, from, winBox, reduced) {
    const m = MACHINE.moment;
    const fill = socket.querySelector('.mc-fill');
    const ghost = socket.querySelector('.mc-ghost');
    const glow = socket.querySelector('.mc-glow');
    if (!reduced && from && partOf(stage)) {
        const copy = partIcon(stage);
        copy.classList.add('machine-temp', 'machine-flying');
        host.appendChild(copy);
        const fromScale = winBox && winBox.width ? winBox.width / m.size : 0.4;
        const toScale = (holeW * 64 * MACHINE.fit) / MACHINE.socket / m.size;
        const a = copy.animate(flightFrames(from, to, fromScale, toScale), { duration: m.fly[1] + m.turn[1], delay: m.fly[0], fill: 'both' });
        a.onfinish = () => copy.remove();
        a.oncancel = () => copy.remove();
    }
    if (fill) {
        fill.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1, transform: `scale(${m.press})` }, { opacity: 1, transform: 'none' }],
            { duration: reduced ? m.fade : m.pressMs, delay: m.click, easing: 'ease-out', fill: 'forwards' });
    }
    if (ghost) ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? m.fade : 120, delay: m.click, fill: 'forwards' });
    if (glow) glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: m.glow, delay: m.click });
    if (!reduced) dust(host, to);
}

// The puff of dust round the socket as the part clicks in: each speck
// hidden (game.css) until its puff starts at the click, so nothing of it
// shows before (fill forwards, not both).
function dust(host, at) {
    const m = MACHINE.moment;
    for (const d of dustSpecs()) {
        const el = document.createElement('i');
        el.className = 'machine-temp machine-dust';
        el.style.width = `${d.size}px`;
        el.style.height = `${d.size}px`;
        host.appendChild(el);
        const p = (x, y, k) => `translate(${round1(at.x + x - d.size / 2)}px, ${round1(at.y + y - d.size / 2)}px) scale(${k})`;
        const a = el.animate([{ transform: p(d.dx * 0.4, d.dy * 0.4, 0.6), opacity: 0.9 }, { transform: p(d.dx, d.dy, 1.3), opacity: 0 }],
            { duration: m.dustMs, delay: m.click, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
        a.onfinish = () => el.remove();
        a.oncancel = () => el.remove();
    }
}

// With its last part in, the machine powers on once: a small jolt, its
// lamps one by one, its parts' moves, its cogs, its bulb's light. Each
// holds its end (fill) until the moment is over and the render's own `is-lit`
// takes over (stop).
function powerOn(machine, reduced) {
    const p = MACHINE.power;
    [...machine.querySelectorAll('.lamp-on')].forEach((lamp, i) => {
        lamp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 400 : p.lampMs, delay: lampAt(i, reduced), fill: 'forwards' });
    });
    const bulb = machine.querySelector('.mc-socket[data-stage="long"] .mc-fill .bulb-lit');
    const bulbAt = reduced ? p.at : moveAt(STAGES.indexOf('long'));
    if (bulb) bulb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 400 : 240, delay: bulbAt, fill: 'forwards' });
    if (reduced) return;
    machine.animate([{ transform: 'none' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(1px)' }, { transform: 'none' }],
        { duration: 260, delay: p.at, easing: 'ease-out' });
    STAGES.forEach((stage, i) => {
        const move = machine.querySelector(`.mc-socket[data-stage="${stage}"] .mc-fill .mc-move`);
        const spec = POWER_MOVES[partOf(stage)];
        if (!move || !spec) return;
        const origin = spec.origin || '50% 50%';
        move.animate(spec.frames.map((t) => ({ transform: t, transformOrigin: origin })), { duration: p.move, delay: moveAt(i), easing: 'ease-in-out' });
        const spin = spec.spin ? move.querySelector('.mv-spin') : null;
        if (spin) spin.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${spec.spin}deg)` }], { duration: p.move * 1.5, delay: moveAt(i), easing: 'ease-in-out' });
    });
    [...machine.querySelectorAll('.mc-cog')].forEach((cog, i) => {
        cog.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? -180 : 180}deg)` }], { duration: 1400, delay: p.at, easing: 'ease-in-out' });
    });
}

// The moment over (its end, a tap, leaving the boss): what still runs
// stops (the render already shows its end), the copies go, and so do its
// sounds still due.
function stop() {
    const art = $('boss-end-art');
    for (const a of document.getAnimations ? document.getAnimations() : []) {
        const t = a.effect && a.effect.target;
        if (!t || (typeof CSSAnimation === 'function' && a instanceof CSSAnimation) || (typeof CSSTransition === 'function' && a instanceof CSSTransition)) continue;
        if ((art && art.contains(t)) || (t.classList && t.classList.contains('machine-temp'))) a.cancel();
    }
    document.querySelectorAll('.machine-temp').forEach((el) => el.remove());
    stopMachineSound();
}
