// celebrate.js — one-shot motion for the two reward beats (DESIGN
// "Feedback", "Motion"): a correct check pulses the slots once (a runner
// word's once its letters have flown in from its sign, BACKLOG B-240; a
// letters word's once its last letter has landed in its slot, B-262) and
// small cogs, one per gear the word earns, fly from the TV into the console's
// gear counter, whose count flips up as they land (BACKLOG B-218), setting
// off as the TV's win ends (B-227: picture.js WIN_MS), each landing with a
// brass clink (B-246: audio.js cogSound, cogSounds; at the same times under
// reduced motion, where the count just changes); the TV's own win,
// its warm flash and its sparks start in picture.js (BACKLOG B-222); the
// round-end screen pops the
// earned stars in one after another and, when the round cleared its
// stage, then plays the stage-cleared moment (BACKLOG B-244, STAGE_CLEAR):
// that stage's bulb flares (it swells to 2.2x as its light comes on, an
// amber glow ring spreads from it and sparks burst, then it settles; in
// place of B-216's pop), with the power-up sound (audio.js stageSound),
// then the theme key the round earned pops in (human, 2026-10-24), then
// the thief pops up behind the score panel's top edge at its right,
// laughing with the stolen part (the stage's own, BACKLOG B-249), with his
// cackle, and ducks back; the
// spare bulb a perfect round earned pops in beside the stars right after
// them, before the bulb and the key (BACKLOG B-231); on the
// theme screen a key opening a theme pops the card's padlock off. As the
// cogs set off on a correct word, the lab's decorations cheer (BACKLOG
// B-252): each one shown in #play-decor (decorview.js) plays its decor.js
// REACT once, with Web Animations (decorview.js cheerOf); a new word
// cancels it, and under reduced motion none plays. It
// runs as a state subscriber after
// card.js, the round-end render and the gear counters' (cogs.js), compares the new state with the last
// one it saw and starts a tween only on the transition (status became
// 'correct', screen became 'round-end'); a re-render in the same state
// does nothing. Nothing here
// is game state: the flying cogs, the flare's ring and sparks and the
// thief exist only for their motion and are removed from the DOM when it
// ends (or the round end is left); every tween
// clears what it set, and the count the gear counter holds while the
// cogs fly ends as the one cogs.js rendered from state. STAGE_CLEAR,
// stageClearAt, stageSounds and thiefSpot are pure (BACKLOG B-244), as
// are gearTicks, changedFlaps, gearsDone, cogSounds (B-246), starsDone and
// spareDone; a Django test runs them through node.

import { motionFor } from './motion.js';
import { wordGears } from './gears.js';
import { cog, countText, showCount, turnGears, consoleCount } from './cogs.js';
import { WIN_MS } from './picture.js';
import { lettersLand, catchLands } from './runnerfx.js';
import { thiefSvg } from './thief.js';
import { cheerOf } from './decorview.js';
import { stageSound, stopStageSound, cogSound, stopCogSound } from './audio.js';

// Render cache (like the `tiles` Map in card.js): what the last render
// showed, so a transition can be told from a re-render; `gears` is the
// count it last saw (state.gears), the count before a word's gears.
let last = { screen: null, status: null, gears: null, opened: [] };

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function renderCelebrate(state) {
    const { screen, current } = state;
    const status = screen === 'play' && current.word ? current.status : null;
    const prev = last;
    const opened = (state.keys && state.keys.opened) || [];
    last = { screen, status, gears: state.gears, opened };

    if (status === 'correct' && prev.status !== 'correct') {
        // a runner word's letters fly from its sign into the slots first
        // (BACKLOG B-240, runnerfx.js): the slots pulse once they have landed;
        // a letters word's last letter flies from its gate into its slot
        // (BACKLOG B-262, runnerfx.js): they pulse once it has landed
        pulseBoxes(current.row ? (current.letters ? catchLands(reducedMotion()) : lettersLand(current.word.length, reducedMotion())) / 1000 : 0);
        // (a merge turn's words, BACKLOG B-265, were settled at their join,
        // before the lock: their gears are in state.gears already, and the
        // console's counter has held the count before them, cogs.js
        // consoleCount)
        const merge = !!current.merge;
        const gears = merge ? turnGears(state) : wordGears((state.round.results || [])[state.round.index]);
        flyGears(merge ? state.gears - gears : prev.gears, state.gears, gears);
        // a clink as each cog lands (BACKLOG B-246), also under reduced motion
        cogSound(cogSounds(gears));
        // and the lab's decorations cheer as the cogs set off (BACKLOG B-252)
        cheerDecor(state.lab);
    } else if (status !== 'correct' && prev.status === 'correct') {
        settle(document.querySelectorAll('#letter-boxes .letter-box'));
        // (the console's count, cogs.js consoleCount: a new merge turn's
        // gears, BACKLOG B-265, wait for its lock)
        settleGears(consoleCount(state));
        stopCogSound();
        calmDecor();
    }

    if (screen === 'round-end' && prev.screen !== 'round-end') {
        const spare = !!state.round.spareEarned;
        const cleared = !!state.round.justCleared;
        const key = !!state.round.keyEarned;
        popStars();
        if (spare) popSpare();
        if (cleared) {
            // a stage cleared (BACKLOG B-244): the flare, the key, the thief
            const at = stageClearAt(earnedStars(), spare, key);
            flareBulb(state.round.stage, at.flare);
            popThief(at.thief, state.round.stage);
            stageSound(stageSounds(at));
        }
        if (key) popKey(cleared, spare);
    } else if (screen !== 'round-end' && prev.screen === 'round-end') {
        settle(document.querySelectorAll('#round-stars .fill'));
        settleBulbs(document.querySelectorAll('#round-stages .bulb'));
        settle(document.querySelectorAll('#round-key'));
        settleSpare();
        settleStage();
    }

    // a key opened a theme, here on the theme screen
    if (screen === 'theme' && prev.screen === 'theme') {
        opened.filter((t) => !prev.opened.includes(t)).forEach(unlock);
    } else if (screen !== 'theme' && prev.screen === 'theme') {
        settleLocks();
    }
}

// --- Theme keys (human, 2026-10-24) ---

// The round's key (locks.js has shown it) pops in once the stars have
// (starsDone), after the spare bulb's pop when the round earned one
// (`afterSpare`, BACKLOG B-231) and after the stage bulb's flare when the
// round cleared its stage (`cleared`, BACKLOG B-244: stageClearAt's
// `key`): it scales up from 0 with the overshoot and turns into place.
// Reduced motion: it fades in, at the same time.
function popKey(cleared, afterSpare = false) {
    const key = document.getElementById('round-key');
    if (!key || key.hidden) return;
    const m = motionFor('keyPop', reducedMotion());
    const stars = earnedStars();
    const delay = cleared ? stageClearAt(stars, afterSpare, true).key : spareDone(stars, afterSpare);
    gsap.killTweensOf(key);
    const done = () => gsap.set(key, { clearProps: 'transform,opacity' });
    if (m.duration > 0) {
        gsap.fromTo(key, { scale: 0, rotation: m.turn }, {
            scale: m.scale, rotation: 0, duration: m.duration, ease: m.ease, delay, onComplete: done,
        });
    } else if (m.fade > 0) {
        gsap.fromTo(key, { opacity: 0 }, { opacity: 1, duration: m.fade, delay, onComplete: done });
    }
}

// The card of `theme` has just been opened (the render dropped its
// `is-locked` class, which hides the padlock): its padlock shows for the
// moment it rises, swells, turns and fades away, and the picture
// brightens from the locked dim. Reduced motion: the padlock fades out.
function unlock(theme) {
    const card = document.querySelector(`#theme-buttons .theme-btn[data-theme="${theme}"]`);
    const lock = card && card.querySelector('.padlock');
    if (!lock) return;
    const m = motionFor('unlock', reducedMotion());
    const img = card.querySelector('img');
    gsap.killTweensOf([lock, img]);
    const done = () => {
        gsap.set(lock, { clearProps: 'display,transform,opacity,y,scale,rotation' });
        if (img) gsap.set(img, { clearProps: 'filter' });
    };
    gsap.set(lock, { display: 'block' });
    if (img) gsap.fromTo(img, { filter: 'grayscale(0.85) brightness(0.55)' }, { filter: 'grayscale(0) brightness(1)', duration: m.duration || m.fade });
    if (m.duration > 0) {
        gsap.fromTo(lock, { y: 0, scale: 1, rotation: 0, opacity: 1 }, {
            y: -m.height, scale: m.scale, rotation: m.turn, opacity: 0, duration: m.duration, ease: m.ease, onComplete: done,
        });
    } else {
        gsap.fromTo(lock, { opacity: 1 }, { opacity: 0, duration: m.fade, onComplete: done });
    }
}

// Leaving the theme screen: an unlock still running stops.
function settleLocks() {
    const locks = document.querySelectorAll('#theme-buttons .padlock');
    const imgs = document.querySelectorAll('#theme-buttons .theme-btn img');
    if (!locks.length) return;
    gsap.killTweensOf([...locks, ...imgs]);
    gsap.set(locks, { clearProps: 'display,transform,opacity,y,scale,rotation' });
    gsap.set(imgs, { clearProps: 'filter' });
}

// Stop a running celebration on `els` and drop the inline transform and
// opacity it set, so the CSS render of state is what shows again.
function settle(els) {
    if (!els.length) return;
    gsap.killTweensOf(els);
    gsap.set(els, { clearProps: 'transform,opacity' });
}

// --- Correct: box pulse ---

// Every box scales up to `m.scale` and back once (yoyo), ease-out both
// ways, within `m.duration`. Reduced motion: a short opacity fade instead.
function pulseBoxes(delay = 0) {
    const boxes = document.querySelectorAll('#letter-boxes .letter-box');
    if (!boxes.length) return;
    const m = motionFor('pulse', reducedMotion());
    gsap.killTweensOf(boxes);
    const done = () => gsap.set(boxes, { clearProps: 'transform,opacity' });
    // `delay` seconds from now (a runner word's letters landing, or a
    // letters word's last one); nothing is set on the slots before it
    const later = delay > 0 ? { delay, immediateRender: false } : {};
    if (m.duration > 0) {
        gsap.fromTo(boxes, { scale: 1 }, {
            scale: m.scale,
            duration: m.duration / 2,
            ease: m.ease,
            yoyo: true,
            yoyoEase: true,
            repeat: 1,
            transformOrigin: '50% 50%',
            onComplete: done,
            ...later,
        });
    } else if (m.fade > 0) {
        gsap.fromTo(boxes, { opacity: 0.4 }, { opacity: 1, duration: m.fade, ease: m.ease, onComplete: done, ...later });
    }
}

// --- Correct: cogs fly into the gear counter (BACKLOG B-218) ---

// The counts the console's counter shows as each of `n` cogs lands
// (pure): from `from` (the count before the word's gears) up to `to`
// (state.gears now), in even steps, the last one `to`. A `from` that is
// not a count (nothing seen yet) shows `to` all along.
export function gearTicks(from, to, n) {
    const start = Number.isSafeInteger(from) && from >= 0 ? from : to;
    return Array.from({ length: Math.max(0, n) }, (_, i) => start + Math.round(((to - start) * (i + 1)) / n));
}

// Which flaps of `after` changed from `before` (pure): their indexes in
// `after`, the digits compared from the right (a digit with none under it
// in `before` changed too).
export function changedFlaps(before, after) {
    const a = String(before);
    const b = String(after);
    const out = [];
    for (let i = 0; i < b.length; i++) {
        const j = a.length - (b.length - i);
        if (j < 0 || a[j] !== b[i]) out.push(i);
    }
    return out;
}

// Seconds from when the cogs set off (as the TV's win ends, WIN_MS after
// the check, B-227) until the counter's last flip ends, for `n` cogs
// (pure): the last cog sets off (n - 1) staggers after the first, lands
// `gearFly.duration` later, then its flip.
export function gearsDone(n) {
    const fly = motionFor('gearFly', false);
    const flip = motionFor('gearFlip', false);
    return n > 0 ? (n - 1) * fly.stagger + fly.duration + flip.duration : 0;
}

// The cogs' clinks (BACKLOG B-246; audio.js cogSound's schedule, seconds
// after the check), pure: one 'clink' as each of `n` cogs lands in the
// gear counter (flyGears: it sets off WIN_MS after the check, one
// gearFly.stagger after the one before, and lands gearFly.duration later,
// its digit flipping). The motion's numbers, not reduced motion's: under
// reduced motion no cog flies and the count just changes, and the clinks
// come at the same times.
export function cogSounds(n) {
    const fly = motionFor('gearFly', false);
    const r = (x) => Math.round(x * 1000) / 1000;
    return Array.from({ length: Math.max(0, n) }, (_, i) => ['clink', r(WIN_MS / 1000 + i * fly.stagger + fly.duration)]);
}

// `n` small cogs (the word's gears, gears.js wordGears) pop out of the TV
// picture's centre once its win has played (WIN_MS after the check,
// B-227: hidden until then), rise a little apart and drop into the
// console's gear counter (#console-gears), one after the other; as each
// lands its counter's count goes one step up (gearTicks) with its changed
// digits flipping up and its cog turning a tooth. Until then the counter
// holds the count from before the word (`from`), which cogs.js has
// already replaced with `to`. The cogs live in a fixed, click-through
// layer that is removed when the last one lands; every flip clears what
// it set. Reduced motion: nothing here, the count just changes (cogs.js).
function flyGears(from, to, n) {
    const m = motionFor('gearFly', reducedMotion());
    if (n <= 0 || m.duration === 0) return;
    const card = document.querySelector('#screen-play .card');
    const host = document.querySelector('#console-gears');
    const target = host && host.firstElementChild;
    if (!card || !target) return;
    const hold = Number.isSafeInteger(from) && from >= 0 ? from : to;
    const ticks = gearTicks(hold, to, n);
    showCount(host, countText(hold));

    const r = card.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const half = m.size / 2;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const tx = t.left + t.width / 2;
    const ty = t.top + t.height / 2;

    const wait = WIN_MS / 1000;
    const layer = document.createElement('div');
    layer.className = 'gear-fly';
    layer.setAttribute('aria-hidden', 'true');
    gsap.set(layer, { visibility: 'hidden' });
    gsap.set(layer, { visibility: 'visible', delay: wait });
    let shown = countText(hold);
    for (let i = 0; i < n; i++) {
        const piece = document.createElement('span');
        piece.className = 'gear-fly-cog';
        piece.appendChild(cog());
        layer.appendChild(piece);
        const side = n === 1 ? 0 : ((2 * i) / (n - 1) - 1) * m.spread / 2;
        const at = wait + i * m.stagger;
        gsap.set(piece, { x: cx + side / 2 - half, y: cy - half, scale: 0.5, rotation: 0 });
        gsap.to(piece, { x: cx + side - half, y: cy - m.height - half, scale: 1, rotation: 90,
            duration: m.rise, delay: at, ease: 'power1.out' });
        gsap.to(piece, { x: tx - half, y: ty - half, scale: 0.8, rotation: 300,
            duration: m.duration - m.rise, delay: at + m.rise, ease: m.ease,
            onComplete: () => {
                piece.remove();
                if (i === n - 1) layer.remove();
                const text = countText(ticks[i]);
                const before = shown;
                shown = text;
                flipUp(host, before, text);
            } });
    }
    document.body.appendChild(layer);
}

// The counter shows `text`; the flaps that changed from `before` flip up
// (scaleY 0 -> 1) and its cog turns on to its next tooth (45 degrees: an
// 8-tooth cog looks the same there, so clearing the turn shows no jump).
// Also the header's counter as the day's box's cogs land (BACKLOG B-254,
// daybox.js).
export function flipUp(host, before, text) {
    const m = motionFor('gearFlip', false);
    showCount(host, text);
    const flaps = host.lastElementChild.children;
    const changed = changedFlaps(before, text).map((i) => flaps[i]).filter(Boolean);
    if (changed.length) {
        gsap.fromTo(changed, { scaleY: 0 }, {
            scaleY: 1, duration: m.duration, ease: m.ease, transformOrigin: '50% 50%',
            onComplete: () => gsap.set(changed, { clearProps: 'transform,transformOrigin' }),
        });
    }
    const wheel = host.firstElementChild;
    const turned = Number(gsap.getProperty(wheel, 'rotation')) || 0;
    gsap.to(wheel, {
        rotation: (Math.floor(turned / 45) + 1) * 45, duration: m.duration, ease: m.ease,
        transformOrigin: '50% 50%', overwrite: true,
        onComplete: () => gsap.set(wheel, { clearProps: 'transform,transformOrigin' }),
    });
}

// Leaving the correct word (the next word, the round end, the back
// arrow): cogs still waiting for the win to end or flying are dropped, a
// flip still running stops, and the console's counter shows `gears`
// (state.gears), as cogs.js renders it.
function settleGears(gears) {
    document.querySelectorAll('.gear-fly').forEach((layer) => {
        gsap.killTweensOf([layer, ...Array.from(layer.children)]);
        layer.remove();
    });
    const host = document.querySelector('#console-gears');
    if (!host || !host.firstElementChild) return;
    const parts = [host.firstElementChild, ...Array.from(host.lastElementChild.children)];
    gsap.killTweensOf(parts);
    gsap.set(parts, { clearProps: 'transform,transformOrigin' });
    showCount(host, countText(gears));
}

// --- Correct: the lab's decorations cheer (BACKLOG B-252) ---

// Each decoration the play screen shows (#play-decor, decorview.js: one
// `.decor-spot` per spot of `record`'s, lab.js shown) plays its decor.js
// REACT once as the TV's win ends (WIN_MS after the check, as the cogs set
// off): every track a Web Animation (id 'decor-cheer') on its part, fill
// 'forwards' over its delay (a part that shows only while it plays is
// hidden in CSS and its frames start and end hidden), cancelled when it
// finishes, so the drawing at rest is game.css's again. A cheer still due
// or playing is cancelled first. Reduced motion: no reaction.
function cheerDecor(record) {
    const host = document.querySelector('#play-decor');
    if (!host) return;
    calmDecor(host);
    if (reducedMotion()) return;
    for (const { spot, tracks } of cheerOf(record, WIN_MS)) {
        const box = host.querySelector(`.decor-spot[data-spot="${spot}"]`);
        if (!box) continue;
        for (const t of tracks) {
            const el = box.querySelector(`.dc-${t.part}`);
            if (!el || typeof el.animate !== 'function') continue;
            const a = el.animate(t.frames, { ...t.timing, id: 'decor-cheer' });
            a.onfinish = () => a.cancel();
        }
    }
}

// Leaving the correct word (a new word, the round end, the back arrow):
// the decorations' cheer, waiting for the win to end or playing, stops.
function calmDecor(host = document.querySelector('#play-decor')) {
    if (!host || typeof host.getAnimations !== 'function') return;
    for (const a of host.getAnimations({ subtree: true })) if (a.id === 'decor-cheer') a.cancel();
}

// --- Round end: the stars, the spare bulb, the cleared stage's bulb ---

// How many stars the round-end render marked earned (its `earned` class).
function earnedStars() {
    return document.querySelectorAll('#round-stars .earned .fill').length;
}

// Seconds after the round-end screen shows when its `stars` earned stars
// have popped in (the last one's pop ends); 0 with none. Pure.
export function starsDone(stars) {
    const m = motionFor('starPop', false);
    return stars > 0 ? (stars - 1) * m.stagger + m.duration : 0;
}

// Seconds after the round-end screen shows when the stars and, with
// `spare` (the round earned a spare bulb, BACKLOG B-231), the spare
// bulb's pop after them are done: when the stage-cleared moment's flare
// starts (BACKLOG B-244). Pure.
export function spareDone(stars, spare) {
    return starsDone(stars) + (spare ? motionFor('sparePop', false).duration : 0);
}

// --- Round end: a stage cleared (BACKLOG B-244) ---

// The stage-cleared moment, in its order after the stars and the spare
// bulb (starting values, DECISIONS 2026-12-15), ms:
//   - flare: the cleared stage's bulb (in place of B-216's pop), `ms` in
//     all: it swells to `swell` times its size in `up` while its light
//     comes on, holds `hold`, and settles back into its place in the row
//     for the rest; from its start an amber glow ring spreads from it to
//     `ringTo` times the bulb's size over `ring`, fading over its last
//     `ringFade` of it, and `sparks` sparks (amber and cream by turns)
//     `sparkSize` px across, burst from it `sparkAt` in, flying `spark` px
//     (near and far by turns) over `sparkMs`, fading as they land.
//     Reduced motion: its light comes on with a fade of `fade`; no swell,
//     ring or sparks.
//   - key: the theme key the round earned pops in (motion.js keyPop)
//     `after` ms after the flare ends.
//   - thief: `after` ms after the key's pop ends (after the flare with no
//     key), the thief (thief.js, laughing, facing left toward the robot,
//     the stolen part held up in his claw), `height` px tall, pops up from
//     behind the score panel's top edge at its right until `peek` of his
//     height shows over it, in `rise`, laughs (the cackle `laugh` ms in)
//     and ducks back in `duck`, `ms` in all. His right side is `inset` px
//     in from the panel's right edge, or with the key shown `gap` px left
//     of the key, so he never covers it; his clip box reaches `reach` px
//     past his left side for the part in his claw. Reduced motion: he
//     fades in where he peeks (`fade`), laughs and fades out.
export const STAGE_CLEAR = {
    flare: { ms: 700, swell: 2.2, up: 200, hold: 100, ring: 360, ringTo: 3.6, ringFade: 0.6, sparks: 10, sparkSize: 8, sparkAt: 80, spark: [28, 42], sparkMs: 560, fade: 300 },
    key: { after: 0 },
    thief: { after: 100, ms: 900, rise: 200, duck: 220, height: 66, peek: 0.6, inset: 24, gap: 8, reach: 14, laugh: 140, fade: 180 },
};

const round3 = (t) => Math.round(t * 1000) / 1000;

// When each part of the stage-cleared moment starts, in seconds after the
// round-end screen shows (pure): `flare` once the stars (and with `spare`
// the spare bulb) have popped in (spareDone); with `key` (the round earned
// a theme key) the key's pop when the flare has ended (else null); the
// `thief` when the key's pop has ended (with no key, when the flare has);
// `end` when he has ducked back.
export function stageClearAt(stars, spare, key) {
    const c = STAGE_CLEAR;
    const flare = round3(spareDone(stars, spare));
    const flareEnd = flare + c.flare.ms / 1000;
    const keyAt = key ? round3(flareEnd + c.key.after / 1000) : null;
    const thief = round3((key ? keyAt + motionFor('keyPop', false).duration : flareEnd) + c.thief.after / 1000);
    return { flare, key: keyAt, thief, end: round3(thief + c.thief.ms / 1000) };
}

// The moment's sounds (audio.js stageSound's schedule, seconds after the
// round-end screen shows; pure): the power-up as the bulb flares, the
// thief's cackle as he laughs. `at` is stageClearAt's.
export function stageSounds(at) {
    return [['powerup', at.flare], ['cackle', round3(at.thief + STAGE_CLEAR.thief.laugh / 1000)]];
}

// Where the thief peeks (pure), in the frame of the round-end screen's
// box (`screen`, its left and top): `panel` the score panel's box, `key`
// the round key's box while it shows, else null. Returns his clip box
// ({ left, top, width, height }: from `head` px above his top, once up, to
// the panel's top edge plus its `border`, and from `reach` px left of him
// to his right side; he slides inside it), his size ({ w, h }), his `x` in
// it and his `y`, `up` and hidden (`down`, under its bottom, behind the
// panel). His right side is STAGE_CLEAR.thief.inset px in from the panel's
// right edge, or with a key `gap` px left of it.
export function thiefSpot(screen, panel, key = null, border = 3, head = 4) {
    const t = STAGE_CLEAR.thief;
    const h = t.height;
    const w = Math.round((h * 134) / 150 * 10) / 10;
    const right = key ? key.left - t.gap : panel.right - t.inset;
    const shown = Math.round(h * t.peek);
    const height = head + shown + border;
    return {
        left: round3(right - w - t.reach - screen.left),
        top: round3(panel.top - shown - head - screen.top),
        width: round3(w + t.reach),
        height,
        w,
        h,
        x: t.reach,
        up: head,
        down: height,
    };
}

// Drop what the flare and the spare's pop set inline (the light, the
// scale, the flare's place over its neighbours), so the render's class (lit
// or `off`) is what shows again.
function unsetBulbs(bulbs) {
    gsap.set(bulbs, { clearProps: 'transform,transformOrigin,zIndex' });
    bulbs.forEach((b) => b.style.removeProperty('--lit'));
}

// Leaving the round-end screen: a flare still running or waiting stops.
function settleBulbs(bulbs) {
    if (!bulbs.length) return;
    gsap.killTweensOf(bulbs);
    unsetBulbs(bulbs);
}

// The bulb of `stage` (the round's, which it just cleared; the render
// has lit it) stays dark until `at` s (stageClearAt's flare: the stars
// and the spare bulb have popped in), then flares (STAGE_CLEAR.flare): its
// light comes on as it swells, over its neighbours, and settles back,
// while the glow ring and the sparks burst from it (flareBurst). Reduced
// motion: its light fades in; no swell, ring or sparks.
function flareBulb(stage, at) {
    const bulb = document.querySelector(`#round-stages .bulb[data-stage="${stage}"]`);
    if (!bulb) return;
    const f = STAGE_CLEAR.flare;
    gsap.killTweensOf(bulb);
    gsap.set(bulb, { '--lit': 0, zIndex: 1 });
    if (reducedMotion()) {
        gsap.to(bulb, { '--lit': 1, duration: f.fade / 1000, ease: 'power1.out', delay: at, onComplete: () => unsetBulbs([bulb]) });
        return;
    }
    const up = f.up / 1000;
    gsap.timeline({ delay: at, onComplete: () => unsetBulbs([bulb]) })
        .to(bulb, { '--lit': 1, duration: up, ease: 'power2.out' }, 0)
        .to(bulb, { scale: f.swell, duration: up, ease: 'power2.out', transformOrigin: '50% 50%' }, 0)
        .to(bulb, { scale: 1, duration: (f.ms - f.up - f.hold) / 1000, ease: 'power2.inOut' }, (f.up + f.hold) / 1000);
    flareBurst(bulb, at);
}

// The flare's glow ring and sparks, from the bulb's middle, in a fixed,
// click-through layer over the page (as the cogs' and the TV's sparks, so
// nothing flying can scroll the page), hidden until `at` s and removed
// when the last spark has faded.
function flareBurst(bulb, at) {
    const f = STAGE_CLEAR.flare;
    const r = bulb.getBoundingClientRect();
    const size = r.width || 18;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const layer = document.createElement('div');
    layer.className = 'stage-flare';
    layer.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('span');
    ring.className = 'stage-ring';
    layer.appendChild(ring);
    gsap.set(ring, { x: cx - size / 2, y: cy - size / 2, width: size, height: size, opacity: 0, scale: 1 });
    const fade = (f.ring * f.ringFade) / 1000;
    gsap.timeline({ delay: at })
        .set(ring, { opacity: 1 }, 0)
        .to(ring, { scale: f.ringTo, duration: f.ring / 1000, ease: 'power1.out' }, 0)
        .to(ring, { opacity: 0, duration: fade, ease: 'power1.in' }, f.ring / 1000 - fade);
    for (let i = 0; i < f.sparks; i++) {
        const spark = document.createElement('span');
        spark.className = i % 2 ? 'stage-spark is-cream' : 'stage-spark';
        layer.appendChild(spark);
        const turn = (Math.PI * 2 * i) / f.sparks - Math.PI / 2;
        const far = f.spark[i % 2];
        const half = f.sparkSize / 2;
        gsap.set(spark, { x: cx - half, y: cy - half, width: f.sparkSize, height: f.sparkSize, opacity: 0, scale: 1 });
        gsap.timeline({ delay: at + f.sparkAt / 1000, onComplete: i === f.sparks - 1 ? () => layer.remove() : undefined })
            .set(spark, { opacity: 1 }, 0)
            .to(spark, { x: cx - half + Math.cos(turn) * far, y: cy - half + Math.sin(turn) * far, scale: 0.4,
                duration: f.sparkMs / 1000, ease: 'power2.out' }, 0)
            .to(spark, { opacity: 0, duration: f.sparkMs / 1000, ease: 'power2.in' }, 0);
    }
    document.body.appendChild(layer);
}

// The thief pops up behind the score panel's top edge at its right
// (thiefSpot) at `at` s (stageClearAt's thief: after the key's pop), the
// stolen part held up in his claw (the part of `stage`, the stage just
// cleared, whose boss he is: BACKLOG B-249, machine.js's drawing), laughs
// and ducks back, inside a clip box
// put just before the panel, so he is drawn over the stage row (the wall
// behind him) and under the panel (game.css: both are positioned). Removed
// when he has ducked back. Reduced motion: he fades in where he peeks, and
// out.
function popThief(at, stage) {
    const screen = document.getElementById('screen-round-end');
    const panel = screen && screen.querySelector('.round-panel');
    if (!panel) return;
    const key = document.getElementById('round-key');
    const box = (el) => el.getBoundingClientRect();
    const spot = thiefSpot(box(screen), box(panel), key && !key.hidden ? box(key) : null);
    const t = STAGE_CLEAR.thief;
    const clip = document.createElement('div');
    clip.className = 'stage-thief';
    clip.setAttribute('aria-hidden', 'true');
    Object.assign(clip.style, { left: `${spot.left}px`, top: `${spot.top}px`, width: `${spot.width}px`, height: `${spot.height}px` });
    const thief = thiefSvg(stage);
    thief.classList.add('is-laugh');
    thief.style.width = `${spot.w}px`;
    thief.style.left = `${spot.x}px`;
    clip.appendChild(thief);
    screen.insertBefore(clip, panel);
    const done = () => clip.remove();
    if (reducedMotion()) {
        gsap.set(thief, { y: spot.up, opacity: 0 });
        gsap.timeline({ delay: at, onComplete: done })
            .to(thief, { opacity: 1, duration: t.fade / 1000 }, 0)
            .to(thief, { opacity: 0, duration: t.fade / 1000 }, (t.ms - t.fade) / 1000);
        return;
    }
    gsap.set(thief, { y: spot.down });
    gsap.timeline({ delay: at, onComplete: done })
        .to(thief, { y: spot.up, duration: t.rise / 1000, ease: 'power2.out' }, 0)
        .to(thief, { y: spot.down, duration: t.duck / 1000, ease: 'power2.in' }, (t.ms - t.duck) / 1000);
}

// Leaving the round-end screen: the flare's ring and sparks and the thief,
// still running or waiting, go, and so do their sounds still due.
function settleStage() {
    document.querySelectorAll('.stage-flare, .stage-thief').forEach((el) => {
        gsap.killTweensOf([el, ...Array.from(el.children)]);
        el.remove();
    });
    stopStageSound();
}

// --- Round end: the spare bulb (BACKLOG B-231) ---

// The spare bulb a perfect round earned (main.js has shown it, lit) is
// not there until the stars have popped in (starsDone), then it grows
// from nothing past its size and settles back while its light comes on
// (`sparePop`). Reduced motion: it fades in.
function popSpare() {
    const bulb = document.getElementById('round-spare');
    if (!bulb || bulb.hidden) return;
    const m = motionFor('sparePop', reducedMotion());
    const stars = document.querySelectorAll('#round-stars .earned .fill').length;
    const delay = starsDone(stars);
    gsap.killTweensOf(bulb);
    if (m.duration > 0) {
        gsap.set(bulb, { scale: 0, '--lit': 0, transformOrigin: '50% 50%' });
        gsap.timeline({ delay, onComplete: () => unsetBulbs([bulb]) })
            .to(bulb, { '--lit': 1, duration: m.duration / 2, ease: m.ease }, 0)
            .to(bulb, { scale: m.scale, duration: m.duration / 2, ease: m.ease }, 0)
            .to(bulb, { scale: 1, duration: m.duration / 2, ease: m.ease }, m.duration / 2);
    } else if (m.fade > 0) {
        gsap.fromTo(bulb, { opacity: 0 }, { opacity: 1, duration: m.fade, delay, onComplete: () => gsap.set(bulb, { clearProps: 'opacity' }) });
    }
}

// Leaving the round-end screen: the spare bulb's pop, still running or
// waiting, stops and what it set inline (its scale, light or fade) goes.
function settleSpare() {
    const spare = document.querySelectorAll('#round-spare');
    if (!spare.length) return;
    gsap.killTweensOf(spare);
    unsetBulbs(spare);
    gsap.set(spare, { clearProps: 'opacity' });
}

// --- Round end: star pop ---

// The fill layer of each earned star (class `earned` is set by the
// round-end render) scales in from 0 with the overshoot, one star
// `m.stagger` after the previous. Reduced motion: each fades in instead.
function popStars() {
    const fills = document.querySelectorAll('#round-stars .earned .fill');
    if (!fills.length) return;
    const m = motionFor('starPop', reducedMotion());
    gsap.killTweensOf(fills);
    const done = () => gsap.set(fills, { clearProps: 'transform,opacity' });
    if (m.duration > 0) {
        gsap.fromTo(fills, { scale: 0 }, {
            scale: m.scale,
            duration: m.duration,
            ease: m.ease,
            stagger: m.stagger,
            transformOrigin: '50% 50%',
            onComplete: done,
        });
    } else if (m.fade > 0) {
        gsap.fromTo(fills, { opacity: 0 }, { opacity: 1, duration: m.fade, ease: m.ease, stagger: m.stagger, onComplete: done });
    }
}
