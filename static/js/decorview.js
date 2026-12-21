// decorview.js — the lab's decorations in their spots (BACKLOG B-252;
// ROADMAP M11 "Lab decorations bought with gears"): the decorations a
// player shows (lab.js `placed`) stand around the TV on the play screen, in
// every game, drawn by decor.js, each in its spot's box (lab.js SPOTS).
//
// renderDecor(host, record) draws them inside a host: one box per spot
// lab.js shown(record) lists (none for an empty spot), placed as the TV is
// (DESIGN "Layout"): across in % of the scene's width, down from the
// background's height (--bg-h) and sized in --u, so the boxes scale with
// the scene and need no script on resize; the drawing stands on its box's
// bottom, centred (decorSvg's `xMidYMax meet`). renderPlayDecor is the
// subscriber that renders #play-decor from state.lab (main.js keeps lab.js
// load() there). game.css lays #play-decor over the lab picture and under
// everything else on the play screen, click-through, and hides it on the
// boss screen. The lab screen (BACKLOG B-253) draws its own host,
// #lab-decor, with renderDecor (labview.js).
//
// It never mutates state and plays nothing: the decorations' cheer on a
// correct word runs in celebrate.js, which reads cheerOf (its tracks) here.
// Its only cache is a DOM cache (`built`): per host, the key of the
// decorations it drew, so it rebuilds only when `placed` changes.
//
// The pure part: BG_RATIO, spotBox (a spot's box in px, for the tests that
// keep the spots out of the way), spotStyle (the same box as the CSS that
// places it), decorKey and cheerOf. A Django test runs them, and the
// subscriber with a stand-in DOM, through node.

import { SPOTS, shown, decorOf } from './lab.js';
import { decorSvg, REACT } from './decor.js';

// bg-lab.webp's height over its width (game.css --bg-h: the background is
// the scene's width, anchored top).
export const BG_RATIO = 2739 / 1264;

const isSpot = (spot) => typeof spot === 'string' && Object.prototype.hasOwnProperty.call(SPOTS, spot);
const r4 = (n) => Math.round(n * 10000) / 10000;

// The box of `spot` in px on a scene `sceneWidth` wide (pure): `left` and
// `right` in % of the width, its bottom on `base` % of the background's
// height (sceneWidth x BG_RATIO), its height `height` px at 360 wide,
// scaled with the scene (--u). `{ left, top, width, height, right,
// bottom }`, or null for an unknown spot or a width that is not one.
export function spotBox(spot, sceneWidth) {
    if (!isSpot(spot) || !(Number.isFinite(sceneWidth) && sceneWidth > 0)) return null;
    const s = SPOTS[spot];
    const left = (s.left / 100) * sceneWidth;
    const right = (s.right / 100) * sceneWidth;
    const bottom = (s.base / 100) * sceneWidth * BG_RATIO;
    const height = s.height * (sceneWidth / 360);
    return { left, top: bottom - height, width: right - left, height, right, bottom };
}

// The inline style that places `spot`'s box (pure): spotBox written as the
// CSS that places the TV's picture (game.css #screen-play .card), so it
// follows the scene's width without a script.
export function spotStyle(spot) {
    if (!isSpot(spot)) return null;
    const s = SPOTS[spot];
    return {
        left: `${r4(s.left)}%`,
        width: `${r4(s.right - s.left)}%`,
        top: `calc(var(--bg-h) * ${r4(s.base / 100)} - ${r4(s.height)} * var(--u))`,
        height: `calc(${r4(s.height)} * var(--u))`,
    };
}

// What a host shows for `record` (pure): its spots and decorations, left
// to right ('benchL:books tvR:snowglobe'; '' for none).
export function decorKey(record) {
    return shown(record).map(({ spot, id }) => `${spot}:${id}`).join(' ');
}

// The decorations' cheer (pure; celebrate.js plays it): per decoration
// shown, left to right, `{ spot, id, tracks }`, each track its decor.js
// REACT track as Web Animations arguments: `part` (the class `dc-<part>` of
// the element it moves), `frames`, and `timing` (its duration, its delay
// `at` ms later, its easing, fill 'forwards': a part that shows only while
// it plays starts hidden in CSS and ends hidden).
export function cheerOf(record, at = 0) {
    const wait = Number.isFinite(at) && at > 0 ? at : 0;
    return shown(record).map(({ spot, id }) => ({
        spot,
        id,
        tracks: (REACT[decorOf(id).react] || []).map((t) => ({
            part: t.part,
            frames: t.frames,
            timing: { duration: t.ms, delay: wait + t.delay, easing: t.easing, fill: 'forwards' },
        })),
    }));
}

// DOM cache: per host, the key (decorKey) of the decorations it last drew.
const built = new WeakMap();

// Draw the decorations `record` shows in `host`: one `.decor-spot` box per
// spot shown (`data-spot`, placed by spotStyle) holding its drawing. A
// record that shows what the host already shows changes nothing.
export function renderDecor(host, record) {
    if (!host) return;
    const key = decorKey(record);
    if (built.get(host) === key) return;
    built.set(host, key);
    const boxes = shown(record).map(({ spot, id }) => {
        const box = document.createElement('div');
        box.className = 'decor-spot';
        box.setAttribute('data-spot', spot);
        Object.assign(box.style, spotStyle(spot));
        box.innerHTML = decorSvg(id);
        return box;
    });
    host.replaceChildren(...boxes);
}

// The subscriber: the play screen's decorations (#play-decor) from
// state.lab.
export function renderPlayDecor(state) {
    renderDecor(document.querySelector('#play-decor'), state.lab);
}
