// screw.js — the screw puzzle's pure part (BACKLOG B-235, M8a; PROGRESSION.md
// "Games"). A spelling game: the word's letters are bolts on a panel of
// overlapping metal plates; the kid unscrews them in the order that spells
// the word, each one flying into the next empty slot on the rail. Plain
// bolts (no letter) are free to unscrew, never a miss; a letter bolt that is
// not the next letter is a wrong check (classic's bulbs, his letter on the
// word's second miss, the reveal on its third); a bolt under a plate above
// it is covered and takes no tap; a plate falls once all its bolts are out,
// uncovering what was under it.
//
// This module is the pure part: the panel maker (makePanel, by the stage's
// rules, stage.js stageRules, and the PANEL table), the word as the play
// screen keeps it (screwWord: classic's `current` with a `panel`), the
// geometry (covered, free) and the transitions (tapBolt, hintPlan,
// hintBolt, revealAll, spelled). No DOM, no storage and no module state;
// every transition returns a new word and never changes the one it is
// given. A Django test runs it through node. The play screen is BACKLOG
// B-236's: main.js PLAYS.screw (its taps, onBolt), the panel's render
// (screwview.js) and motion (screwfx.js), the sounds (audio.js
// screwSound), the robot's moments (character.js screwMoments).
//
// The panel: { plates, bolts, cup, fallen } in a fixed box of PANEL.box
// units (not px; the render scales it). `plates`: [{ id, x, y, w, h, layer,
// bolts }], bottom first, `layer` the stacking order (0 at the bottom,
// higher on top) and `bolts` the ids of the bolts still holding it.
// `bolts`: { [id]: { id, letter, x, y, plate } }, every bolt the panel was
// made with, out or in: `letter` null for a plain bolt, `extra: true` on a
// letter that is not in the word (stages with extras), (x, y) its centre
// and `plate` its plate's id. A bolt is in while its plate lists it. `cup`:
// the ids of the bolts out that are in no slot (plain bolts unscrewed, and
// what is left on the panel when the word is revealed), in the order they
// went. `fallen`: the ids of the plates that fell, in the order they fell.

import { stageRules } from './stage.js';
import { extraLetters, shuffle } from './round.js';
import { isBreak, ONE_ROW_MAX } from './layout.js';

// The panel's numbers (starting values the human tunes, DECISIONS
// 2026-12-12):
//   box          the panel, in units (the render maps 100 units to the
//                bench's width)
//   radius       a bolt head's radius (covered counts it)
//   sites        where bolts can sit: a grid of `cols` x `rows` sites,
//                the first at (x, y), `dx` and `dy` apart (about 48px
//                apart at the bench's width, so each bolt keeps its tap
//                area)
//   robot        the robot's corner (CLAUDE.md: at rest nothing covers
//                him): no plate reaches into it
//   robotTall    the robot's corner for a word whose rail takes two rows
//                (more than layout.js ONE_ROW_MAX letters, BACKLOG B-213):
//                the bench under that rail is shorter, so the panel is
//                drawn smaller and his head reaches higher up it (BACKLOG
//                B-236; cornerOf)
//   pad          how far a plate's edge stands past its outer bolts'
//                centres, at random per side
//   reach        a plate that covers its neighbour's bolt stops this far
//                short of that bolt's centre, at random (a third to a half
//                of the head hidden)
//   reachChance  the chance a plate reaches over a lower neighbour's bolt
//                on a side where it can
//   seen         the least of a covered bolt's head that shows, so the
//                kid sees a bolt is there
//   plates       plates per panel, by word length (shorter words as 3
//                letters, longer as 10)
//   plain        plain bolts per panel, by word length
//   perPlate     bolts per plate
//   tries        panels drawn before the plain layout (fallback) is used
//   labels       letterings tried on each panel drawn
export const PANEL = {
    box: { w: 100, h: 64 },
    radius: 5.5,
    sites: { cols: 6, rows: 4, x: 10, y: 9, dx: 16, dy: 15 },
    robot: { x: 0, y: 48, w: 38, h: 16 },
    robotTall: { x: 0, y: 36, w: 38, h: 28 },
    pad: { min: 7, max: 8.5 },
    reach: { min: 0, max: 2 },
    reachChance: 0.6,
    seen: 0.4,
    plates: { 3: 3, 4: 3, 5: 4, 6: 4, 7: 5, 8: 5, 9: 6, 10: 6 },
    plain: { 3: 2, 4: 2, 5: 3, 6: 3, 7: 3, 8: 4, 9: 4, 10: 4 },
    perPlate: { min: 1, max: 4 },
    tries: 30,
    labels: 4,
};

// How many plates and plain bolts a word of `length` letters gets
// (PANEL.plates, PANEL.plain): a length under the table's reads as its
// first, one over it as its last.
export function countsOf(length) {
    const keys = Object.keys(PANEL.plates).map(Number).sort((a, b) => a - b);
    const n = Math.min(Math.max(Number.isInteger(length) ? length : 0, keys[0]), keys[keys.length - 1]);
    return { plates: PANEL.plates[n], plain: PANEL.plain[n] };
}

// The robot's corner of a word of `length` letters (BACKLOG B-236): a
// word whose rail takes two rows (more than layout.js ONE_ROW_MAX letters)
// has PANEL.robotTall, any other PANEL.robot.
export function cornerOf(length) {
    return Number.isInteger(length) && length > ONE_ROW_MAX ? PANEL.robotTall : PANEL.robot;
}

// Random numbers from a seed (mulberry32): the same seed, the same
// numbers. main.js draws a seed per word and hands `seeded(seed)` to
// screwWord, so a word's panel can be made again from its seed (BACKLOG
// B-236).
export function seeded(seed) {
    let a = Number.isFinite(seed) ? seed | 0 : 0;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// --- Geometry ---

const S = PANEL.sites;
const siteX = (c) => S.x + c * S.dx;
const siteY = (r) => S.y + r * S.dy;
const round1 = (v) => Math.round(v * 10) / 10;

// Whether two rects { x, y, w, h } overlap (touching is not).
function meets(a, b) {
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// Whether the circle at (x, y) of radius r overlaps `rect` (touching is
// not): its nearest point to the centre is closer than r.
function hits(rect, x, y, r) {
    const dx = Math.max(rect.x - x, 0, x - (rect.x + rect.w));
    const dy = Math.max(rect.y - y, 0, y - (rect.y + rect.h));
    return dx * dx + dy * dy < r * r;
}

// Points spread over a bolt head (in radii from its centre), to measure how
// much of it shows.
const STEPS = [-3, -2, -1, 0, 1, 2, 3];
const HEAD = STEPS.flatMap((i) => STEPS.filter((j) => i * i + j * j <= 9).map((j) => [i / 3, j / 3]));

const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

function plateOf(panel, id) {
    return panel.plates.find((p) => p.id === id) || null;
}

function fell(panel, plateId) {
    return Array.isArray(panel.fallen) && panel.fallen.includes(plateId);
}

// Whether bolt `id` is still in the panel (its plate lists it).
export function isIn(panel, id) {
    if (!panel || !has(panel.bolts, id)) return false;
    const plate = plateOf(panel, panel.bolts[id].plate);
    return !!plate && plate.bolts.includes(id);
}

// Whether bolt `boltId` is covered: a plate still in the panel with a
// higher `layer` than its own plate's overlaps its head (the bolt's centre
// and PANEL.radius). A covered bolt is drawn under that plate and takes no
// tap. An unknown id is not covered.
export function covered(panel, boltId) {
    if (!panel || !has(panel.bolts, boltId)) return false;
    const bolt = panel.bolts[boltId];
    const own = plateOf(panel, bolt.plate);
    const layer = own ? own.layer : -Infinity;
    return panel.plates.some((p) => p.id !== bolt.plate && p.layer > layer && !fell(panel, p.id) && hits(p, bolt.x, bolt.y, PANEL.radius));
}

// The bolts still in and not covered, the ones a tap unscrews, in the
// panel's order (row by row, left to right).
export function free(panel) {
    if (!panel || !panel.bolts) return [];
    return Object.keys(panel.bolts).filter((id) => isIn(panel, id) && !covered(panel, id));
}

// --- The panel maker ---

// The bolt cells of a plate holding 1 to 4 bolts, as [col, row] offsets:
// its span is their bounding box. A 3-bolt L keeps its fourth corner
// empty; no other plate's bolt sits there.
const SHAPES = {
    1: [[[0, 0]]],
    2: [[[0, 0], [1, 0]], [[0, 0], [0, 1]]],
    3: [
        [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
    ],
    4: [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]]],
};

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Whether site (c, r) exists and a plate round a bolt there stays out of
// the robot's corner (`corner`, cornerOf).
function open(c, r, corner = PANEL.robot) {
    if (c < 0 || r < 0 || c >= S.cols || r >= S.rows) return false;
    const p = PANEL.pad.max;
    return !meets({ x: siteX(c) - p, y: siteY(r) - p, w: 2 * p, h: 2 * p }, corner);
}

const siteKey = (c, r) => `${c},${r}`;

// The sites of a plate's span.
function spanSites(p) {
    const out = [];
    for (let r = p.r0; r <= p.r1; r++) {
        for (let c = p.c0; c <= p.c1; c++) out.push([c, r]);
    }
    return out;
}

// What a word's panel holds: its letters with their places in the word
// (from the second when the stage gives the first, stageRules givenFirst),
// the stage's extra letters (round.js extraLetters, the beginner confusions
// first; stageRules extras), how many plain bolts and plates (countsOf;
// every plate gets a bolt, at most PANEL.perPlate.max) and each letter's
// first and last place on the panel, and the robot's corner (cornerOf).
function specOf(entry, stage, rand) {
    const word = entry && typeof entry.word === 'string' ? entry.word : '';
    const rules = stageRules(stage);
    const start = rules.givenFirst && word.length > 0 ? 1 : 0;
    const letters = word.split('').map((letter, pos) => ({ letter, pos })).slice(start);
    const extras = extraLetters(word, rules.extras, rand);
    const counts = countsOf(word.length);
    const plain = Math.max(counts.plain, counts.plates - letters.length - extras.length);
    const total = letters.length + extras.length + plain;
    const plates = Math.max(counts.plates, Math.ceil(total / PANEL.perPlate.max));
    const first = {};
    const last = {};
    for (const { letter, pos } of letters) {
        if (!has(first, letter)) first[letter] = pos;
        last[letter] = pos;
    }
    return { word, letters, extras, plain, plates, total, first, last, lively: word.length >= 3, corner: cornerOf(word.length) };
}

// How many bolts each of `count` plates holds: `total` in all, 1 to
// PANEL.perPlate.max each, at random.
function split(total, count, rand) {
    const sizes = new Array(count).fill(PANEL.perPlate.min);
    for (let left = total - count * PANEL.perPlate.min; left > 0; left--) {
        const room = sizes.map((s, i) => i).filter((i) => sizes[i] < PANEL.perPlate.max);
        if (!room.length) break;
        sizes[room[Math.floor(rand() * room.length)]] += 1;
    }
    return sizes;
}

// The plates' spans on the sites, the biggest first, each touching a bolt
// of one placed before it where it can (so plates can reach over their
// neighbours), at random; then the whole cluster moved to the box's middle.
// Out of the robot's corner `corner`. null when a plate finds no room.
function pack(sizes, rand, corner = PANEL.robot) {
    const claimed = new Set();
    const bolted = new Set();
    const placed = [];
    for (const size of [...sizes].sort((a, b) => b - a)) {
        const all = [];
        for (const cells of SHAPES[size]) {
            const w = Math.max(...cells.map(([c]) => c)) + 1;
            const h = Math.max(...cells.map(([, r]) => r)) + 1;
            for (let r0 = 0; r0 + h <= S.rows; r0++) {
                for (let c0 = 0; c0 + w <= S.cols; c0++) {
                    const p = { c0, r0, c1: c0 + w - 1, r1: r0 + h - 1, cells: cells.map(([c, r]) => [c0 + c, r0 + r]) };
                    if (spanSites(p).every(([c, r]) => open(c, r, corner) && !claimed.has(siteKey(c, r)))) all.push(p);
                }
            }
        }
        const near = all.filter((p) => p.cells.some(([c, r]) => SIDES.some(([a, b]) => bolted.has(siteKey(c + a, r + b)))));
        const pool = near.length ? near : all;
        if (!pool.length) return null;
        const pick = pool[Math.floor(rand() * pool.length)];
        spanSites(pick).forEach(([c, r]) => claimed.add(siteKey(c, r)));
        pick.cells.forEach(([c, r]) => bolted.add(siteKey(c, r)));
        placed.push(pick);
    }
    return centred(placed, corner);
}

// The plates moved by whole sites so the cluster sits in the middle of the
// box, or as near to it as the robot's corner lets it (of the moves that
// keep every site open, the one that brings the cluster's middle nearest
// the box's; the smaller move on a tie).
function centred(plates, corner = PANEL.robot) {
    const sites = plates.flatMap(spanSites);
    const cs = sites.map(([c]) => c);
    const rs = sites.map(([, r]) => r);
    const mid = [(Math.min(...cs) + Math.max(...cs)) / 2, (Math.min(...rs) + Math.max(...rs)) / 2];
    const off = ([dc, dr]) => (mid[0] + dc - (S.cols - 1) / 2) ** 2 + (mid[1] + dr - (S.rows - 1) / 2) ** 2;
    let best = [0, 0];
    for (let dc = -S.cols + 1; dc < S.cols; dc++) {
        for (let dr = -S.rows + 1; dr < S.rows; dr++) {
            if (!sites.every(([c, r]) => open(c + dc, r + dr, corner))) continue;
            const better = off([dc, dr]) - off(best);
            if (better < -1e-9 || (Math.abs(better) < 1e-9 && Math.abs(dc) + Math.abs(dr) < Math.abs(best[0]) + Math.abs(best[1]))) best = [dc, dr];
        }
    }
    const [dc, dr] = best;
    return plates.map((p) => ({
        c0: p.c0 + dc, r0: p.r0 + dr, c1: p.c1 + dc, r1: p.r1 + dr,
        cells: p.cells.map(([c, r]) => [c + dc, r + dr]),
    }));
}

const between = (lo, hi, rand) => round1(lo + rand() * (hi - lo));

// A plate's rect from its edges.
const rectOf = (p) => ({ x: p.edges.l, y: p.edges.t, w: round1(p.edges.r - p.edges.l), h: round1(p.edges.b - p.edges.t) });

// Whether a plate's rect is in the box and out of the robot's corner
// `corner`.
function placeable(p, corner = PANEL.robot) {
    const rect = rectOf(p);
    return rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= PANEL.box.w && rect.y + rect.h <= PANEL.box.h && !meets(rect, corner);
}

// The share of bolt `b`'s head that no plate above its own covers.
function seenShare(b, plates) {
    const layer = plates[b.plate].layer;
    const above = plates.filter((p) => p.layer > layer).map(rectOf);
    const shown = HEAD.filter(([i, j]) => {
        const x = b.x + i * PANEL.radius;
        const y = b.y + j * PANEL.radius;
        return !above.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
    });
    return shown.length / HEAD.length;
}

// The plates of `packed` with their `layers` (layers[i] is plate i's) and
// their edges, PANEL.pad past their outer bolts' centres, at random per
// side (makePanel then lets some reach over a lower neighbour's bolt,
// reach); and the bolts: { c, r, x, y, plate } (`plate` an index into the
// plates), and the robot's corner `corner` the plates keep out of. With
// PANEL's numbers no plate covers a bolt yet: a pad stops at least a unit
// short of the next site's head.
function layOut(packed, layers, rand, corner = PANEL.robot) {
    const pad = () => between(PANEL.pad.min, PANEL.pad.max, rand);
    const plates = packed.map((p, i) => ({
        ...p,
        layer: layers[i],
        edges: { l: round1(siteX(p.c0) - pad()), r: round1(siteX(p.c1) + pad()), t: round1(siteY(p.r0) - pad()), b: round1(siteY(p.r1) + pad()) },
    }));
    const bolts = plates.flatMap((p, i) => p.cells.map(([c, r]) => ({ c, r, x: siteX(c), y: siteY(r), plate: i })));
    return { plates, bolts, corner };
}

// The sites just past side `side` of plate `p` ('l', 'r', 't' or 'b') and
// the edge that reaches over them, `short` short of their centres.
function beyond(p, side, short) {
    const rows = Array.from({ length: p.r1 - p.r0 + 1 }, (_, i) => p.r0 + i);
    const cols = Array.from({ length: p.c1 - p.c0 + 1 }, (_, i) => p.c0 + i);
    if (side === 'l') return { sites: rows.map((r) => [p.c0 - 1, r]), edge: round1(siteX(p.c0 - 1) + short) };
    if (side === 'r') return { sites: rows.map((r) => [p.c1 + 1, r]), edge: round1(siteX(p.c1 + 1) - short) };
    if (side === 't') return { sites: cols.map((c) => [c, p.r0 - 1]), edge: round1(siteY(p.r0 - 1) + short) };
    return { sites: cols.map((c) => [c, p.r1 + 1]), edge: round1(siteY(p.r1 + 1) - short) };
}

// Plate `i` of `layout` reaches over side `side` when the sites past it
// hold a lower plate's bolt and the reach keeps to the box, out of the
// robot's corner, with every bolt still showing PANEL.seen of its head.
// Whether it did.
function reach(layout, i, side, short) {
    const { plates, bolts } = layout;
    const p = plates[i];
    const { sites, edge } = beyond(p, side, short);
    const under = bolts.some((b) => b.plate !== i && plates[b.plate].layer < p.layer && sites.some(([c, r]) => c === b.c && r === b.r));
    if (!under) return false;
    const was = p.edges[side];
    p.edges[side] = edge;
    if (placeable(p, layout.corner) && bolts.every((b) => seenShare(b, plates) >= PANEL.seen)) return true;
    p.edges[side] = was;
    return false;
}

// Per bolt, the plates (indices) that cover it as the panel starts.
function coverOf(layout) {
    const { plates, bolts } = layout;
    return bolts.map((b) => plates.map((p, j) => j)
        .filter((j) => j !== b.plate && plates[j].layer > plates[b.plate].layer && hits(rectOf(plates[j]), b.x, b.y, PANEL.radius)));
}

// A random order to take every bolt of `ids` out, each one free when its
// turn comes (no plate still in covers it; a plate is in while it holds a
// bolt, an extra letter's too). null if it gets stuck.
function removal(ids, layout, cover, rand) {
    const left = layout.plates.map((p, j) => layout.bolts.filter((b) => b.plate === j).length);
    const todo = [...ids];
    const order = [];
    while (todo.length) {
        const ready = todo.filter((i) => cover[i].every((j) => left[j] === 0));
        if (!ready.length) return null;
        const i = ready[Math.floor(rand() * ready.length)];
        todo.splice(todo.indexOf(i), 1);
        order.push(i);
        left[layout.bolts[i].plate] -= 1;
    }
    return order;
}

// `count` of `ids` for the plain bolts, at random, three times as likely on
// a plate that covers a bolt (that is where unscrewing one helps).
function pickPlain(ids, layout, covering, count, rand) {
    const pool = [...ids];
    const out = new Set();
    while (out.size < count && pool.length) {
        const weights = pool.map((i) => (covering.has(layout.bolts[i].plate) ? 3 : 1));
        let x = rand() * weights.reduce((a, b) => a + b, 0);
        let k = 0;
        while (k < pool.length - 1 && x >= weights[k]) {
            x -= weights[k];
            k += 1;
        }
        out.add(pool[k]);
        pool.splice(k, 1);
    }
    return out;
}

// Whether the lettering `labels` (per bolt: { kind: 'letter', letter, pos },
// { kind: 'extra', letter } or { kind: 'plain' }) can be played in the
// word's order whatever the kid does: whichever bolt of a doubled letter he
// takes, and whenever he takes a plain bolt, the next letter can always be
// freed by plain bolts alone. Each plate's worst time to fall (`fall`, a
// place in the word: by then every bolt on it is surely out) is the latest
// of its bolts': a letter's is its letter's last place on the panel (a
// doubled letter's other bolt may be taken first), a plain bolt's the
// latest of the plates covering it, an extra's never (its plate never
// falls). Every letter bolt's covering plates must fall before its letter's
// first place.
function holds(labels, layout, cover, spec) {
    const fall = new Array(layout.plates.length).fill(-1);
    const top = layout.plates.map((p, j) => j).sort((a, b) => layout.plates[b].layer - layout.plates[a].layer);
    const worst = (i) => {
        const l = labels[i];
        if (l.kind === 'extra') return Infinity;
        if (l.kind === 'letter') return spec.last[l.letter];
        return Math.max(-1, ...cover[i].map((j) => fall[j]));
    };
    for (const j of top) {
        fall[j] = Math.max(-1, ...layout.bolts.map((b, i) => (b.plate === j ? worst(i) : -1)));
    }
    return layout.bolts.every((b, i) => labels[i].kind !== 'letter' || cover[i].every((j) => fall[j] < spec.first[labels[i].letter]));
}

// Whether a word of 3 letters or more starts with one of its letters from
// the second on covered (freeing it takes a plain bolt or an earlier letter
// out first: its covering plates hold nothing else, holds).
function lively(labels, cover, spec) {
    return !spec.lively || labels.some((l, i) => l.kind === 'letter' && l.pos >= 1 && cover[i].length > 0);
}

// A lettering of `layout` that holds and is lively, or null: the extras on
// plates that cover nothing (they never fall), then, a few times
// (PANEL.labels), a random order to take the other bolts out (removal),
// the plain bolts picked among them (pickPlain) and the word's letters in
// that order on the rest.
function lettering(layout, spec, rand) {
    const cover = coverOf(layout);
    const covering = new Set(cover.flat());
    const ids = layout.bolts.map((b, i) => i);
    const roomy = ids.filter((i) => !covering.has(layout.bolts[i].plate));
    if (roomy.length < spec.extras.length) return null;
    const extraAt = shuffle(roomy, rand).slice(0, spec.extras.length);
    const rest = ids.filter((i) => !extraAt.includes(i));
    for (let t = 0; t < PANEL.labels; t++) {
        const order = removal(rest, layout, cover, rand);
        if (!order) return null;
        const plain = pickPlain(rest, layout, covering, spec.plain, rand);
        const labels = new Array(ids.length).fill(null);
        extraAt.forEach((i, k) => {
            labels[i] = { kind: 'extra', letter: spec.extras[k] };
        });
        plain.forEach((i) => {
            labels[i] = { kind: 'plain' };
        });
        order.filter((i) => !plain.has(i)).forEach((i, k) => {
            labels[i] = { kind: 'letter', ...spec.letters[k] };
        });
        if (holds(labels, layout, cover, spec) && lively(labels, cover, spec)) return labels;
    }
    return null;
}

// The plain layout, when PANEL.tries panels were drawn and none held (rare:
// words with doubled letters): the plates as bars on the sites' rows, the
// smallest first, each lower than the one before; the first, on top, holds
// only plain bolts and reaches over the first bolt of the bar next to it,
// which holds a letter from the word's second on; no other plate covers
// anything, so every lettering can be played in order. null when the bars
// don't fit (never with PANEL's numbers for a word of up to 10 letters, the
// longest the rail holds, layout.js slotLayout).
function plainLayout(spec, rand) {
    const n = spec.plates;
    const sizes = Array.from({ length: n }, (_, k) => Math.floor(spec.total / n) + (k >= n - (spec.total % n) ? 1 : 0));
    while (sizes[0] > Math.max(1, spec.plain)) {
        const k = sizes.findIndex((s, j) => j > 0 && s < PANEL.perPlate.max);
        if (k < 0) break;
        sizes[0] -= 1;
        sizes[k] += 1;
    }
    const claimed = new Set();
    const bars = [];
    let at = 0;
    for (const size of sizes) {
        let spot = null;
        for (; at < S.cols * S.rows && !spot; at++) {
            const c0 = at % S.cols;
            const r0 = Math.floor(at / S.cols);
            const cells = Array.from({ length: size }, (_, k) => [c0 + k, r0]);
            if (cells.every(([c, r]) => c < S.cols && open(c, r, spec.corner) && !claimed.has(siteKey(c, r)))) {
                spot = { c0, r0, c1: c0 + size - 1, r1: r0, cells };
                at += size - 1;
            }
        }
        if (!spot) return null;
        spot.cells.forEach(([c, r]) => claimed.add(siteKey(c, r)));
        bars.push(spot);
    }
    const layout = layOut(centred(bars, spec.corner), bars.map((b, k) => n - 1 - k), rand, spec.corner);
    const [top, next] = layout.plates;
    const joined = !!next && next.r0 === top.r0 && next.c0 === top.c1 + 1 && sizes[0] <= spec.plain;
    if (joined) reach(layout, 0, 'r', 1);
    const cover = coverOf(layout);
    const ids = layout.bolts.map((b, i) => i);
    const onTop = ids.filter((i) => layout.bolts[i].plate === 0);
    const under = ids.find((i) => cover[i].length > 0);
    const later = spec.letters.filter((l) => l.pos >= 1);
    const labels = new Array(ids.length).fill(null);
    let plain = spec.plain;
    let letters = spec.letters;
    if (joined && under !== undefined && later.length) {
        onTop.forEach((i) => {
            labels[i] = { kind: 'plain' };
        });
        plain -= onTop.length;
        const pick = later[Math.floor(rand() * later.length)];
        labels[under] = { kind: 'letter', ...pick };
        letters = spec.letters.filter((l) => l !== pick);
    }
    const kinds = shuffle([
        ...spec.extras.map((ch) => ({ kind: 'extra', letter: ch })),
        ...Array.from({ length: plain }, () => ({ kind: 'plain' })),
        ...letters.map((l) => ({ kind: 'letter', ...l })),
    ], rand);
    ids.filter((i) => !labels[i]).forEach((i, k) => {
        labels[i] = kinds[k];
    });
    return { layout, labels };
}

// The panel object from a layout and its lettering: plates bottom first
// (`p0` at layer 0), bolts row by row, left to right (`b0` first).
function panelOf(layout, labels) {
    const order = layout.plates.map((p, j) => j).sort((a, b) => layout.plates[a].layer - layout.plates[b].layer);
    const plateId = new Map(order.map((j, k) => [j, `p${k}`]));
    const boltOrder = layout.bolts.map((b, i) => i).sort((a, b) => layout.bolts[a].r - layout.bolts[b].r || layout.bolts[a].c - layout.bolts[b].c);
    const boltId = new Map(boltOrder.map((i, k) => [i, `b${k}`]));
    const bolts = {};
    for (const i of boltOrder) {
        const b = layout.bolts[i];
        const l = labels[i];
        const id = boltId.get(i);
        bolts[id] = { id, letter: l.kind === 'plain' ? null : l.letter, x: b.x, y: b.y, plate: plateId.get(b.plate), ...(l.kind === 'extra' ? { extra: true } : {}) };
    }
    const plates = order.map((j, k) => ({
        id: plateId.get(j),
        ...rectOf(layout.plates[j]),
        layer: k,
        bolts: boltOrder.filter((i) => layout.bolts[i].plate === j).map((i) => boltId.get(i)),
    }));
    return { plates, bolts, cup: [], fallen: [] };
}

// A word's panel (BACKLOG B-235): `entry` is the word's entry ({ word, ...
// }), `stage` the round's stage (its rules, stage.js stageRules: on stage 1
// the first letter is given and has no bolt; on stages with extras, that
// many extra letter bolts, round.js extraLetters) and `rand` (default
// Math.random) the random numbers, so the same `rand` makes the same
// panel. Its plates and plain bolts are PANEL's for the word's length, 1 to
// 4 bolts a plate. It can always be played in the word's order, tapping
// only free bolts and taking a plain bolt out whenever the next letter is
// covered, whichever bolt of a doubled letter the kid takes (holds); and a
// word of 3 letters or more starts with a letter from its second on
// covered (lively). Panels are drawn (pack, layOut, reach, lettering) until
// one holds, PANEL.tries at most, then the plain layout is used.
export function makePanel(entry, stage, rand = Math.random) {
    const spec = specOf(entry, stage, rand);
    for (let t = 0; t < PANEL.tries; t++) {
        const packed = pack(split(spec.total, spec.plates, rand), rand, spec.corner);
        if (!packed) continue;
        const layout = layOut(packed, shuffle(packed.map((p, i) => i), rand), rand, spec.corner);
        for (const i of shuffle(layout.plates.map((p, j) => j), rand)) {
            for (const side of shuffle(['l', 'r', 't', 'b'], rand)) {
                if (rand() < PANEL.reachChance) reach(layout, i, side, between(PANEL.reach.min, PANEL.reach.max, rand));
            }
        }
        const labels = lettering(layout, spec, rand);
        if (labels) return panelOf(layout, labels);
    }
    const plain = plainLayout(spec, rand);
    return panelOf(plain.layout, plain.labels);
}

// --- The word ---

// A screw word as the play screen keeps it (state.current): classic's
// shape where the shared code reads it (round.js makeWord: word, image,
// audio, break, tray, placed, status, rightAtCheck, justPulled, filledOnce,
// boosts; and misses, BACKLOG B-231), plus its `panel` (makePanel) and
// `wrongBolt` (the bolt of the word's last wrong tap, tapBolt). Every bolt
// id is a fresh one from `newId()` (main.js's tile ids, unique over the
// session, so card.js can key a block in a slot to it: a letter bolt that
// leaves the panel becomes the block of that id). `tray` holds only the
// blocks in slots (all `used`; there is no bench), `placed` one slot per
// letter. On a stage with givenFirst the first letter starts in its slot,
// locked, a block marked `given` with no bolt. Every block in a slot is
// locked: nothing in this game moves a letter once it is in.
export function screwWord(entry, stage, newId, rand = Math.random) {
    const panel = rekeyed(makePanel(entry, stage, rand), newId);
    const letters = entry.word.split('');
    const placed = new Array(letters.length).fill(null);
    const tray = [];
    if (stageRules(stage).givenFirst && letters.length > 0) {
        const id = newId();
        tray.push({ id, letter: letters[0], used: true, given: true });
        placed[0] = { letter: letters[0], tileId: id, locked: true };
    }
    return {
        word: entry.word,
        image: entry.image,
        audio: entry.audio,
        break: isBreak(entry.break, letters.length) ? entry.break : null,
        tray,
        placed,
        status: 'playing',
        rightAtCheck: null,
        justPulled: false,
        filledOnce: placed.map(Boolean),
        boosts: 0,
        misses: 0,
        wrongBolt: null,
        panel,
    };
}

// `panel` with every bolt id replaced by a fresh one from `newId()`, in the
// panel's order.
function rekeyed(panel, newId) {
    const ids = new Map(Object.keys(panel.bolts).map((id) => [id, newId()]));
    const bolts = {};
    for (const [old, id] of ids) bolts[id] = { ...panel.bolts[old], id };
    return {
        ...panel,
        plates: panel.plates.map((p) => ({ ...p, bolts: p.bolts.map((b) => ids.get(b)) })),
        bolts,
        cup: panel.cup.map((b) => ids.get(b)),
    };
}

// --- The transitions ---

// The word can still be played: not answered ('playing', or 'wrong' after
// a wrong tap).
const playing = (current) => !!current && (current.status === 'playing' || current.status === 'wrong');

// The next slot to fill (the first empty one), or -1.
const nextSlot = (current) => (Array.isArray(current.placed) ? current.placed.findIndex((p) => !p) : -1);

// Whether every slot holds its letter: the word is spelled (main.js then
// settles it as correct, BACKLOG B-236). In this game a slot only ever
// takes the right letter.
export function spelled(current) {
    return !!current && Array.isArray(current.placed) && current.placed.length > 0 && current.placed.every(Boolean);
}

// `panel` with bolt `id` out of its plate; the plate falls (joins
// `fallen`) when it holds no bolt any more.
function unscrew(panel, id) {
    const plateId = panel.bolts[id].plate;
    const plates = panel.plates.map((p) => (p.id === plateId ? { ...p, bolts: p.bolts.filter((b) => b !== id) } : p));
    const empty = plates.find((p) => p.id === plateId).bolts.length === 0;
    return { ...panel, plates, fallen: empty && !fell(panel, plateId) ? [...panel.fallen, plateId] : panel.fallen };
}

// `panel` with bolt `id` out into the cup.
function toCup(panel, id) {
    const out = unscrew(panel, id);
    return { ...out, cup: [...out.cup, id] };
}

// `current` with letter bolt `id` out of the panel into slot `index`, a
// locked block of that id (`mark` adds to the slot, his letter's `hint`).
function toSlot(current, id, index, mark = {}) {
    const { letter } = current.panel.bolts[id];
    const placed = [...current.placed];
    placed[index] = { letter, tileId: id, locked: true, ...mark };
    const filledOnce = placed.map((p, i) => i === index || !!(Array.isArray(current.filledOnce) && current.filledOnce[i]));
    return {
        ...current,
        panel: unscrew(current.panel, id),
        placed,
        tray: [...current.tray, { id, letter, used: true }],
        filledOnce,
        justPulled: false,
    };
}

// A tap on bolt `boltId` (BACKLOG B-235): { kind, current }, `current` a new
// word (the same one when nothing changes).
//   'none'     the word is answered or spelled, the bolt is not in the
//              panel, or it is the bolt of the word's last wrong tap again
//              with no bolt out since (as classic's dome takes no second
//              check of the same letters): nothing changes
//   'covered'  a plate above covers it: nothing changes
//   'plain'    a plain bolt: it goes to the cup
//   'letter'   the next slot's letter (either bolt of a doubled letter):
//              it leaves the panel and is a locked block in that slot
//   'wrong'    any other letter (an extra letter is never the next one):
//              the panel is unchanged, the word's status is 'wrong' and
//              `wrongBolt` this bolt. main.js plays it as classic's wrong
//              check (BACKLOG B-236: the word's misses, a bulb, his letter
//              on the second miss, hintBolt, the reveal on the third,
//              revealAll).
// After a bolt leaves, a plate with no bolt left falls (`fallen`), and the
// word plays on ('playing', no `wrongBolt`).
export function tapBolt(current, boltId) {
    const none = { kind: 'none', current };
    if (!playing(current) || !current.panel) return none;
    const index = nextSlot(current);
    if (index === -1 || !isIn(current.panel, boltId)) return none;
    if (current.status === 'wrong' && current.wrongBolt === boltId) return none;
    if (covered(current.panel, boltId)) return { kind: 'covered', current };
    const bolt = current.panel.bolts[boltId];
    if (bolt.letter === null) {
        return { kind: 'plain', current: { ...current, panel: toCup(current.panel, boltId), status: 'playing', wrongBolt: null } };
    }
    if (bolt.letter !== current.word[index]) return { kind: 'wrong', current: { ...current, status: 'wrong', wrongBolt: boltId } };
    return { kind: 'letter', current: { ...toSlot(current, boltId, index), status: 'playing', wrongBolt: null } };
}

// What the robot unscrews for his letter on the word's second miss
// (BACKLOG B-235): { bolt, clear }, `bolt` a bolt of the next slot's letter
// and `clear` the plain bolts he takes out first, in order, so it is free:
// for each plate covering it, the top one first, its bolts in its order,
// each one freed the same way first (its covering plates' bolts out). The
// bolt is the next letter's that is free, else the one that takes the
// fewest bolts out, the first in the panel's order on a tie. A bolt whose
// covering plates hold a letter or an extra can't be freed so (never on a
// panel makePanel made, whose covering plates hold only plain bolts by
// then); with no other, he takes the first of the letter's bolts as it is.
// null when there is nothing to give (the word answered or spelled, or no
// bolt of that letter left).
export function hintPlan(current) {
    if (!playing(current) || !current.panel) return null;
    const index = nextSlot(current);
    if (index === -1) return null;
    const panel = current.panel;
    const mine = Object.keys(panel.bolts).filter((id) => isIn(panel, id) && panel.bolts[id].letter === current.word[index]);
    if (!mine.length) return null;
    const plans = mine.map((id) => ({ bolt: id, clear: clearing(panel, id) })).filter((p) => p.clear !== null);
    if (!plans.length) return { bolt: mine[0], clear: [] };
    return plans.reduce((best, p) => (p.clear.length < best.clear.length ? p : best));
}

// The plain bolts to take out of `panel`, in order, so bolt `id` is free;
// null when one of them is not a plain bolt.
function clearing(panel, id) {
    const order = [];
    let now = panel;
    const free1 = (bolt) => {
        for (;;) {
            const b = now.bolts[bolt];
            const own = plateOf(now, b.plate);
            const over = now.plates
                .filter((p) => p.id !== b.plate && p.layer > own.layer && !fell(now, p.id) && hits(p, b.x, b.y, PANEL.radius))
                .sort((a, c) => c.layer - a.layer);
            if (!over.length) return true;
            const next = over[0].bolts[0];
            if (now.bolts[next].letter !== null || !free1(next)) return false;
            now = unscrew(now, next);
            order.push(next);
        }
    };
    return free1(id) ? order : null;
}

// His letter on the word's second miss (BACKLOG B-235, hintPlan): the plain
// bolts that cover it go to the cup (plates falling as they empty), then
// his bolt leaves for the next slot, a locked block marked `hint` (as
// classic's, drag.js giveHint: character.js and the motion key on it). The
// status is kept (main.js applies it with the wrong tap, so the word stays
// 'wrong'); `wrongBolt` is cleared. `current` itself when there is nothing
// to give.
export function hintBolt(current) {
    const plan = hintPlan(current);
    if (!plan) return current;
    const panel = plan.clear.reduce(toCup, current.panel);
    return { ...toSlot({ ...current, panel }, plan.bolt, nextSlot(current), { hint: true }), wrongBolt: null };
}

// The reveal (BACKLOG B-235: the word's third miss, or the round's last
// bulb gone, bulbs.js missKind): every empty slot gets its letter from a
// bolt still in the panel (a free one first, else the first in the panel's
// order), a locked block; then the panel is cleared: every plate still in
// falls, the top one first, its bolts left going to the cup. Status
// 'revealed'. `current` itself when the word is already answered.
export function revealAll(current) {
    if (!playing(current) || !current.panel) return current;
    let word = { ...current };
    current.placed.forEach((p, index) => {
        if (p) return;
        const left = Object.keys(word.panel.bolts).filter((id) => isIn(word.panel, id) && word.panel.bolts[id].letter === current.word[index]);
        const pick = left.find((id) => !covered(word.panel, id)) || left[0];
        if (pick) word = toSlot(word, pick, index);
    });
    let panel = word.panel;
    const top = [...panel.plates].sort((a, b) => b.layer - a.layer);
    for (const plate of top) {
        for (const id of plate.bolts) panel = toCup(panel, id);
    }
    return { ...word, panel, status: 'revealed', wrongBolt: null };
}
