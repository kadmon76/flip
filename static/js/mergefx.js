// mergefx.js — merge sorting's feel (BACKLOG B-266, M8e; PROGRESSION.md
// "Games"; its board is drawn by mergeview.js, its rules are merge.js's).
// The only place merge sorting's one-shot motion starts. A state
// subscriber after mergeview.js: it compares the round's board with what
// it last rendered (its render cache, `last`: the round, the joins made so
// far, the last join and the piles) and plays a transition once; a
// re-render in the same state does nothing. It never mutates state. Web
// Animations only, never on what GSAP moves: what flies is a copy of a
// pile (class `merge-temp merge-copy`, drawn by mergeview.js drawPile with
// the look it had, less a red the join ended: copyLook), so GSAP's
// Draggable keeps the piles to itself; the
// pile it stands for is held hidden (opacity) until its copy lands, and
// the parts that move inside a pile (its inner layer, its crate's back and
// front, its lamp, its label, its cards and their words) are ones GSAP
// never touches.
//   - the deal: as the round starts the five cards drop onto their places
//     one after another, each from above with a small bump
//   - a right join: the dragged pile glides onto the target. Two cards:
//     the crate rises round them from its place's bottom line as they
//     settle into it, the newest in front. A card into a crate: it drops
//     in and the crate squashes. A crate onto a card: the card settles into
//     its back. Then its lamp lights teal with a flare and cream dust puffs
//     from its lip
//   - a full bin (the join that gives a theme's crate all its cards): the
//     crate swells and becomes the bin, its label plate flipping down into
//     place with its theme's picture, and a ring of cream and teal sparks
//     bursts from it
//   - a wrong join: the dragged pile dips onto the target and springs back
//     on an arc to its place; the target rattles and both flash red twice
//     (a crate's lamp, a card's border; then they stay red, mergeview.js)
//   - the reveal (a card's third miss, or the round's last bulb, on a
//     wrong join): the wrong join's bounce, then the card lifts by itself,
//     glows amber and flies on an arc onto its partner pile, joining it as
//     a right join, its lamp amber
// His hint (the card and its partner pile glowing amber) is a CSS loop
// (game.css merge-hint), its period MERGEFX.hint, set here. The TV's
// tune-in at an answer is tv.js's.
// Reduced motion: fades only (the deal fades the cards in; a join fades
// the dragged pile out where it was let go and the joined pile in at the
// target as its lamp lights, the full bin's label fading in after; a wrong
// join dims both piles and brings them back as they flash red; the reveal,
// after the wrong join's dim, glows the card amber, then fades it out and
// the pile in). The lamps' light and flashes stay; the hint's glow is
// steady (game.css). No arc, bump, squash, rattle, dust or sparks.
// What it adds to the board (the copies, the dust, the sparks; class
// `merge-temp`) goes when its motion ends or the board changes, and while
// one is in the scene game.css clips the play screen, so nothing in flight
// can make the page scroll; a lamp's light or flash (`merge-glint`, in its
// pile) goes when it ends. A press on the board settles what still plays,
// so the kid never grabs a pile still held hidden. Its sounds (audio.js
// sortSound, the sorting bins' with one of its own, `fill`) play from the
// same plan, under reduced motion too; nothing here reads the mute:
// without sound every outcome still shows (the teal lamp and the TV coming
// on, the full bin's label, the red lamp or border and the pile springing
// back and the bulb, the amber glow, the card flying by itself).

import { MERGEVIEW, boardLayout, pileBox, pileSpot, pileLook, drawPile } from './mergeview.js';
import { EASES, pathFrames, dustSpecs, flashFrames, rattleFrames, squashFrames } from './sortfx.js';
import { sortSound, stopSortSound } from './audio.js';

// The numbers (ms, px, degrees; starting values the human tunes, DECISIONS
// 2026-12-26):
//   deal     the deal: each card from `from` px over its place in `ms`,
//            ease-out, past it by `bump` px, back in `settle`; `gap` ms
//            between one card and the next; each fades in over `fade`
//   glide    a join: the dragged pile from where it was let go onto the
//            target, ease-out
//   rise     two cards: the crate rising round them from its place's
//            bottom line, back.out(`back`), as they settle into it
//            (`settle`, ease-out)
//   drop     a card into a crate: from `fall` px over its spot into it,
//            ease-in
//   squash   the crate as it lands: `to` tall and `wide` wide about its
//            bottom, and back
//   lamp     its lamp's light coming on: a flare `grow` times its size,
//            gone in `ms`
//   dust     `count` cream specks puffing from the crate's lip
//   full     the full bin, `after` ms after the join lands: it swells to
//            `swell.to` and back (`swell.ms`, about its bottom), its front
//            growing into the bin's as its cards sink deeper (`morph`),
//            its label plate flipping down into place (`flip`: from `at`
//            ms after the swell starts, rotateX from -90deg, with
//            `perspective`), and the ding `ding` ms after the swell starts
//   sparks   the full bin's ring: `count` sparks, from `at` ms after the
//            swell starts, from `from` to `to` of the bin's half size
//   dip      a wrong join: onto the target, ease-in
//   spring   then back on an arc to its place, back.out(`back`), the arc's
//            top `arc` px over its line
//   rattle   the target: ±`deg` degrees `times` times in `ms`
//   flash    both piles: red `times` times in `ms`
//   lift     the reveal: the card rises `px` px to `scale`, ease-out,
//            glowing amber
//   reveal   then flies on an arc onto its partner (ease-in-out)
//   hint     the hint's amber glow pulse (the dome's ready glow's)
//   fade     a fade under reduced motion; `dim` the wrong join's dim
//   frame    a path or a back.out is baked this often
export const MERGEFX = {
    deal: { ms: 240, from: 24, bump: 4, settle: 100, gap: 80, fade: 120 },
    glide: { ms: 120 },
    rise: { ms: 200, back: 1.4, settle: 200 },
    drop: { ms: 200, fall: 26 },
    squash: { ms: 160, to: 0.94, wide: 1.03 },
    lamp: { ms: 600, grow: 1.8 },
    dust: { count: 6, ms: 420, rise: [10, 16], out: [6, 10, 14] },
    full: { after: 160, swell: { ms: 300, to: 1.08 }, morph: 200, flip: { at: 100, ms: 200, perspective: 160 }, ding: 100 },
    sparks: { count: 8, at: 120, ms: 480, from: 0.35, to: 1.1 },
    dip: { ms: 120 },
    spring: { ms: 400, back: 1.4, arc: 30 },
    rattle: { deg: 4, times: 2, ms: 300 },
    flash: { times: 2, ms: 400 },
    lift: { ms: 200, px: 14, scale: 1.08 },
    reveal: { ms: 400, arc: 48 },
    hint: { ms: 1200 },
    fade: 200,
    dim: 0.35,
    frame: 1000 / 60,
};

const F = MERGEFX;

// --- The pure part (no DOM) ---

// What the motion reads of `state`: null unless a merge round's board is
// on the play screen; else its round, the joins made so far, the last one
// (merge.js join's kind, its places, the card it missed and, on a reveal,
// the wrong join's places, main.js onJoin), its piles and the board (for
// their looks, mergeview.js pileLook).
export function fxView(state) {
    if (!state || state.screen !== 'play' || !state.round || state.round.game !== 'merge') return null;
    const board = state.round.board;
    const c = state.current;
    if (!board || !Array.isArray(board.piles) || !c || !c.merge) return null;
    return {
        round: state.roundsStarted,
        joins: board.joins || 0,
        last: board.last || null,
        piles: board.piles.map((p) => ({ id: p.id, theme: p.theme, place: p.place, cards: [...p.cards], full: !!p.full })),
        board,
    };
}

// The pile of view `view` in place `place`, or null (pure).
export const pileOf = (view, place) => (view && Array.isArray(view.piles) && Number.isInteger(place)
    ? view.piles.find((p) => p.place === place) || null : null);

// How a pile `mover` joins pile `target` (pure): 'pair' (two loose cards:
// a crate rises round them), 'drop' (a loose card into a crate) or 'pack'
// (a crate onto a card or a crate: the target's cards settle into its
// back).
export function shapeOf(mover, target) {
    const loose = (p) => !!p && p.cards.length === 1;
    if (loose(mover)) return loose(target) ? 'pair' : 'drop';
    return 'pack';
}

// The motion and sounds from view `prev` to `now` (fxView): { steps,
// sounds, length }. `reduced`: fades only. `steps`, each { kind, at, ms,
// ... } (ms from now; `pile` a pile's id, `on` 'pile' (the pile on the
// board) or 'copy' (its copy, a `copy` step's)):
//   deal      the pile's inner layer drops onto its place
//   fadeIn    the pile fades in (reduced motion's deal)
//   copy      a copy of the pile as it was (`prev`'s) along `beats` ([{ at,
//             point, place, ease, arc, opacity }]: `point` 'start' (where
//             it was let go), 'home' (its place), 'over' (on the pile in
//             `place`), 'onto' (on the loose card in `place`), 'mouth' (over
//             the front card's spot in the crate in `place`), 'nspot' (its
//             box on `place`'s bottom line), 'lift' (over its place,
//             lifted)), `lifted` (the lifted look), `glow` (when its amber
//             glow comes on, or null)
//   hold      the pile hidden until `ms`, then fading in over `fade`
//   dim       dims to MERGEFX.dim and back
//   rise      the joined crate's back, front and lamp rise from its
//             place's bottom line
//   enter     the card `word` of the joined pile from `from` ('old': its
//             spot in the target pile; 'onto': the target's loose card's
//             spot; 'mouth': over its spot) into its spot (`ease`); the
//             cards already in a crate rise to make room for the one
//             dropping in
//   squash, dust                  the joined crate's
//   lampHold                      the pile's lamp held dark
//   light                         its lamp's light coming on (`tone`
//                                 'teal' or 'amber'; `grow`)
//   full                          the full bin: its swell, its morph from
//                                 the crate and its label's flip (under
//                                 reduced motion `label`: it fades in)
//   sparks                        its ring of sparks (`tone`)
//   flash                         the pile red (`stay`: it stays red after)
//   rattle                        the pile's
// `sounds`: audio.js sortSound's schedule ([name, seconds, ...args]);
// `length`: ms until the last step ends. Nothing on a re-render nor on
// the hint.
export function fxPlan(prev, now, { reduced = false } = {}) {
    const plan = { steps: [], sounds: [], length: 0 };
    if (!now) return plan;
    const step = (s) => plan.steps.push(s);
    const sound = (name, ms, ...args) => plan.sounds.push([name, Math.round(ms) / 1000, ...args]);
    const fresh = !prev || prev.round !== now.round;
    if (fresh) {
        (reduced ? dealFaded : deal)(now, step, sound);
    } else if (now.joins > prev.joins && now.last) {
        const kind = now.last.kind;
        if (kind === 'right') joinRight(prev, now, step, sound, reduced);
        else if (kind === 'wrong') joinWrong(prev, now, step, sound, reduced);
        else if (kind === 'reveal') joinReveal(prev, now, step, sound, reduced);
    }
    plan.length = plan.steps.reduce((m, s) => Math.max(m, s.at + s.ms + (s.fade || 0)), 0);
    plan.sounds.sort((a, b) => a[1] - b[1]);
    return plan;
}

// The deal: place by place (the top row left to right, then the second,
// then the bottom right), each card dropping onto its place, each with a
// soft paper slide.
function deal(now, step, sound) {
    const d = F.deal;
    [...now.piles].sort((a, b) => a.place - b.place).forEach((p, i) => {
        step({ kind: 'deal', pile: p.id, at: i * d.gap, ms: d.ms + d.settle });
        sound('slide', i * d.gap, d.ms / 1000);
    });
}

// Reduced motion: the cards fade in, with the same sounds.
function dealFaded(now, step, sound) {
    const d = F.deal;
    [...now.piles].sort((a, b) => a.place - b.place).forEach((p, i) => {
        step({ kind: 'fadeIn', pile: p.id, at: 0, ms: F.fade });
        sound('slide', i * d.gap, d.ms / 1000);
    });
}

// Where the mover's copy ends, over the target in place `place`, for a
// join of shape `shape` (shapeOf).
const ARRIVE = { pair: 'onto', drop: 'mouth', pack: 'nspot' };

// A right join: the dragged pile (in `from`) onto the target (in `to`).
function joinRight(prev, now, step, sound, reduced) {
    const { from, to } = now.last;
    const mover = pileOf(prev, from);
    const target = pileOf(prev, to);
    const joined = pileOf(now, to);
    if (!mover || !target || !joined) return;
    if (reduced) {
        step({ kind: 'copy', pile: mover.id, at: 0, ms: F.fade, lifted: true, glow: null,
            beats: [{ at: 0, point: 'start' }, { at: F.fade, point: 'start', opacity: 0 }] });
        landFaded(step, sound, target, joined, 0, 'teal');
        return;
    }
    const shape = shapeOf(mover, target);
    step({ kind: 'copy', pile: mover.id, at: 0, ms: F.glide.ms, lifted: true, glow: null,
        beats: [{ at: 0, point: 'start' }, { at: F.glide.ms, point: ARRIVE[shape], place: to, ease: 'out' }] });
    land(step, sound, { mover, target, joined, shape, at: F.glide.ms, tone: 'teal' });
}

// The joined pile takes over from the copies at `at` (the mover's copy is
// on the target): the target's copy stands until then, the joined pile
// hidden; then the shape's settle, the lamp's light, the dust (and the
// squash on a crate), and on a full bin its swell, label and sparks.
function land(step, sound, { mover, target, joined, shape, at, tone }) {
    const settle = shape === 'pair' ? F.rise.settle : shape === 'drop' ? F.drop.ms : F.rise.settle;
    const down = at + settle;
    step({ kind: 'copy', pile: target.id, at: 0, ms: at, lifted: false, glow: null,
        beats: [{ at: 0, point: 'home' }, { at, point: 'home' }] });
    step({ kind: 'hold', pile: joined.id, on: 'pile', at: 0, ms: at, fade: 0 });
    if (shape === 'pair') {
        step({ kind: 'rise', pile: joined.id, at, ms: F.rise.ms });
        step({ kind: 'enter', pile: joined.id, word: target.cards[0], from: 'old', at, ms: settle, ease: 'out' });
        step({ kind: 'enter', pile: joined.id, word: mover.cards[0], from: 'onto', at, ms: settle, ease: 'out' });
    } else if (shape === 'drop') {
        step({ kind: 'enter', pile: joined.id, word: mover.cards[0], from: 'mouth', at, ms: settle, ease: 'in' });
        target.cards.forEach((word) => step({ kind: 'enter', pile: joined.id, word, from: 'old', at, ms: settle, ease: 'out' }));
    } else {
        target.cards.forEach((word) => step({ kind: 'enter', pile: joined.id, word, from: 'old', at, ms: settle, ease: 'out' }));
    }
    step({ kind: 'lampHold', pile: joined.id, on: 'pile', at: 0, ms: down });
    step({ kind: 'light', pile: joined.id, at: down, ms: F.lamp.ms, tone, grow: F.lamp.grow });
    if (shape !== 'pair') step({ kind: 'squash', pile: joined.id, at: down, ms: F.squash.ms });
    step({ kind: 'dust', pile: joined.id, at: down, ms: F.dust.ms });
    sound('thunk', down, 1);
    sound('tick', down + 30);
    if (joined.full && !target.full) {
        const swell = down + F.full.after;
        step({ kind: 'full', pile: joined.id, at: swell, ms: F.full.swell.ms });
        step({ kind: 'sparks', pile: joined.id, at: swell + F.sparks.at, ms: F.sparks.ms, tone });
        sound('fill', swell + F.full.ding);
    }
}

// Reduced motion: the target's copy fades out and the joined pile in at
// `at` (its lamp lighting as it comes), the full bin's label after it.
function landFaded(step, sound, target, joined, at, tone) {
    const t = at + F.fade;
    step({ kind: 'copy', pile: target.id, at: 0, ms: t + F.fade, lifted: false, glow: null,
        beats: [{ at: 0, point: 'home' }, { at: t, point: 'home' }, { at: t + F.fade, point: 'home', opacity: 0 }] });
    step({ kind: 'hold', pile: joined.id, on: 'pile', at: 0, ms: t, fade: F.fade });
    step({ kind: 'lampHold', pile: joined.id, on: 'pile', at: 0, ms: t });
    step({ kind: 'light', pile: joined.id, at: t, ms: F.lamp.ms, tone, grow: 1 });
    sound('thunk', t, 1);
    sound('tick', t + 30);
    if (joined.full && !target.full) {
        step({ kind: 'label', pile: joined.id, at: t + F.fade, ms: F.fade });
        sound('fill', t + F.fade);
    }
}

// The wrong join's piles: the dragged one (`from`) and the target (`to`),
// as they were and as they are (a revealed card's pile is gone now).
function wrongPiles(prev, now, from, to) {
    const dragged = pileOf(prev, from);
    const target = pileOf(prev, to);
    if (!dragged || !target) return null;
    const still = (p) => now.piles.some((q) => q.id === p.id);
    const look = (p) => {
        const q = now.piles.find((r) => r.id === p.id);
        if (!q) return false;
        const l = pileLook(now.board, q);
        return q.cards.length > 1 ? l.lamp === 'is-wrong' : l.wrong;
    };
    return { dragged, target, still, look };
}

// A wrong join: the dragged pile dips onto the target and springs back on
// an arc to its place (its pile held hidden until then); the target
// rattles and both flash red twice. `moves`: the revealed card's copy goes
// on from there (the reveal), so its beats are left open.
function bounce(step, sound, w, { open = null } = {}) {
    const { dragged, target, still, look } = w;
    const dip = F.dip.ms;
    const back = dip + F.spring.ms;
    const beats = [{ at: 0, point: 'start' }, { at: dip, point: 'over', place: target.place, ease: 'in' },
        { at: back, point: 'home', ease: 'back', arc: F.spring.arc }];
    if (open !== dragged.id) {
        step({ kind: 'copy', pile: dragged.id, at: 0, ms: back, lifted: true, glow: null, beats });
        if (still(dragged)) step({ kind: 'hold', pile: dragged.id, on: 'pile', at: 0, ms: back, fade: 0 });
    }
    step({ kind: 'flash', pile: dragged.id, on: 'copy', at: dip, ms: F.flash.ms, stay: look(dragged) });
    const on = still(target) ? 'pile' : 'copy';
    step({ kind: 'rattle', pile: target.id, on, at: dip, ms: F.rattle.ms });
    step({ kind: 'flash', pile: target.id, on, at: dip, ms: F.flash.ms, stay: look(target) });
    sound('thunk', dip, 0.6);
    sound('tick', dip + 30);
    sound('boing', dip);
    return { beats, back };
}

// Reduced motion: both piles dim and come back as they flash red.
function bounceFaded(step, sound, w) {
    const { dragged, target, still, look } = w;
    for (const p of [dragged, target]) {
        const on = still(p) ? 'pile' : 'copy';
        step({ kind: 'dim', pile: p.id, on, at: 0, ms: 2 * F.fade });
        step({ kind: 'flash', pile: p.id, on, at: 0, ms: F.flash.ms, stay: look(p) });
    }
    sound('thunk', 0, 0.6);
    sound('tick', 30);
    sound('boing', 0);
}

function joinWrong(prev, now, step, sound, reduced) {
    const w = wrongPiles(prev, now, now.last.from, now.last.to);
    if (!w) return;
    if (reduced) bounceFaded(step, sound, w);
    else bounce(step, sound, w);
}

// The reveal: the wrong join's bounce (main.js keeps its places in
// `last.wrong`), then the revealed card (in `from`) lifts by itself, glows
// amber and flies onto its partner pile (in `to`), joining it as a right
// join, its lamp amber.
function joinReveal(prev, now, step, sound, reduced) {
    const { from, to } = now.last;
    const wrong = now.last.wrong || null;
    const mover = pileOf(prev, from);
    const target = pileOf(prev, to);
    const joined = pileOf(now, to);
    if (!mover || !target || !joined) return;
    const w = wrong ? wrongPiles(prev, now, wrong.from, wrong.to) : null;
    const dragged = !!w && w.dragged.id === mover.id;
    if (reduced) {
        // (the revealed card's pile is gone: its copy stands at its place,
        // dimmed with the wrong join (bounceFaded's dim on the copy), then
        // glowing, then fading out as the joined pile fades in)
        if (w) bounceFaded(step, sound, w);
        const glow = w ? 2 * F.fade : 0;
        sound('whirr', glow, (2 * F.fade) / 1000);
        const t = glow + 2 * F.fade;
        step({ kind: 'copy', pile: mover.id, at: 0, ms: t, lifted: false, glow,
            beats: [{ at: 0, point: 'home' }, { at: glow + F.fade, point: 'home' }, { at: t, point: 'home', opacity: 0 }] });
        landFaded(step, sound, target, joined, glow + F.fade, 'amber');
        return;
    }
    let t = 0;
    let beats = [{ at: 0, point: 'home' }];
    if (w) {
        const b = bounce(step, sound, w, { open: dragged ? mover.id : null });
        t = b.back;
        beats = dragged ? b.beats : [{ at: 0, point: 'home' }, { at: t, point: 'home' }];
    }
    const glow = t;
    beats.push({ at: t + F.lift.ms, point: 'lift', ease: 'out' });
    sound('whirr', t, (F.lift.ms + F.reveal.ms) / 1000);
    t += F.lift.ms + F.reveal.ms;
    const shape = shapeOf(mover, target);
    beats.push({ at: t, point: ARRIVE[shape], place: to, ease: 'inOut', arc: F.reveal.arc });
    step({ kind: 'copy', pile: mover.id, at: 0, ms: t, lifted: true, glow, beats });
    land(step, sound, { mover, target, joined, shape, at: t, tone: 'amber' });
}

// A copy's look (pure): the look its pile had before the join (mergeview.js
// pileLook of the board before: its cards, its hint, its lamp), less a red
// the join ended. A pile stays red only while it is one of the last wrong
// join's, so when the pile of the same id after the join is not red (the
// next join came, or the pile is gone into another), its copy drops the red
// border and the red lamp at once, keeping the lamp its pile has under the
// red (a full bin's teal, else dark): no stale red rides the motion (the
// reveal's partner, red from an earlier wrong join, while the card flies
// onto it). A red the join keeps (a wrong join's own piles) stays, and the
// flash adds it where it is new.
export function copyLook(prev, now, pile) {
    const look = pileLook(prev && prev.board, pile);
    if (!look.wrong) return look;
    const after = now && Array.isArray(now.piles) ? now.piles.find((p) => p.id === pile.id) : null;
    if (after && pileLook(now.board, after).wrong) return look;
    const lamp = look.lamp === 'is-wrong' ? (pile.full ? 'is-right' : '') : look.lamp;
    return { ...look, wrong: false, lamp };
}

// The CSS eases a track's segment can have; 'back' (GSAP's back.out) is
// baked (the floor's browsers have no linear() easing).
const CSS_EASE = { linear: 'linear', out: 'ease-out', in: 'ease-in', inOut: 'ease-in-out' };
const REST = { x: 0, y: 0, sx: 1, sy: 1, o: 1, r: 0 };

// One element's keyframes over `total` ms (pure): from pose `from` ({ x,
// y (translate, px), sx, sy (scale), o (opacity), r (rotate, degrees) },
// any of them; the rest at rest), through `segs` ([{ at, ms, to, ease,
// back }] in order: at `at` it moves to pose `to` over `ms` with `ease`
// (CSS_EASE's, set on the keyframe that starts it; 'back' baked every
// MERGEFX.frame ms with back.out(`back`)); between them it holds). Only
// the properties a pose names are written: `translate`, `scale`, `opacity`
// and `rotate`, each with its `offset`.
export function trackFrames(from, segs, total) {
    const T = Math.max(1, total);
    const used = new Set(Object.keys(from || {}));
    (segs || []).forEach((s) => Object.keys(s.to || {}).forEach((k) => used.add(k)));
    const key = (t, p, easing) => {
        const f = { offset: Math.min(1, Math.max(0, Math.round((t / T) * 10000) / 10000)) };
        if (used.has('x') || used.has('y')) f.translate = `${round1(p.x)}px ${round1(p.y)}px`;
        if (used.has('sx') || used.has('sy')) f.scale = `${round3(p.sx)} ${round3(p.sy)}`;
        if (used.has('o')) f.opacity = round3(p.o);
        if (used.has('r')) f.rotate = `${round1(p.r)}deg`;
        if (easing) f.easing = easing;
        return f;
    };
    let pose = { ...REST, ...from };
    let t = 0;
    const out = [key(0, pose)];
    for (const s of segs || []) {
        const at = Math.max(t, s.at);
        if (at > t) out.push(key(at, pose));
        const to = { ...pose, ...s.to };
        if (s.ease === 'back') {
            const n = Math.max(1, Math.ceil(s.ms / F.frame));
            for (let j = 1; j <= n; j++) {
                const e = EASES.back(j / n, s.back || F.rise.back);
                const p = {};
                for (const k of Object.keys(REST)) p[k] = pose[k] + (to[k] - pose[k]) * e;
                out.push(key(at + (s.ms * j) / n, p));
            }
        } else {
            out[out.length - 1].easing = CSS_EASE[s.ease] || 'linear';
            out.push(key(at + s.ms, to));
        }
        pose = to;
        t = at + s.ms;
    }
    if (t < T) out.push(key(T, pose));
    return out;
}

// A card's pose (pure) showing card `spec` (pileBox's, as laid out) at
// `pose` ({ bottom, w }: where the bottom of a card standing there is,
// over the pile's bottom line, and its width), scaled about its middle
// (so its middle is a loose card's there, as the copies fly it): { x, y,
// sx, sy }.
export function cardPose(spec, pose) {
    const k = spec.width > 0 ? pose.w / spec.width : 1;
    return { x: 0, y: round1(spec.bottom - pose.bottom), sx: round3(k), sy: round3(k) };
}

// A packed card's word (pure) shown as a loose card's (centred in it, at
// font `loose`), in a card shown at scale `k`: { y, sx, sy }. A packed
// word's glyphs sit at the card's top (game.css .is-packed: its border,
// then -0.2em), a loose one's in its middle.
export function wordPose(spec, loose, k = 1) {
    const h = MERGEVIEW.card;
    const fp = spec.font;
    const s = fp > 0 ? loose / (fp * (k || 1)) : 1;
    return { y: round1(h / 2 - (2 + 0.3 * fp)), sx: round3(s), sy: round3(s) };
}

const round1 = (v) => Math.round(v * 10) / 10;
const round3 = (v) => Math.round(v * 1000) / 1000;

// --- Playing it ---

// Render cache: the view (fxView) the last render showed, so a transition
// can be told from a re-render.
let last = null;
// DOM cache: the board's pile elements as the last render left them (id ->
// element; a joined pile's dragged element, gone from the board now, still
// tells where it was let go), and the board a press on settles the motion
// (listened to once). Never read to decide game logic.
let els = null;
let armed = null;

function reducedMotion() {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

const $ = (id) => document.getElementById(id);
const gone = (el) => () => el.remove();
const make = (tag, className) => {
    const el = document.createElement(tag);
    el.className = className;
    return el;
};

// The motion of kind `prefix` on `el` stops.
function cancel(el, prefix) {
    if (!el || !el.getAnimations) return;
    for (const a of el.getAnimations()) if (typeof a.id === 'string' && a.id.startsWith(prefix)) a.cancel();
}

// What a motion still holds goes: its copies, dust and sparks, the lamps'
// lights and every hold and move on the board's piles (a new join, a new
// round, the round left, a press on the board).
function settle(host) {
    if (!host || !host.querySelectorAll) return;
    host.querySelectorAll('.merge-temp, .merge-glint').forEach((el) => el.remove());
    host.querySelectorAll('*').forEach((el) => cancel(el, 'merge-'));
}

function arm(host) {
    if (!host || armed === host) return;
    armed = host;
    host.addEventListener('pointerdown', () => settle(host), true);
}

// The board's pile elements now (mergeview.js's; never its copies).
function pilesIn(host) {
    const map = new Map();
    if (!host || !host.querySelectorAll) return map;
    for (const el of host.querySelectorAll('.merge-pile')) {
        if (el.classList.contains('merge-copy') || !el.dataset || !el.dataset.pile) continue;
        map.set(el.dataset.pile, el);
    }
    return map;
}

export function renderMergeFx(state) {
    const host = $('merge-board');
    const now = fxView(state);
    const prev = last;
    last = now;
    if (!now) {
        if (prev) {
            settle(host);
            stopSortSound();
        }
        els = null;
        return;
    }
    if (!host) return;
    arm(host);
    const before = els;
    els = pilesIn(host);
    const fresh = !prev || prev.round !== now.round;
    if (!fresh && prev.joins === now.joins) return;
    if (fresh) {
        settle(host);
        stopSortSound();
        // the hint glow's period (game.css merge-hint)
        if (host.style) host.style.setProperty('--merge-hint', `${F.hint.ms}ms`);
    }
    const reduced = reducedMotion();
    const plan = fxPlan(prev, now, { reduced });
    if (!plan.steps.length) return;
    if (!fresh) settle(host);
    play(plan, { host, prev, now, before: before || new Map(), images: imagesOf(state), reduced });
    sortSound(plan.sounds);
}

const imagesOf = (state) => Object.fromEntries((state.themes || []).map((t) => [t.name, t.image]));

function play(plan, ctx) {
    const r = ctx.host.getBoundingClientRect();
    ctx.layout = boardLayout(r.width, r.height);
    ctx.copies = new Map();
    const steps = plan.steps;
    steps.filter((s) => s.kind === 'copy').forEach((s) => makeCopy(s, ctx));
    // (the joined pile: the one whose lamp lights)
    const lit = steps.find((s) => s.kind === 'light');
    if (lit) playJoined(lit.pile, steps, ctx);
    steps.forEach((s) => {
        const el = s.on === 'copy' ? (ctx.copies.get(s.pile) || {}).el : realPile(ctx, s.pile);
        if (s.kind === 'deal') dealIn(s, realPile(ctx, s.pile));
        else if (s.kind === 'fadeIn') fade(realPile(ctx, s.pile), [{ opacity: 0 }, { opacity: 1 }], s);
        else if (s.kind === 'hold') hold(el, s);
        else if (s.kind === 'dim') fade(el, [{ opacity: 1 }, { opacity: F.dim }, { opacity: 1 }], s);
        else if (s.kind === 'flash') flash(el, s);
        else if (s.kind === 'rattle') animate(inner(el), rattleFrames(F.rattle), s, 'ease-in-out');
        else if (s.kind === 'squash') animate(inner(realPile(ctx, s.pile)), squashFrames(F.squash), s, 'ease-out');
        else if (s.kind === 'dust') dust(s, ctx);
        else if (s.kind === 'sparks') sparks(s, ctx);
    });
}

const realPile = (ctx, id) => (els ? els.get(id) : null) || null;
const inner = (el) => (el && el.querySelector ? el.querySelector('.mp-in') : null);

function animate(el, frames, s, easing, fill = 'none') {
    if (!el || !el.animate) return null;
    return el.animate(frames, { id: `merge-${s.kind}`, duration: Math.max(1, s.ms), delay: s.at, easing, fill });
}

// A track (trackFrames) on `el` from now, `total` ms.
function track(el, from, segs, total, id) {
    if (!el || !el.animate) return null;
    return el.animate(trackFrames(from, segs, total), { id, duration: Math.max(1, total) });
}

// --- Where things are on the board (its own px, as mergeview.js lays it out) ---

function boxOf(pile, ctx) {
    const box = pileBox(pile, ctx.layout);
    const place = ctx.layout.places[pile.place];
    const spot = place ? pileSpot(box, place) : { left: 0, top: 0 };
    return { box, place, spot };
}

const centreOf = (spot, box) => ({ x: spot.left + box.width / 2, y: spot.top + box.height / 2 });

// The translate and scale of an element's inline transform (GSAP's on a
// pile let go), or none.
function matrixOf(el) {
    const t = el && el.style ? el.style.transform : '';
    if (!t || t === 'none' || typeof DOMMatrix === 'undefined') return { x: 0, y: 0, k: 1 };
    try {
        const d = new DOMMatrix(t);
        return { x: d.e || 0, y: d.f || 0, k: Math.hypot(d.a, d.b) || 1 };
    } catch (e) {
        return { x: 0, y: 0, k: 1 };
    }
}

// Beat `beat` of pile `pile`'s copy, on the board: { x, y (its centre), k }.
function pointOf(beat, pile, ctx) {
    const own = boxOf(pile, ctx);
    const home = centreOf(own.spot, own.box);
    if (beat.point === 'start') {
        const m = matrixOf(ctx.before.get(pile.id));
        return { x: home.x + m.x, y: home.y + m.y, k: m.k };
    }
    if (beat.point === 'lift') return { x: home.x, y: home.y - F.lift.px, k: F.lift.scale };
    const at = ctx.layout.places[beat.place];
    if (beat.point === 'home' || !at) return { ...home, k: 1 };
    const bottom = at.top + at.height;
    const mid = at.left + at.width / 2;
    if (beat.point === 'over') {
        const t = pileOf(ctx.prev, beat.place);
        if (!t) return { ...home, k: 1 };
        const b = boxOf(t, ctx);
        return { ...centreOf(b.spot, b.box), k: 1 };
    }
    if (beat.point === 'onto') return { x: mid, y: bottom - MERGEVIEW.card / 2, k: 1 };
    if (beat.point === 'mouth') {
        const joined = pileOf(ctx.now, beat.place);
        const box = joined ? pileBox(joined, ctx.layout) : null;
        const front = box && box.cards.length ? box.cards[box.cards.length - 1].bottom : MERGEVIEW.floor;
        return { x: mid, y: bottom - front - MERGEVIEW.card / 2 - F.drop.fall, k: 1 };
    }
    // 'nspot': its box on the place's bottom line
    return { x: mid, y: bottom - own.box.height / 2, k: 1 };
}

// A copy of pile `s.pile` as it was (the look `prev`'s board gave it),
// over the board, no taps, along its beats; it goes when they end.
function makeCopy(s, ctx) {
    const pile = ctx.prev.piles.find((p) => p.id === s.pile);
    if (!pile || !ctx.host) return;
    const { box } = boxOf(pile, ctx);
    const look = copyLook(ctx.prev, ctx.now, pile);
    const el = make('div', 'merge-pile merge-temp merge-copy');
    el.setAttribute('aria-hidden', 'true');
    el.classList.toggle('is-lifted', !!s.lifted);
    el.classList.toggle('is-crate', box.kind !== 'card');
    el.classList.toggle('is-full', box.kind === 'bin');
    el.classList.toggle('is-hint', look.hint);
    el.classList.toggle('is-wrong', look.wrong);
    const inn = make('span', 'mp-in');
    if (look.lamp) inn.classList.add(`lamp-${look.lamp.slice(3)}`);
    el.appendChild(inn);
    drawPile(inn, box, ctx.images[pile.theme]);
    const beats = s.beats.map((b) => ({ at: b.at, ...pointOf(b, pile, ctx), ease: b.ease, arc: b.arc || 0, lip: null, opacity: b.opacity }));
    const first = beats[0];
    el.style.left = `${round1(first.x - box.width / 2)}px`;
    el.style.top = `${round1(first.y - box.height / 2)}px`;
    el.style.width = `${round1(box.width)}px`;
    el.style.height = `${round1(box.height)}px`;
    ctx.host.appendChild(el);
    ctx.copies.set(s.pile, { el, box });
    if (Number.isFinite(s.glow)) {
        const halo = make('span', 'merge-halo');
        inn.appendChild(halo);
        halo.animate([{ opacity: 0 }, { opacity: 1 }], { id: 'merge-glow', duration: Math.max(1, Math.min(F.lift.ms, s.ms - s.glow)), delay: s.glow, fill: 'forwards' });
    }
    el.animate(pathFrames(beats, box.height), { id: 'merge-copy', duration: Math.max(1, s.ms), fill: 'forwards' }).finished.then(gone(el), () => {});
}

// The real pile hidden for `ms`, then (`fade` ms) fading back in.
function hold(el, s) {
    if (!el || !el.animate || !(s.ms > 0)) return;
    const total = s.ms + (s.fade || 0);
    const frames = s.fade ? [{ opacity: 0 }, { opacity: 0, offset: round3(s.ms / total) }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 0 }];
    el.animate(frames, { id: 'merge-hold', duration: Math.max(1, total) });
}

function fade(el, frames, s) {
    if (!el || !el.animate) return;
    el.animate(frames, { id: `merge-${s.kind}`, duration: Math.max(1, s.ms), delay: s.at });
}

// The deal: the pile hidden until its turn, then its inner layer drops
// from over its place, past it and back, as it fades in.
function dealIn(s, el) {
    const d = F.deal;
    const total = s.at + s.ms;
    if (!el || !el.animate) return;
    el.animate([{ opacity: 0 }, { opacity: 0, offset: round3(s.at / total), easing: 'ease-out' }, { opacity: 1, offset: round3((s.at + d.fade) / total) }, { opacity: 1 }],
        { id: 'merge-deal', duration: Math.max(1, total) });
    track(inner(el), { y: -d.from }, [{ at: s.at, ms: d.ms, to: { y: d.bump }, ease: 'out' }, { at: s.at + d.ms, ms: d.settle, to: { y: 0 }, ease: 'inOut' }], total, 'merge-deal');
}

// A lamp held dark (its lit look's colour drained) until its card comes.
const DARK = 'saturate(0) brightness(0.4)';

// A light (or a red flash) over a pile's lamp, or round a loose card's
// edge, in its inner layer: hidden until it plays (game.css).
function glint(el, tone, edge) {
    const inn = inner(el);
    if (!inn) return null;
    const g = make('span', `merge-glint is-${tone}${edge ? ' is-edge' : ''}`);
    g.setAttribute('aria-hidden', 'true');
    if (!edge) {
        const lamp = inn.querySelector('.mp-lamp');
        if (!lamp) return null;
        for (const k of ['left', 'bottom', 'width', 'height']) g.style[k] = lamp.style[k];
    }
    inn.appendChild(g);
    return g;
}

// A pile flashes red: a crate's lamp (held dark meanwhile), a loose card's
// border (its own held calm meanwhile); a light, so also under reduced
// motion.
function flash(el, s) {
    const inn = inner(el);
    if (!inn) return;
    const lamp = inn.querySelector('.mp-lamp');
    const end = s.at + s.ms;
    if (lamp) {
        if (lamp.animate) lamp.animate([{ filter: DARK }, { filter: DARK }], { id: 'merge-lampHold', duration: Math.max(1, end) });
    } else {
        const card = inn.querySelector('.merge-card');
        const calm = calmCard();
        if (card && card.animate && calm) card.animate([calm, calm], { id: 'merge-calm', duration: Math.max(1, end) });
    }
    const g = glint(el, 'red', !lamp);
    if (g) g.animate(flashFrames(F.flash.times, s.stay), { id: 'merge-flash', duration: s.ms, delay: s.at, fill: 'forwards' }).finished.then(gone(g), () => {});
}

// A card's border and shadow as it is at rest (game.css .sort-sign), the
// palette's values read from the page.
function calmCard() {
    try {
        const root = getComputedStyle(document.documentElement);
        const v = (n) => root.getPropertyValue(n).trim();
        if (!v('--brass')) return null;
        return { borderColor: v('--brass'), boxShadow: `inset -1px -2px 0 ${v('--cream-lo')}, inset 1px 1px 0 ${v('--cream-hi')}, 0 0 0 1px ${v('--brass-dark')}` };
    } catch (e) {
        return null;
    }
}

// The joined pile's own motion, on the board's element (shown once its
// hold ends): its cards settling into their spots (a full bin's are its
// own from the start: the crate's front, growing into the bin's, covers
// more of them), its crate rising and (a full bin) growing into the bin's,
// its lamp held dark and lighting, its label flipping down, its swell.
function playJoined(id, steps, ctx) {
    const el = realPile(ctx, id);
    const inn = inner(el);
    const pile = ctx.now.piles.find((p) => p.id === id);
    if (!el || !inn || !pile) return;
    const mine = steps.filter((s) => s.pile === id);
    const of = (kind) => mine.find((s) => s.kind === kind) || null;
    const total = mine.reduce((m, s) => Math.max(m, s.at + s.ms + (s.fade || 0)), 0);
    const layout = ctx.layout;
    const laid = pileBox(pile, layout);
    const full = of('full');
    const label = of('label');
    const rise = of('rise');
    const target = ctx.prev.piles.find((p) => p.place === pile.place) || null;
    const was = target ? pileBox(target, layout) : null;
    // the crate's look until the full bin's morph (its own when not full)
    const binned = laid.kind === 'bin';
    const frontK = binned && full ? MERGEVIEW.front / laid.front : 1;
    const backK = binned && full ? (MERGEVIEW.back + MERGEVIEW.front) / laid.crate : 1;
    const lampY = binned && full ? laid.front - MERGEVIEW.front : 0;
    const morph = full ? [{ at: full.at, ms: F.full.morph, ease: 'out' }] : [];
    const parts = [['.mp-front', { sy: frontK }, { sy: 0 }], ['.mp-back', { sy: backK }, { sy: 0 }],
        ['.mp-lamp', { y: lampY }, { y: laid.front - 7 }]];
    const lampSegs = [];
    for (const [sel, pose, down] of parts) {
        const part = inn.querySelector(sel);
        if (!part) continue;
        const from = rise ? down : pose;
        const segs = [];
        if (rise) segs.push({ at: rise.at, ms: rise.ms, to: pose, ease: 'back', back: F.rise.back });
        morph.forEach((m) => segs.push({ ...m, to: sel === '.mp-lamp' ? { y: 0 } : { sy: 1 } }));
        if (!segs.length && (pose.sy === undefined || pose.sy === 1) && !pose.y) continue;
        if (sel === '.mp-lamp') lampSegs.push(from, segs);
        track(part, from, segs, total, 'merge-part');
    }
    // the cards (only those that came in move)
    const cardEls = [...inn.querySelectorAll('.merge-card')];
    pile.cards.forEach((word, i) => {
        const card = cardEls[i];
        const spec = laid.cards[i];
        const enter = mine.find((s) => s.kind === 'enter' && s.word === word) || null;
        if (!card || !spec || !enter) return;
        const old = was ? was.cards.find((c) => c.word === word) : null;
        const w = layout.card;
        let from = cardPose(spec, { bottom: 0, w });
        let loose = true;
        if (enter.from === 'old' && old) {
            from = cardPose(spec, { bottom: old.bottom, w: old.width });
            loose = !old.packed;
        } else if (enter.from === 'mouth') {
            from = cardPose(spec, { bottom: spec.bottom + F.drop.fall, w });
        }
        track(card, from, [{ at: enter.at, ms: enter.ms, to: { x: 0, y: 0, sx: 1, sy: 1 }, ease: enter.ease }], total, 'merge-card');
        if (loose && spec.packed) {
            const word0 = card.querySelector('.mc-word');
            const solo = pileBox({ cards: [word] }, layout).cards[0];
            track(word0, wordPose(spec, solo.font, from.sx), [{ at: enter.at, ms: enter.ms, to: { y: 0, sx: 1, sy: 1 }, ease: enter.ease }], total, 'merge-word');
        }
    });
    // the label: hidden until it flips down (or, reduced, fades in)
    const plate = inn.querySelector('.mp-label');
    if (plate && plate.animate && (full || label)) {
        if (full) {
            const a = full.at + F.full.flip.at;
            const end = a + F.full.flip.ms;
            const p = F.full.flip.perspective;
            const up = `perspective(${p}px) rotateX(-90deg)`;
            plate.animate([{ opacity: 0, transform: up }, { opacity: 0, transform: up, offset: round3(a / end) },
                { opacity: 1, transform: up, offset: round3(a / end), easing: 'ease-out' }, { opacity: 1, transform: `perspective(${p}px) rotateX(0deg)` }],
            { id: 'merge-label', duration: Math.max(1, end) });
        } else {
            const end = label.at + label.ms;
            plate.animate([{ opacity: 0 }, { opacity: 0, offset: round3(label.at / end) }, { opacity: 1 }], { id: 'merge-label', duration: Math.max(1, end) });
        }
    }
    // the swell
    if (full) {
        const s = F.full.swell;
        inn.animate([{ scale: '1 1' }, { scale: `${s.to} ${s.to}`, offset: 0.4 }, { scale: '1 1' }],
            { id: 'merge-swell', duration: s.ms, delay: full.at, easing: 'ease-out' });
    }
    // the lamp: dark until its card lands, then its light, moving with it
    const lamp = inn.querySelector('.mp-lamp');
    const hold0 = of('lampHold');
    if (lamp && lamp.animate && hold0) lamp.animate([{ filter: DARK }, { filter: DARK }], { id: 'merge-lampHold', duration: Math.max(1, hold0.at + hold0.ms) });
    const lit = of('light');
    if (lit && lamp) {
        const g = glint(el, lit.tone, false);
        if (g) {
            if (lampSegs.length) track(g, lampSegs[0], lampSegs[1], total, 'merge-part');
            g.animate([{ opacity: 0, scale: 1 }, { opacity: 1, scale: lit.grow, offset: 0.2 }, { opacity: 0, scale: 1 }],
                { id: 'merge-light', duration: lit.ms, delay: lit.at, easing: 'ease-out', fill: 'forwards' }).finished.then(gone(g), () => {});
        }
    }
}

// Cream specks of dust puff from the joined crate's lip as its card lands,
// out to the sides and up, fading (over the board: `merge-temp`).
function dust(s, ctx) {
    const pile = ctx.now.piles.find((p) => p.id === s.pile);
    if (!pile || !ctx.host) return;
    const { place, box } = boxOf(pile, ctx);
    if (!place) return;
    const host = make('span', 'merge-temp merge-dust');
    host.setAttribute('aria-hidden', 'true');
    host.style.left = `${round1(place.left + place.width / 2)}px`;
    host.style.top = `${round1(place.top + place.height - MERGEVIEW.front)}px`;
    ctx.host.appendChild(host);
    const runs = dustSpecs(box.width, F.dust.count, F.dust).map((d) => {
        const speck = make('span', 'merge-speck');
        speck.style.left = `${d.x}px`;
        speck.style.width = `${d.size}px`;
        speck.style.height = `${d.size}px`;
        host.appendChild(speck);
        return speck.animate([
            { translate: '0px 0px', scale: 1, opacity: 0 },
            { opacity: 0.9, offset: 0.15 },
            { translate: `${d.dx}px ${d.dy}px`, scale: 0.4, opacity: 0 },
        ], { id: 'merge-dust', duration: s.ms, delay: s.at, easing: 'ease-out', fill: 'forwards' }).finished;
    });
    Promise.all(runs).then(gone(host), () => {});
}

// The full bin's ring of sparks, round its label plate: cream and the
// tone's colour in turn, out fast and bright, then slowing, shrinking and
// fading (over the board: `merge-temp`). Hidden until they burst.
function sparks(s, ctx) {
    const pile = ctx.now.piles.find((p) => p.id === s.pile);
    if (!pile || !ctx.host) return;
    const { place, box } = boxOf(pile, ctx);
    if (!place) return;
    const burst = make('span', 'merge-temp merge-burst');
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${round1(place.left + place.width / 2)}px`;
    burst.style.top = `${round1(place.top + place.height - box.front / 2)}px`;
    ctx.host.appendChild(burst);
    const rx = box.width / 2;
    const ry = box.height / 2;
    const { count, from, to } = F.sparks;
    const runs = [];
    for (let i = 0; i < count; i++) {
        const spark = make('span', `merge-spark ${i % 2 ? 'is-cream' : `is-${s.tone}`}`);
        burst.appendChild(spark);
        const a = (i / count) * 2 * Math.PI - Math.PI / 2;
        const at = (k) => `${round1(Math.cos(a) * rx * k)}px ${round1(Math.sin(a) * ry * k)}px`;
        runs.push(spark.animate([
            { translate: at(from), scale: 1, opacity: 1, easing: 'ease-out' },
            { translate: at(from + (to - from) * 0.75), scale: 0.85, opacity: 1, offset: 0.45, easing: 'ease-in' },
            { translate: at(to), scale: 0.4, opacity: 0 },
        ], { id: 'merge-sparks', duration: s.ms, delay: s.at, fill: 'forwards' }).finished);
    }
    Promise.all(runs).then(gone(burst), () => {});
}
