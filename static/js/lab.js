// lab.js — the lab's decorations: the catalogue, the rules and the store
// (BACKLOG B-251; ROADMAP M11 "Lab decorations bought with gears"). Gears
// have a second job besides boosts: the kid buys decorations for the lab
// on the play screen, four spots around the TV, three decorations for
// each (decor.js draws them). main.js keeps load() in state.lab and
// decorview.js shows them round the TV on the play screen (B-252); the lab
// screen sells them (B-253, labview.js: its bench is the shop), the day's
// box can give one (B-254).
//
// SPOTS: where each spot stands, placed as the TV's coordinates are, in %
// of bg-lab.webp (DESIGN.md "Layout"): `left`/`right` across the image's
// width, `base` the line it stands on down the image's height, `height` its
// height in px at 360 wide (it scales with the scene, --u). Measured on the
// play screen at 360x740 (starting values, DECISIONS 2026-12-21): benchL on
// the bench left of the TV's base, under the desk lamp; tvL and tvR on the
// TV cabinet's top either side of the antenna; benchR on the bench right of
// the TV's base. In this order, left to right.
//
// DECOR: the twelve, `{ id, spot, price, react }`, three per spot at 12, 20
// or 30 gears (starting values), in SPOTS order, the cheapest first;
// `react` names its reaction to a correct word (decor.js REACT).
//
// Persisted in localStorage `flip.lab.v1`, kept per player (players.js
// keyOf: `flip.lab.v1@p1`), read and written only here, every read and
// write in try/catch. The record is { owned: [id], placed: { <spot>: id } }:
// the decorations the player owns, in the order they got them, and the one
// shown in each spot (a spot with none has no key). The first time (BACKLOG
// B-255) adds three, each with no key until it is set: `seenGears`, the
// gears the player had as the lab screen last showed (afterSeen; newToBuy
// reads it for the lab button's glow), `nudged: true`, the robot has
// pointed at the glowing lab button (afterNudge), and `coached: true`, the
// kid has tapped a decoration while the bench's ghost mitten showed
// (afterCoach); every change of the decorations keeps them. Anything broken
// reads as the empty record (clean). lab.js never takes gears: the screen that
// buys spends them through gears.js spend (B-253); canBuy says whether the
// kid can. No DOM and no module state: every call reads the store, so a
// Django test runs this through node with a fake `globalThis.localStorage`.

import { keyOf } from './players.js';

// Kept per player (players.js keyOf).
export const KEY = 'flip.lab.v1';

// The four spots, left to right (starting values).
export const SPOTS = {
    benchL: { left: 5, right: 19, base: 41.5, height: 52 },
    tvL: { left: 30.5, right: 41.5, base: 15, height: 40 },
    tvR: { left: 57, right: 68, base: 15, height: 40 },
    benchR: { left: 82, right: 95, base: 41.5, height: 52 },
};

// The catalogue (prices are starting values).
export const DECOR = [
    { id: 'books', spot: 'benchL', price: 12, react: 'flipUp' },
    { id: 'fern', spot: 'benchL', price: 20, react: 'sway' },
    { id: 'rocket', spot: 'benchL', price: 30, react: 'launch' },
    { id: 'duck', spot: 'tvL', price: 12, react: 'hop' },
    { id: 'cactus', spot: 'tvL', price: 20, react: 'sway' },
    { id: 'bobble', spot: 'tvL', price: 30, react: 'wobble' },
    { id: 'goldfish', spot: 'tvR', price: 12, react: 'fishFlip' },
    { id: 'snowglobe', spot: 'tvR', price: 20, react: 'swirl' },
    { id: 'lavalamp', spot: 'tvR', price: 30, react: 'bubble' },
    { id: 'gumball', spot: 'benchR', price: 12, react: 'shake' },
    { id: 'radio', spot: 'benchR', price: 20, react: 'pulse' },
    { id: 'trophy', spot: 'benchR', price: 30, react: 'shine' },
];

// --- The pure part ---

// The catalogue entry of `id`, or null.
export function decorOf(id) {
    return DECOR.find((d) => d.id === id) || null;
}

const isSpot = (spot) => typeof spot === 'string' && Object.prototype.hasOwnProperty.call(SPOTS, spot);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;

// A stored value, sanitised: a new { owned, placed }. `owned` keeps the
// catalogue's ids, each once, in the order given; `placed` keeps, per spot
// of SPOTS, an owned id of that spot. The first time's (B-255): `seenGears`
// only when it is a whole number, 0 or more; `nudged` and `coached` only
// when they are true. Anything else is dropped.
export function clean(parsed) {
    const rec = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    const owned = Array.isArray(rec.owned) ? [...new Set(rec.owned.filter((id) => decorOf(id) !== null))] : [];
    const placed = {};
    const given = rec.placed && typeof rec.placed === 'object' && !Array.isArray(rec.placed) ? rec.placed : {};
    for (const spot of Object.keys(SPOTS)) {
        const id = given[spot];
        const d = decorOf(id);
        if (d && d.spot === spot && owned.includes(id)) placed[spot] = id;
    }
    const out = { owned, placed };
    if (isCount(rec.seenGears)) out.seenGears = rec.seenGears;
    if (rec.nudged === true) out.nudged = true;
    if (rec.coached === true) out.coached = true;
    return out;
}

// Whether the player with `gears` can buy `id`: a decoration of the
// catalogue they don't own, its price at most `gears`.
export function canBuy(record, id, gears) {
    const d = decorOf(id);
    if (!d || clean(record).owned.includes(id)) return false;
    return Number.isFinite(gears) && d.price <= gears;
}

// The record after buying `id`: owned, and shown in its spot; the one
// there before stays owned. One already owned, or not in the catalogue,
// changes nothing. (Whether the kid can afford it is canBuy's.)
export function afterBuy(record, id) {
    const r = clean(record);
    const d = decorOf(id);
    if (!d || r.owned.includes(id)) return r;
    return { ...r, owned: [...r.owned, id], placed: { ...r.placed, [d.spot]: id } };
}

// The record after putting up `id`, an owned one, in its spot (the one
// there before comes down, still owned). One not owned changes nothing.
export function afterPlace(record, id) {
    const r = clean(record);
    const d = decorOf(id);
    if (!d || !r.owned.includes(id)) return r;
    return { ...r, placed: { ...r.placed, [d.spot]: id } };
}

// The record after taking down what `spot` shows: the spot left empty,
// the decoration still owned.
export function afterTakeDown(record, spot) {
    const r = clean(record);
    if (!isSpot(spot) || !(spot in r.placed)) return r;
    const placed = { ...r.placed };
    delete placed[spot];
    return { ...r, placed };
}

// The record after the day's box gives `id` (B-254): owned for free, and
// shown only when its spot is empty. One already owned, or not in the
// catalogue, changes nothing.
export function afterGive(record, id) {
    const r = clean(record);
    const d = decorOf(id);
    if (!d || r.owned.includes(id)) return r;
    const placed = d.spot in r.placed ? r.placed : { ...r.placed, [d.spot]: id };
    return { ...r, owned: [...r.owned, id], placed };
}

// The decorations the player doesn't own, `[{ id, price }]` in the
// catalogue's order (daily.js giftFor's `notOwned`).
export function notOwned(record) {
    const r = clean(record);
    return DECOR.filter((d) => !r.owned.includes(d.id)).map((d) => ({ id: d.id, price: d.price }));
}

// The decorations shown, `[{ spot, id }]`, in SPOTS order (left to right).
export function shown(record) {
    const r = clean(record);
    return Object.keys(SPOTS).filter((spot) => spot in r.placed).map((spot) => ({ spot, id: r.placed[spot] }));
}

// --- The first time (BACKLOG B-255) ---

// Whether there is something new to buy (the lab button glows): a
// decoration the player doesn't own costs no more than `gears` and more
// than the gears they had as the lab screen last showed (`seenGears`, 0
// before their first visit). So the glow means "something new", not
// "always": a visit puts it out until the gears reach a dearer one.
export function newToBuy(record, gears) {
    const r = clean(record);
    if (!Number.isFinite(gears)) return false;
    const seen = isCount(r.seenGears) ? r.seenGears : 0;
    return DECOR.some((d) => !r.owned.includes(d.id) && d.price <= gears && d.price > seen);
}

// The cheapest decoration the player can buy with `gears` (canBuy), the
// first in DECOR's order of that price, or null (the bench's ghost mitten
// taps it, coach.js labCoach).
export function firstToBuy(record, gears) {
    const r = clean(record);
    let best = null;
    for (const d of DECOR) if (canBuy(r, d.id, gears) && (!best || d.price < best.price)) best = d;
    return best ? best.id : null;
}

// The record as the lab screen shows with `gears` (main.js onLab): they are
// seen. Anything that is not a count of gears changes nothing.
export function afterSeen(record, gears) {
    const r = clean(record);
    return isCount(gears) ? { ...r, seenGears: gears } : r;
}

// The record once the robot has pointed at the glowing lab button
// (character.js labNudge; main.js armLabNudge), once per player.
export function afterNudge(record) {
    return { ...clean(record), nudged: true };
}

// The record once the kid has tapped a decoration while the bench's ghost
// mitten showed (coach.js labCoach; main.js onLabTap), once per player.
export function afterCoach(record) {
    return { ...clean(record), coached: true };
}

// --- The store ---

// The store, or null. Reading `localStorage` itself can throw when the
// browser blocks storage.
function storage() {
    try {
        return globalThis.localStorage || null;
    } catch {
        return null;
    }
}

// The player's record, sanitised. Never throws; the empty record when
// there is no storage, no entry, or an entry that is not JSON.
export function load() {
    const store = storage();
    let raw = null;
    try {
        raw = store ? store.getItem(keyOf(KEY)) : null;
    } catch {
        return clean(null);
    }
    if (typeof raw !== 'string') return clean(null);
    try {
        return clean(JSON.parse(raw));
    } catch {
        return clean(null);
    }
}

// Write `record` (cleaned) as the player's; returns what was written (the
// cleaned record), also when the store cannot keep it.
export function save(record) {
    const r = clean(record);
    const store = storage();
    if (!store) return r;
    try {
        store.setItem(keyOf(KEY), JSON.stringify(r));
    } catch {
        // quota or private mode: the game still plays, nothing to do
    }
    return r;
}
