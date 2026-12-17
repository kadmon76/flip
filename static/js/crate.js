// crate.js — a new game opens (BACKLOG B-237, PROGRESSION.md "Games"): the
// new-game moment. When a game unlocks (newgame.js newGames: unlocked,
// its moment not had yet), the next stage map (or round end) the kid sees
// plays it first, about 2 s, over everything but the frame (#newgame):
// a sealed crate drops onto the screen and lands with a thud and a puff of
// dust, the robot pops up from the bottom left in his excited look (his
// plateFell moment's excited variant: wide eyes, eyebrows up and jumping,
// a gasp; his look, gaze, pop-up and bob are character.js's: CRATE_POSE,
// crateLook, fxFor), its lid creaks and bursts off
// with a glow and a ring of sparks, and the new game's icon (gameicons.js)
// rises out of it and flies to its place on the stage map's shelf of game
// icons (#game-shelf, stagemap.js; on the round end, with no shelf, it
// fades where it is). Its sounds are made in code (audio.js crateSound:
// thud, creak, burst; crateSounds). A tap anywhere skips it (main.js
// onCrateSkip): it stops at once, its sounds too (stopCrateSound).
// Reduced motion: fades only. Everything moves inside #newgame (fixed, the
// viewport, overflow hidden), so nothing it moves can scroll the page.
//
// renderCrate is a subscriber after the stage map and the round-end
// renders: it plays `state.crate` ({ game, run }, main.js startCrate) once
// per run, with Web Animations, on a crate screen (crateScreen). It never
// mutates state; its render cache is the run it plays (`shown`), and what
// it builds in #newgame is a DOM cache, made again for each run. CRATE,
// crateScreen and crateSounds are pure; a Django test runs them through
// node. sealedCrate (BACKLOG B-244) draws the same crate small and sealed,
// still, for the round end's next stage bulb and the stage map's next
// station, when beating the stage's boss brings a new game.

import { gameIcon } from './gameicons.js';
import { crateLook, CRATE_POSE, fxFor, pct, CANVAS, PIVOT, REST, HAND_SHAPES } from './character.js';
import { crateSound, stopCrateSound } from './audio.js';

// The moment's numbers (starting values, DECISIONS 2026-12-13), ms from
// its start unless said: the crate (`size` px, its bottom `landAt` of the
// screen's height down) drops for `drop` from above the screen, lands
// (squash `squash` for `settle`, dust `dust` px out), its lid creaks at
// `creak` (the crate rocks `rock` degrees, `rocks` times) and bursts off
// at `burst` (`lid` px up, turning `lidTurn` degrees; `sparks` sparks
// `spark` px out; the glow); the icon (`icon` px) rises at `rise` for
// `riseMs`, `above` px over the crate, hangs and flies for `flyMs` from
// `fly` to its shelf place (on the round end it fades out there); the
// crate, the robot and the scrim go at `out` for `outMs`; `length` in all.
// The robot is placed `robot.width` px wide, `robot.left` px from the
// screen's left, the canvas's `robot.show` px above its bottom edge once
// up; when he pops up and how he looks and bobs is character.js's
// (CRATE_POSE, crateLook).
export const CRATE = {
    size: [120, 96],
    landAt: 0.64,
    drop: 380,
    squash: [1.12, 0.84],
    settle: 240,
    dust: 46,
    creak: 640,
    rock: 3,
    rocks: 3,
    burst: 1000,
    lid: 96,
    lidTurn: -28,
    sparks: 8,
    spark: 70,
    icon: 56,
    rise: 1040,
    riseMs: 380,
    above: 58,
    fly: 1700,
    flyMs: 420,
    out: 1820,
    outMs: 330,
    length: 2200,
    robot: { width: 190, show: 400, left: -14 },
};

// The screens a crate plays on: the stage map, and the round end.
export function crateScreen(screen) {
    return screen === 'stages' || screen === 'round-end';
}

// The crate's sounds (audio.js crateSound's schedule, seconds from the
// moment's start): the thud as it lands, the creak, the burst.
export function crateSounds() {
    return [['thud', CRATE.drop / 1000], ['creak', CRATE.creak / 1000], ['burst', CRATE.burst / 1000]];
}

// Render cache: the run of the crate it plays, or null.
let shown = null;

function reducedMotion() {
    try {
        return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function make(tag, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    return el;
}

// The crate, drawn in code: a box of the bench's wood (planks and their
// seams, its dark inside along the top, under the lid), brass corner
// brackets and rivets; its lid apart, a plank with a brass latch.
const BOX = '<svg viewBox="0 0 120 84" aria-hidden="true">'
    + '<rect class="cr-wood" x="2" y="2" width="116" height="80" rx="5"/>'
    + '<rect class="cr-hole" x="8" y="3.5" width="104" height="7" rx="2"/>'
    + '<path class="cr-seam" d="M4 28.5h112M4 55.5h112"/>'
    + '<path class="cr-brace" d="M10 76L110 8"/>'
    + '<path class="cr-grain" d="M18 15h22M62 20h30M22 42h18M74 46h28M30 68h26M80 70h20"/>'
    + '<path class="cr-bracket" d="M2 20V7a5 5 0 0 1 5-5h13v7H9v11zM118 20V7a5 5 0 0 0-5-5h-13v7h11v11zM2 64v13a5 5 0 0 0 5 5h13v-7H9V64zM118 64v13a5 5 0 0 1-5 5h-13v-7h11V64z"/>'
    + '<circle class="cr-rivet" cx="7" cy="7" r="1.6"/><circle class="cr-rivet" cx="113" cy="7" r="1.6"/>'
    + '<circle class="cr-rivet" cx="7" cy="77" r="1.6"/><circle class="cr-rivet" cx="113" cy="77" r="1.6"/>'
    + '</svg>';
const LID = '<svg viewBox="0 0 128 20" aria-hidden="true">'
    + '<rect class="cr-wood" x="1" y="2" width="126" height="16" rx="4"/>'
    + '<path class="cr-grain" d="M12 8h30M70 12h34"/>'
    + '<rect class="cr-bracket" x="54" y="0" width="20" height="20" rx="3"/>'
    + '<circle class="cr-rivet" cx="59" cy="10" r="1.6"/><circle class="cr-rivet" cx="69" cy="10" r="1.6"/>'
    + '</svg>';

// A small sealed crate, still (BACKLOG B-244): the moment's box with its
// lid on (BOX, LID, the same drawing), in a new element each call, which
// game.css sizes (`.crate-mini`, about 26px wide). It tells the kid that
// beating the stage's boss brings a new game (newgame.js nextGame): main.js
// sets it on the round end's next stage bulb, stagemap.js on the stage
// map's next station. No state, nothing moves.
export function sealedCrate() {
    const el = make('span', 'crate crate-mini');
    el.setAttribute('aria-hidden', 'true');
    const body = make('span', 'crate-box');
    body.innerHTML = BOX;
    const lid = make('span', 'crate-lid');
    lid.innerHTML = LID;
    el.appendChild(body);
    el.appendChild(lid);
    return el;
}

// The robot still in his excited look, from his parts (the canvas-sized
// body, head and brows, the visor drawn in code as the puppet's, the
// mittens at their pose): character.js's look (crateLook) and tables, no
// images of his own.
function robot() {
    const r = CRATE.robot;
    const look = crateLook();
    const at = (px) => `${(px * 100) / CANVAS}%`;
    const wrap = make('div', 'crate-robot');
    wrap.style.width = `${r.width}px`;
    wrap.style.left = `${r.left}px`;
    wrap.style.bottom = `${-((CANVAS - r.show) * r.width) / CANVAS}px`;
    const pup = make('div', 'crate-pup');
    const body = make('img', 'crate-part');
    body.src = '/static/images/ui/robot/body.png';
    body.alt = '';
    pup.appendChild(body);
    const head = make('div', 'crate-part crate-head');
    head.style.transformOrigin = `${at(PIVOT.head[0])} ${at(PIVOT.head[1])}`;
    head.style.transform = `rotate(${look.head}deg)`;
    const headImg = make('img', 'crate-part');
    headImg.src = '/static/images/ui/robot/head.png';
    headImg.alt = '';
    head.appendChild(headImg);
    const [lx, ly] = look.look;
    const e = look.eyes;
    head.insertAdjacentHTML('beforeend', '<svg class="crate-part crate-visor" viewBox="0 0 1264 1264" aria-hidden="true">'
        + '<defs><filter id="crate-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" result="b"/>'
        + '<feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
        + '<clipPath id="crate-visor-clip"><ellipse cx="666" cy="464" rx="194" ry="116" transform="rotate(10 666 464)"/></clipPath></defs>'
        + `<g clip-path="url(#crate-visor-clip)"><g filter="url(#crate-glow)"><g transform="translate(${lx} ${ly})">`
        + `<ellipse class="ball" cx="590" cy="452" rx="${e.L.rx}" ry="${e.L.ry}"/>`
        + `<ellipse class="ball" cx="748" cy="480" rx="${e.R.rx}" ry="${e.R.ry}"/>`
        + '</g></g></g></svg>');
    const brows = make('div', 'crate-part crate-brows');
    for (const side of ['L', 'R']) {
        const b = look.brows[side];
        const pivot = PIVOT[`brow${side}`];
        const brow = make('img', 'crate-part');
        brow.src = `/static/images/ui/robot/brow${side}.png`;
        brow.alt = '';
        brow.style.transformOrigin = `${at(pivot[0])} ${at(pivot[1])}`;
        brow.style.transform = `translateY(${pct(b.y)}%) rotate(${b.rotation}deg)`;
        brows.appendChild(brow);
    }
    head.appendChild(brows);
    pup.appendChild(head);
    for (const side of ['L', 'R']) {
        const h = look.hands[side];
        const hand = make('img', 'crate-hand');
        hand.src = `/static/images/ui/robot/${h.file}`;
        hand.alt = '';
        hand.style.left = at(REST[side].x + h.x);
        hand.style.top = at(REST[side].y + h.y);
        hand.style.width = at(HAND_SHAPES[h.shape].width);
        hand.style.transform = `translate(-50%, -50%) rotate(${h.rotation}deg)${h.mirror ? ' scaleX(-1)' : ''}`;
        pup.appendChild(hand);
    }
    wrap.appendChild(pup);
    return { wrap, pup, brows };
}

// Where the icon lands: the centre and width of the new game's slot on the
// stage map's shelf, in `host`'s own box (#newgame is the scene's column,
// centred, so on a screen wider than it its left edge is not the
// viewport's), or null (the round end, no shelf).
function shelfSpot(game, host) {
    const slot = document.querySelector(`#game-shelf .shelf-slot[data-game="${game}"]`);
    if (!slot) return null;
    const r = slot.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    return r.width ? { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2, w: r.width } : null;
}

const px = (x, y) => `translate(${x}px, ${y}px)`;

// The moment of `game` in `host` (#newgame), from its start.
function play(host, game) {
    host.innerHTML = '';
    host.hidden = false;
    const c = CRATE;
    const still = reducedMotion();
    const W = host.clientWidth || 360;
    const H = host.clientHeight || 740;
    const [cw, ch] = c.size;
    const lidH = (cw + 8) * (20 / 128);
    const cx = W / 2;
    const bottom = Math.round(H * c.landAt);
    const top = bottom - ch;
    const spot = shelfSpot(game, host);
    const o = (ms) => ms / c.length;
    const run = (el, frames, opts = {}) => el.animate(frames, { duration: c.length, fill: 'both', ...opts });

    const scrim = make('div', 'crate-scrim');
    host.appendChild(scrim);
    run(scrim, [{ opacity: 0 }, { opacity: 1, offset: o(240) }, { opacity: 1, offset: o(c.out) }, { opacity: 0, offset: o(c.out + c.outMs) }, { opacity: 0 }]);

    const glow = make('div', 'crate-glow');
    host.appendChild(glow);
    glow.style.transform = px(cx - 80, top - 80);

    // the crate: its box and its lid, moving as one until the burst
    const box = make('div', 'crate');
    box.style.width = `${cw}px`;
    box.style.height = `${ch}px`;
    box.style.transform = px(cx - cw / 2, top);
    const body = make('div', 'crate-box');
    body.innerHTML = BOX;
    const lid = make('div', 'crate-lid');
    lid.innerHTML = LID;
    lid.style.height = `${lidH}px`;
    box.appendChild(body);
    box.appendChild(lid);
    host.appendChild(box);

    const icon = gameIcon(game);
    icon.classList.add('crate-icon');
    icon.style.width = `${c.icon}px`;
    icon.style.height = `${c.icon}px`;
    host.appendChild(icon);

    const { wrap, pup, brows } = robot();
    host.appendChild(wrap);

    const restX = cx - c.icon / 2;
    const restY = top - c.above - c.icon / 2;
    const inX = restX;
    const inY = top + ch / 2 - c.icon / 2;

    if (still) {
        run(box, [{ opacity: 0 }, { opacity: 1, offset: o(300) }, { opacity: 1, offset: o(c.out) }, { opacity: 0, offset: o(c.out + c.outMs) }, { opacity: 0 }]);
        run(lid, [{ opacity: 1 }, { opacity: 1, offset: o(c.burst) }, { opacity: 0, offset: o(c.burst + 200) }, { opacity: 0 }]);
        run(wrap, [{ opacity: 0 }, { opacity: 1, offset: o(CRATE_POSE.at + 200) }, { opacity: 1, offset: o(c.out) }, { opacity: 0, offset: o(c.out + c.outMs) }, { opacity: 0 }]);
        icon.style.transform = spot ? px(spot.x - c.icon / 2, spot.y - c.icon / 2) + ` scale(${spot.w / c.icon})` : px(restX, restY);
        if (spot) {
            run(icon, [{ opacity: 0 }, { opacity: 0, offset: o(c.burst) }, { opacity: 1, offset: o(c.burst + 300) }, { opacity: 1 }]);
        } else {
            run(icon, [{ opacity: 0 }, { opacity: 0, offset: o(c.burst) }, { opacity: 1, offset: o(c.burst + 300) },
                { opacity: 1, offset: o(c.fly) }, { opacity: 0, offset: o(c.fly + 300) }, { opacity: 0 }]);
        }
        glow.style.opacity = '0';
        crateSound(crateSounds());
        return;
    }

    // the drop (ease in, from above the screen), the landing's squash and
    // the creak's rocking, about its bottom middle; then it sinks and goes
    const land = o(c.drop);
    const [sx, sy] = c.squash;
    const rockAt = (i) => o(c.creak + (i * (c.burst - c.creak)) / (c.rocks * 2));
    const rocks = [];
    for (let i = 0; i < c.rocks * 2; i++) {
        rocks.push({ transform: `${px(cx - cw / 2, top)} rotate(${i % 2 ? c.rock : -c.rock}deg)`, offset: rockAt(i + 1) - o(30) });
    }
    run(box, [
        { transform: px(cx - cw / 2, -ch - 40), opacity: 1, offset: 0, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
        { transform: px(cx - cw / 2, top), offset: land, easing: 'ease-out' },
        { transform: `${px(cx - cw / 2, top)} scale(${sx}, ${sy})`, offset: o(c.drop + 70), easing: 'ease-out' },
        { transform: `${px(cx - cw / 2, top)} scale(0.97, 1.04)`, offset: o(c.drop + 150), easing: 'ease-in-out' },
        { transform: px(cx - cw / 2, top), offset: o(c.drop + c.settle) },
        { transform: px(cx - cw / 2, top), offset: o(c.creak) },
        ...rocks,
        { transform: px(cx - cw / 2, top), offset: o(c.burst) },
        { transform: `${px(cx - cw / 2, top)} scale(1.06, 0.94)`, offset: o(c.burst + 80) },
        { transform: px(cx - cw / 2, top), opacity: 1, offset: o(c.out), easing: 'ease-in' },
        { transform: `${px(cx - cw / 2, top + 24)} scale(0.9)`, opacity: 0, offset: o(c.out + c.outMs) },
        { transform: `${px(cx - cw / 2, top + 24)} scale(0.9)`, opacity: 0, offset: 1 },
    ]);
    // the lid: a jiggle with the creak, then off with the burst
    run(lid, [
        { transform: 'none', opacity: 1, offset: 0 },
        { transform: 'none', offset: o(c.creak) },
        { transform: 'translateY(-3px) rotate(-2deg)', offset: o(c.creak + 120) },
        { transform: 'none', offset: o(c.creak + 220) },
        { transform: 'translateY(-2px) rotate(2deg)', offset: o(c.creak + 300) },
        { transform: 'none', opacity: 1, offset: o(c.burst), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
        { transform: `translate(${c.lid * 0.4}px, -${c.lid}px) rotate(${c.lidTurn}deg)`, opacity: 0, offset: o(c.burst + 420) },
        { transform: `translate(${c.lid * 0.4}px, -${c.lid}px) rotate(${c.lidTurn}deg)`, opacity: 0, offset: 1 },
    ]);
    // the dust as it lands, both ways along the floor
    for (let i = 0; i < 4; i++) {
        const puff = make('span', 'crate-dust');
        const side = i < 2 ? -1 : 1;
        const x0 = cx + side * (cw / 2 - 10) - 9;
        const reach = c.dust * (i % 2 ? 1 : 0.6);
        host.appendChild(puff);
        run(puff, [
            { transform: `${px(x0, bottom - 14)} scale(0.4)`, opacity: 0, offset: 0 },
            { transform: `${px(x0, bottom - 14)} scale(0.4)`, opacity: 0, offset: land },
            { transform: `${px(x0, bottom - 14)} scale(0.6)`, opacity: 0.9, offset: o(c.drop + 40), easing: 'ease-out' },
            { transform: `${px(x0 + side * reach, bottom - 22 - (i % 2) * 6)} scale(1.3)`, opacity: 0, offset: o(c.drop + 480) },
            { transform: `${px(x0 + side * reach, bottom - 22)} scale(1.3)`, opacity: 0, offset: 1 },
        ]);
    }
    // the burst: the glow and a ring of sparks
    run(glow, [
        { opacity: 0, transform: `${px(cx - 80, top - 80)} scale(0.5)`, offset: 0 },
        { opacity: 0, transform: `${px(cx - 80, top - 80)} scale(0.5)`, offset: o(c.burst) },
        { opacity: 1, transform: `${px(cx - 80, top - 80)} scale(1.1)`, offset: o(c.burst + 160), easing: 'ease-out' },
        { opacity: 0.6, transform: `${px(cx - 80, top - 80)} scale(1)`, offset: o(c.fly) },
        { opacity: 0, transform: `${px(cx - 80, top - 80)} scale(0.8)`, offset: o(c.out + c.outMs) },
        { opacity: 0, offset: 1 },
    ]);
    for (let i = 0; i < c.sparks; i++) {
        const a = (i / c.sparks) * 2 * Math.PI - Math.PI / 2;
        const spark = make('span', i % 2 ? 'crate-spark is-teal' : 'crate-spark');
        const x0 = cx - 5;
        const y0 = top + 4;
        const r = c.spark * (i % 2 ? 0.75 : 1);
        host.appendChild(spark);
        run(spark, [
            { transform: `${px(x0, y0)} scale(0.3)`, opacity: 0, offset: 0 },
            { transform: `${px(x0, y0)} scale(0.3)`, opacity: 0, offset: o(c.burst) },
            { transform: `${px(x0, y0)} scale(1)`, opacity: 1, offset: o(c.burst + 40), easing: 'ease-out' },
            { transform: `${px(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.8)} scale(0.5)`, opacity: 0, offset: o(c.burst + 460) },
            { transform: `${px(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.8)} scale(0.5)`, opacity: 0, offset: 1 },
        ]);
    }
    // the icon: out of the crate, a hang with a bob, then to the shelf
    const rest = px(restX, restY);
    const frames = [
        { transform: `${px(inX, inY)} scale(0.4)`, opacity: 0, offset: 0 },
        { transform: `${px(inX, inY)} scale(0.4)`, opacity: 0, offset: o(c.rise) },
        { transform: `${px(restX, restY - 10)} scale(1.08)`, opacity: 1, offset: o(c.rise + c.riseMs * 0.7), easing: 'ease-out' },
        { transform: `${rest} scale(1)`, opacity: 1, offset: o(c.rise + c.riseMs), easing: 'ease-in-out' },
        { transform: `${px(restX, restY - 4)} scale(1)`, opacity: 1, offset: o((c.rise + c.riseMs + c.fly) / 2), easing: 'ease-in-out' },
        { transform: `${rest} scale(1)`, opacity: 1, offset: o(c.fly), easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
    ];
    if (spot) {
        const s = spot.w / c.icon;
        const tx = spot.x - c.icon / 2;
        const ty = spot.y - c.icon / 2;
        frames.push(
            { transform: `${px(tx, ty)} scale(${s * 1.15}, ${s * 0.85})`, opacity: 1, offset: o(c.fly + c.flyMs), easing: 'ease-out' },
            { transform: `${px(tx, ty)} scale(${s})`, opacity: 1, offset: o(Math.min(c.fly + c.flyMs + 60, c.length)) },
            { transform: `${px(tx, ty)} scale(${s})`, opacity: 1, offset: 1 },
        );
    } else {
        frames.push(
            { transform: `${px(restX, restY - 16)} scale(1.15)`, opacity: 0, offset: o(c.fly + c.flyMs) },
            { transform: `${px(restX, restY - 16)} scale(1.15)`, opacity: 0, offset: 1 },
        );
    }
    run(icon, frames);
    // the robot pops up (back out), his eyebrows jumping (fxFor browJump);
    // his move is character.js's CRATE_POSE
    const r = CRATE_POSE;
    const down = `translateY(${r.from}%)`;
    run(wrap, [
        { transform: down, offset: 0 },
        { transform: down, offset: o(r.at), easing: r.ease },
        { transform: 'translateY(0)', offset: o(r.at + r.ms) },
        { transform: 'translateY(0)', offset: o(c.out), easing: r.outEase },
        { transform: down, offset: o(c.out + c.outMs) },
        { transform: down, offset: 1 },
    ]);
    const jump = fxFor('browJump', false)[0];
    if (jump) {
        const dy = Number(String(jump.to.y).replace('=', ''));
        brows.animate([{ transform: 'none' }, { transform: `translateY(${pct(dy)}%)` }, { transform: 'none' }], {
            duration: jump.duration * 2000, iterations: (jump.repeat + 1) / 2, delay: r.at + r.ms, easing: 'ease-in-out',
        });
    }
    pup.animate([{ transform: 'none' }, { transform: `translateY(${r.bob.lift}%)` }, { transform: 'none' }], {
        duration: r.bob.ms, iterations: r.bob.times, delay: r.at + r.ms,
    });
    crateSound(crateSounds());
}

// No crate: whatever plays stops at once, its sounds too.
function stop(host) {
    host.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    host.innerHTML = '';
    host.hidden = true;
    stopCrateSound();
}

export function renderCrate(state) {
    const host = document.getElementById('newgame');
    if (!host) return;
    const crate = state.crate && crateScreen(state.screen) ? state.crate : null;
    const run = crate ? crate.run : null;
    if (run === shown) return;
    shown = run;
    if (crate) play(host, crate.game);
    else stop(host);
}
