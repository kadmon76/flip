// daily.js — days played, the streak and the day's box (BACKLOG B-250,
// PROGRESSION.md "Coming back"; ROADMAP M11 "Coming back tomorrow"): the
// rules of what a day is, how many days in a row the player has played,
// when the day's box is ready and what it gives. Nothing draws it yet (the
// box on the theme screen is B-254); the streak starts counting now, so it
// holds real days when the box ships.
//
// A day is the device's local calendar day, 'YYYY-MM-DD' (no server, no
// login). A day counts as played when the player finishes a round (its
// round end, also a round its bulbs ended early) or a boss (won or lost):
// main.js calls played(dayOf(new Date())) in onNext's round-end branch and
// beside each recordBoss, so a round or a boss left with the back arrow
// records nothing. A missed day sets the streak back (the next day played
// makes it 1); nothing else is lost. A clock set back changes nothing.
//
// The day's box is ready after the day's first finished round (or boss),
// not on arrival: it waits, also past midnight, and there is at most one.
// Opening it (B-254) gives one gift (giftFor) and marks it opened (open).
//
// Persisted in localStorage `flip.daily.v1`, kept per player (players.js
// keyOf: `flip.daily.v1@p1`), read and written only here, every read and
// write in try/catch. The record is { played, streak, opened, openedOn,
// boxes } (clean); anything broken reads as the empty record's value. No
// DOM and no module state: every call reads the store, so a Django test
// runs this through node with a fake `globalThis.localStorage`.

import { keyOf } from './players.js';
import { SPARE_MAX } from './bulbs.js';

// Kept per player (players.js keyOf).
export const KEY = 'flip.daily.v1';

// The day's box, one table of starting values (BACKLOG B-250; the human
// tunes them after playtests): `gears` on the first day of a streak,
// `perDay` more each day in a row, up to `maxGears`; every `week`th day in
// a row a decoration of the dearest price left; otherwise a gift kind by
// `weights` (a kind left out gives its weight to gears).
export const BOX = {
    gears: 4,
    perDay: 1,
    maxGears: 8,
    week: 7,
    weights: { gears: 0.6, bulb: 0.2, decor: 0.2 },
};

// The gift kinds in the order the draw walks them.
const KINDS = ['gears', 'bulb', 'decor'];

// --- Days (pure) ---

const pad = (n, size) => String(n).padStart(size, '0');

// Whether `day` is a calendar day as kept: 'YYYY-MM-DD', a real date.
export function isDay(day) {
    if (typeof day !== 'string') return false;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    if (!m) return false;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const t = new Date(Date.UTC(y, mo - 1, d));
    return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

// The local calendar day of `date` (a Date), 'YYYY-MM-DD'; null for
// anything else.
export function dayOf(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    const day = `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
    return isDay(day) ? day : null;
}

// The calendar day before `day`; null for anything that is not a day.
// Counted on the calendar (in UTC, which has no daylight saving), never by
// taking 24 hours off a local time, so a 23 or 25 hour day changes
// nothing.
export function dayBefore(day) {
    if (!isDay(day)) return null;
    const [y, m, d] = day.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d - 1));
    return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1, 2)}-${pad(t.getUTCDate(), 2)}`;
}

// --- The record (pure) ---

// The record of a player who has not played yet.
function empty() {
    return { played: null, streak: 0, opened: null, openedOn: null, boxes: 0 };
}

const whole = (n) => Number.isInteger(n) && n >= 0;

// A stored value, sanitised: anything that is not a record reads as the
// empty record, and each broken field as the empty record's value:
// `played` a day or null; `streak` a whole number, at least 1 with a day
// played and 0 without; `opened` a day no later than `played`, else null;
// `openedOn` a day, only with `opened`; `boxes` a whole number, at least 1
// once a box was opened.
export function clean(parsed) {
    const out = empty();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
    if (isDay(parsed.played)) {
        out.played = parsed.played;
        out.streak = whole(parsed.streak) && parsed.streak >= 1 ? parsed.streak : 1;
        if (isDay(parsed.opened) && parsed.opened <= out.played) {
            out.opened = parsed.opened;
            out.openedOn = isDay(parsed.openedOn) ? parsed.openedOn : null;
        }
    }
    out.boxes = whole(parsed.boxes) ? parsed.boxes : 0;
    if (out.opened && out.boxes < 1) out.boxes = 1;
    return out;
}

// The record after a play on `today`: the same day as `played` changes
// nothing; the day after it adds one to `streak`; a later day, or none
// before, sets `streak` to 1; a day before `played` (the clock set back)
// changes nothing, nor does anything that is not a day.
export function afterPlay(record, today) {
    const r = clean(record);
    if (!isDay(today) || r.played === today || (r.played && today < r.played)) return r;
    const streak = r.played && dayBefore(today) === r.played ? r.streak + 1 : 1;
    return { ...r, played: today, streak };
}

// The streak to show on `today`: `streak` while `played` is today or
// yesterday (or later than today: the clock set back changes nothing),
// else 0 (a day was missed).
export function streakOf(record, today) {
    const r = clean(record);
    if (!r.played || !isDay(today)) return 0;
    return r.played >= dayBefore(today) ? r.streak : 0;
}

// The day's box on `today`: 'ready' while `played` is later than `opened`
// (a box waits, also past midnight; at most one), else 'opened' when it was
// opened today, else 'waiting'. So yesterday's box opened today shows
// open, and today's first round still brings today's.
export function boxState(record, today) {
    const r = clean(record);
    if (r.played && (!r.opened || r.played > r.opened)) return 'ready';
    if (r.openedOn && r.openedOn === today) return 'opened';
    return 'waiting';
}

// --- The gift (pure) ---

// Random numbers from a seed (mulberry32, as screw.js seeded): the same
// seed, the same numbers.
export function seeded(seed) {
    let a = Number.isFinite(seed) ? seed | 0 : 0;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// A box's seed from the player's id and the box's day (FNV-1a over
// '<player>|<day>'), so the same box gives the same gift.
export function seedOf(player, day) {
    const text = `${typeof player === 'string' ? player : ''}|${typeof day === 'string' ? day : ''}`;
    let h = 0x811C9DC5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h | 0;
}

// The box's random numbers: seeded from the player's id and the box's day
// (its `played`).
export function boxRand(player, day) {
    return seeded(seedOf(player, day));
}

// The gears a gift of gears holds on day `n` of a streak: `gears` on the
// first, `perDay` more each day in a row, up to `maxGears` (4 to 8).
export function gearsOn(n) {
    const day = Number.isInteger(n) && n >= 1 ? n : 1;
    return Math.min(BOX.maxGears, BOX.gears + BOX.perDay * (day - 1));
}

// A draw in [0, 1) from `rand`, kept inside it whatever `rand` gives.
function draw(rand) {
    const u = Number(rand());
    return Number.isFinite(u) ? Math.min(Math.max(u, 0), 1 - Number.EPSILON) : 0;
}

// The decorations of `notOwned` (`[{ id, price }]`) that are well formed.
function cleanDecor(notOwned) {
    return (Array.isArray(notOwned) ? notOwned : []).filter(
        (d) => d && typeof d.id === 'string' && d.id && Number.isFinite(d.price) && d.price >= 0);
}

// A random decoration of the cheapest (`dear` false) or dearest price
// among `decor`.
function pickDecor(decor, dear, rand) {
    const prices = decor.map((d) => d.price);
    const price = dear ? Math.max(...prices) : Math.min(...prices);
    const pool = decor.filter((d) => d.price === price);
    return pool[Math.floor(draw(rand) * pool.length)];
}

// The box's gift: { kind: 'gears', n } | { kind: 'bulb' } | { kind:
// 'decor', id }. `spares` the spare bulbs the player holds (bulbs.js),
// `notOwned` the decorations they don't own (`[{ id, price }]`, passed in,
// so this module imports nothing of the decorations), `rand` the box's
// random numbers (boxRand of the player and the box's day; that, with no
// player, when none is given). With `n` the streak as of `played`: on a
// day that is a multiple of `week`, a decoration of the dearest price not
// owned (none left: 2 x `maxGears` gears); otherwise a kind by `weights`
// (gears by gearsOn(n); a spare bulb only while `spares` is under
// SPARE_MAX; a decoration of the cheapest price not owned only while one
// is left), a kind left out giving its weight to gears.
export function giftFor(record, { spares = 0, notOwned = [] } = {}, rand) {
    const r = clean(record);
    const random = typeof rand === 'function' ? rand : boxRand(null, r.played);
    const n = Math.max(1, r.streak);
    const decor = cleanDecor(notOwned);
    if (n % BOX.week === 0) {
        if (!decor.length) return { kind: 'gears', n: 2 * BOX.maxGears };
        return { kind: 'decor', id: pickDecor(decor, true, random).id };
    }
    const held = Number.isInteger(spares) && spares > 0 ? spares : 0;
    const open = { gears: true, bulb: held < SPARE_MAX, decor: decor.length > 0 };
    const weights = {};
    for (const kind of KINDS) weights[kind] = open[kind] ? BOX.weights[kind] : 0;
    weights.gears += KINDS.filter((kind) => !open[kind]).reduce((sum, kind) => sum + BOX.weights[kind], 0);
    const total = KINDS.reduce((sum, kind) => sum + weights[kind], 0);
    let u = draw(random) * total;
    let kind = 'gears';
    for (const k of KINDS) {
        if (weights[k] <= 0) continue;
        kind = k;
        if (u < weights[k]) break;
        u -= weights[k];
    }
    if (kind === 'bulb') return { kind: 'bulb' };
    if (kind === 'decor') return { kind: 'decor', id: pickDecor(decor, false, random).id };
    return { kind: 'gears', n: gearsOn(n) };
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
        return empty();
    }
    if (typeof raw !== 'string') return empty();
    try {
        return clean(JSON.parse(raw));
    } catch {
        return empty();
    }
}

function save(record) {
    const store = storage();
    if (!store) return;
    try {
        store.setItem(keyOf(KEY), JSON.stringify(clean(record)));
    } catch {
        // quota or private mode: the game still plays, nothing to do
    }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A day played on `today` (afterPlay, written). Returns the record; nothing
// is written when it does not change.
export function played(today) {
    const before = load();
    const after = afterPlay(before, today);
    if (!same(before, after)) save(after);
    return after;
}

// The day's box opened on `today`: `opened` becomes `played`, `openedOn`
// today, `boxes` one more. Only a ready box opens (boxState); anything
// else returns the record as it is and writes nothing. Returns the record.
export function open(today) {
    const before = load();
    if (!isDay(today) || boxState(before, today) !== 'ready') return before;
    const after = { ...before, opened: before.played, openedOn: today, boxes: before.boxes + 1 };
    save(after);
    return after;
}
