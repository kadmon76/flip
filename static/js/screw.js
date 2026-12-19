// screw.js — the screw puzzle's pure part (BACKLOG B-248, which replaces
// B-235's one panel per word; PROGRESSION.md "Games"). A spelling game: one
// board for the whole round holds every letter its words need, each a bolt
// on a pile of see-through plates. The game serves the round's words one at
// a time, in the round's order; the TV shows the word's picture and the
// rail its slots. The kid unscrews bolts:
//   - a plain bolt (no letter) goes to the cup, free;
//   - the word's next letter flies to its next slot;
//   - any other letter (a later letter of the word, a later word's, a
//     spare) goes to the first free slot of the tray. The tray is the
//     round's bulbs: as many slots as the round has bulbs (bulbs.js
//     startBulbs, 3 and the player's spares), a letter in a slot turns its
//     bulb off, a slot freed turns it back on;
//   - after every move, and when a new word starts, a letter in the tray
//     that is the word's next one snaps into its slot, again and again
//     while one is there;
//   - a letter that needs a tray slot when the tray is full ends the
//     round: the word is 'stuck' (main.js ends the round through onNext,
//     as when the last bulb goes off; the words not finished are missed).
// A bolt under a plate above its own is covered and takes no tap; a plate
// falls once all its bolts are out. No hints, no robot letter, no reveal.
//
// This module is the pure part: the board maker (makeBoard, by the BOARD
// table, with the solver that checks every board it keeps can be won with
// the round's tray, in more than one way: solve), the geometry (covered,
// free), the word as the play screen keeps it (boardWord), and the
// transitions (startWord, tapBolt, spelled, roundEnds). No DOM, no storage
// and no module state; every transition returns new objects and never
// changes the ones it is given. A Django test runs it through node. The
// play screen: main.js PLAYS.screw (its taps, onBolt), the board's render
// (screwview.js), its motion (screwfx.js), its sounds (audio.js
// screwSound), the tray on the TV's plate (card.js), the robot's moments
// (character.js screwMoments) and the first-time demo (coach.js
// screwCoach).
//
// The board (state.round.board): { frame, rows, words, given, plates,
// bolts, cup, fallen, tray, snaps, ways, layers } in a box of BOARD units
// (not px; the render scales it). `plates`: [{ id, x, y, w, h, layer, tier,
// bolts }], bottom first, `layer` the stacking order (0 at the bottom),
// `tier` its height in the pile (one more than the highest plate under it
// that it overlaps; screwview.js tints by it) and `bolts` the ids of the
// bolts still holding it. `bolts`: { [id]: { id, letter, x, y, plate } },
// every bolt the board was made with, out or in: `letter` null for a plain
// bolt, (x, y) its centre and `plate` its plate's id. A bolt is in while
// its plate lists it. `cup`: the plain bolts out, in the order they went.
// `fallen`: the plates that fell, in order. `tray`: one entry per tray
// slot, the id of the letter bolt in it or null. `snaps`: the letters that
// snapped from the tray so far. `ways`: the solver's count of different
// plate-fall orders that win (up to BOARD.ways), `layers` the deepest pile.

import { stageRules } from './stage.js';
import { isBreak, ONE_ROW_MAX } from './layout.js';
import { BULBS } from './bulbs.js';

// The board's numbers (starting values the human tunes, DECISIONS
// 2026-12-18, BACKLOG B-248):
//   sites       where bolts can sit: a grid of `cols` columns, the first at
//               x, `dx` apart, and rows `dy` apart from dy / 2 down (one
//               bolt a site; at the bench's width, about 55 x 50 px apart,
//               so each bolt keeps its 48px tap area)
//   rows        the grid's rows: `tall` under a one-row rail, `short` for a
//               round with a word whose rail takes two rows (more than
//               layout.js ONE_ROW_MAX letters: the bench under it is
//               shorter)
//   corner      the robot's corner: the bottom `rows` rows of the first
//               `cols` columns hold no bolt and no plate (CLAUDE.md: at
//               rest nothing covers him)
//   radius      a bolt head's radius
//   inset       how far a plate's edge stands inside its cells' edges, so a
//               plate's edge is never nearer than (dx / 2 - inset.x,
//               dy / 2 - inset.y) to a bolt's centre: no edge crosses a
//               head (radius 5.5), and plates side by side show a gap
//   span        a plate's own bolts fill a box of at most `w` x `h` sites
//   perPlate    bolts holding one plate (one where nothing bigger fits)
//   reach       the chance a plate reaches one site past a side over the
//               bolts of plates under it (then more while too many are
//               free), its box then at most `w` x `h` sites
//   layers      the deepest pile of plates on a board (by its letters:
//               `by`, the most a board of up to that many bolts gets; a
//               board's pile is at least `least` deep, BACKLOG B-248's 3 to
//               5 layers); when no board passes in `tries`, one layer less
//               (the least then that many too), `min` at least
//   plain       plain bolts on a board: one per `per` letters, `min` to
//               `max`
//   spares      spare copies of the words' most common letters: 0 to `max`
//               at random (spareLetters)
//   maxFree     bolts free at the start, at most, and at most `freeShare`
//               of them (so a small board is a pile too)
//   shuffle     letters swapped with one up to `window` later in the order
//               the board was made in, each with `chance`, so the board is
//               no straight path (the solver keeps it winnable)
//   tries       boards drawn per layer count
//   ways        the solver counts winning plate-fall orders up to this
//   budget      the solver's states per board, at most (a board it can't
//               settle within them is drawn again)
//   words       a round's words: the most that fit (`most`, the round
//               size), down to `least`, `picks` picks of each count
//               (fitRound); a round where not even that many fit plays
//               classic (main.js)
//   demo        the first-time demo's round serves first a word with at
//               least `letters` letters to place (demoFirst), so the
//               demo's four taps leave the kid at least one (DECISIONS
//               2026-12-19)
export const BOARD = {
    sites: { cols: 6, x: 10, dx: 16, dy: 14.5 },
    rows: { tall: 5, short: 4 },
    corner: { cols: 2, rows: 2 },
    radius: 5.5,
    inset: { x: 0.9, y: 0.75 },
    span: { w: 4, h: 2 },
    reach: { chance: 0.5, w: 4, h: 3 },
    perPlate: { min: 2, max: 4 },
    layers: { by: [[12, 3], [20, 4], [Infinity, 5]], least: 3, min: 2 },
    plain: { per: 6, min: 2, max: 4 },
    spares: { max: 2 },
    maxFree: 12,
    freeShare: 0.7,
    shuffle: { window: 2, chance: 0.35 },
    tries: 200,
    ways: 10,
    budget: 6000,
    words: { most: 5, least: 2, picks: 3 },
    demo: { letters: 4 },
};

const S = BOARD.sites;
const DY = S.dy;
const cx = (c) => S.x + c * S.dx;
const cy = (r) => DY / 2 + r * DY;
const r2 = (v) => Math.round(v * 100) / 100;
const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

// The view of the board's box (units): its left edge and width (the sites
// and half a site past the outer ones, and a little air) and, per frame,
// its height. screwview.js fits it to the bench's width.
export const VIEW = { x0: 1.5, w: 97 };
export const heightOf = (rows) => rows * DY;

// Random numbers from a seed (mulberry32): the same seed, the same
// numbers. main.js draws a seed per round and hands `seeded(seed)` to
// makeBoard, so a board can be made again from its seed.
export function seeded(seed) {
    let a = Number.isFinite(seed) ? seed | 0 : 0;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffle(list, rand) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

// --- The round's letters ---

const wordsOf = (words) => (Array.isArray(words) ? words : []).map((w) => (typeof w === 'string' ? w : w && typeof w.word === 'string' ? w.word : ''));

// The board's frame for a round of `words`: 'short' when one of them takes
// two rail rows (more than layout.js ONE_ROW_MAX letters), else 'tall'.
export function frameOf(words) {
    return wordsOf(words).some((w) => w.length > ONE_ROW_MAX) ? 'short' : 'tall';
}

// Whether site (c, r) of a frame of `rows` rows is the robot's corner.
export function inCorner(c, r, rows) {
    return c < BOARD.corner.cols && r >= rows - BOARD.corner.rows;
}

// The sites a frame of `rows` rows has for bolts: every site out of the
// robot's corner, row by row.
export function sitesOf(rows) {
    const out = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < S.cols; c++) if (!inCorner(c, r, rows)) out.push({ c, r });
    }
    return out;
}

// The letters a round of `words` needs from the board, in the order the
// game asks for them: each word's letters, from its second when the
// stage gives the first (stage.js stageRules givenFirst), as { letter,
// word, slot }.
export function needOf(words, stage) {
    return needs(words, !!stageRules(stage).givenFirst);
}

// The same, with whether the first letters are given (`given`).
function needs(words, given) {
    const start = given ? 1 : 0;
    return wordsOf(words).flatMap((w, word) => w.split('').map((letter, slot) => ({ letter, word, slot })).slice(Math.min(start, w.length)));
}

// How many plain bolts a board with `letters` letters gets (BOARD.plain).
export function plainOf(letters) {
    const P = BOARD.plain;
    return Math.min(P.max, Math.max(P.min, Math.round(letters / P.per)));
}

// Whether a round of `words` fits on one board at its stage: its letters
// and BOARD.plain.min plain bolts on the sites of its frame.
export function fits(words, stage) {
    const rows = BOARD.rows[frameOf(words)];
    return wordsOf(words).length > 0 && needOf(words, stage).length + BOARD.plain.min <= sitesOf(rows).length;
}

// The words of a screw puzzle's round: `pick(n)` picks n words for it
// (main.js: round.js pickRound); the most words, from BOARD.words.most down
// to BOARD.words.least, that fit on one board (fits), BOARD.words.picks
// picks of each count; null when none fits (main.js then plays classic).
export function fitRound(pick, stage) {
    for (let n = BOARD.words.most; n >= BOARD.words.least; n--) {
        for (let k = 0; k < BOARD.words.picks; k++) {
            const words = pick(n);
            if (fits(words, stage)) return words;
        }
    }
    return null;
}

// The first-time demo's round (main.js startRound, BACKLOG B-248): its
// words with the first that has at least BOARD.demo.letters letters to
// place (needOf, at `stage`) moved to the front, the others in their order;
// with none, as they are (demoTaps then stops before the first word's last
// letter). A new array; null or junk as it came.
export function demoFirst(words, stage) {
    if (!Array.isArray(words)) return words;
    const k = words.findIndex((w) => needOf([w], stage).length >= BOARD.demo.letters);
    if (k <= 0) return [...words];
    return [words[k], ...words.slice(0, k), ...words.slice(k + 1)];
}

// The first-time demo's taps on its word (coach.js screwCoach taps them,
// after a plain bolt; makeBoard's demo board has them free), from the
// word's letters to place (`letters`): its first letter to its slot; then,
// when the letter after the next differs from the next, that one to the
// tray; then the next, which goes in and snaps the tray's letter in after
// it. No tap of the demo fills the word's last slot (DESIGN: a demo's tap
// never answers the word for the kid): the first letter only with 2 or
// more to place, the snap only with 4 or more (with 3, the demo stops with
// the letter in the tray, and the kid's tap of the next brings it in).
// { taps: the letters in the order tapped, placed: how many are in their
// slots after, tray: the letters left in the tray }.
export function demoTaps(letters) {
    const l = Array.isArray(letters) ? letters : [];
    if (l.length < 2) return { taps: [], placed: 0, tray: [] };
    if (l.length < 3 || l[1] === l[2]) return { taps: [l[0]], placed: 1, tray: [] };
    if (l.length < 4) return { taps: [l[0], l[2]], placed: 1, tray: [l[2]] };
    return { taps: [l[0], l[2], l[1]], placed: 3, tray: [] };
}

// `count` spare letters for `letters` (the round's letters): the most
// common ones first (ties at random), each once.
export function spareLetters(letters, count, rand = Math.random) {
    const tally = new Map();
    letters.forEach((l) => tally.set(l, (tally.get(l) || 0) + 1));
    const order = shuffle([...tally.keys()], rand).sort((a, b) => tally.get(b) - tally.get(a));
    return order.slice(0, Math.max(0, count));
}

// The layer count a board of `bolts` bolts starts with (BOARD.layers.by).
export function layersFor(bolts) {
    const row = BOARD.layers.by.find(([n]) => bolts <= n);
    return row ? row[1] : BOARD.layers.by[BOARD.layers.by.length - 1][1];
}

// --- Geometry ---

// A plate's box (units) from its cells: inset inside the cells' edges.
function boxOf(p) {
    return {
        x: r2(cx(p.c0) - S.dx / 2 + BOARD.inset.x),
        y: r2(p.r0 * DY + BOARD.inset.y),
        w: r2((p.c1 - p.c0 + 1) * S.dx - 2 * BOARD.inset.x),
        h: r2((p.r1 - p.r0 + 1) * DY - 2 * BOARD.inset.y),
    };
}

// Whether the point (x, y) is inside box `p` (on an edge counts).
const inside = (p, x, y) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h;

// Whether box `p` overlaps a bolt head at (x, y) at all (radius counted).
function touches(p, x, y) {
    const dx = Math.max(p.x - x, 0, x - (p.x + p.w));
    const dy = Math.max(p.y - y, 0, y - (p.y + p.h));
    return dx * dx + dy * dy < BOARD.radius * BOARD.radius;
}

// Whether a plate's edge crosses the bolt head at (x, y): the head is
// neither wholly inside the plate nor wholly out of it. Never on a board
// makeBoard made (BOARD.inset), and a test checks it.
export function crosses(p, x, y) {
    const R = BOARD.radius;
    const whole = x - R >= p.x && x + R <= p.x + p.w && y - R >= p.y && y + R <= p.y + p.h;
    return touches(p, x, y) && !whole;
}

function plateOf(board, id) {
    return board.plates.find((p) => p.id === id) || null;
}

function fell(board, plateId) {
    return Array.isArray(board.fallen) && board.fallen.includes(plateId);
}

// Whether bolt `id` is still on the board (its plate lists it).
export function isIn(board, id) {
    if (!board || !has(board.bolts, id)) return false;
    const plate = plateOf(board, board.bolts[id].plate);
    return !!plate && plate.bolts.includes(id);
}

// Whether bolt `boltId` is covered: a plate still on the board with a
// higher `layer` than its own plate's lies over its head. A covered bolt
// is drawn under that plate, seen through it, and takes no tap. An
// unknown id is not covered.
export function covered(board, boltId) {
    if (!board || !has(board.bolts, boltId)) return false;
    const bolt = board.bolts[boltId];
    const own = plateOf(board, bolt.plate);
    const layer = own ? own.layer : -Infinity;
    return board.plates.some((p) => p.id !== bolt.plate && p.layer > layer && !fell(board, p.id) && touches(p, bolt.x, bolt.y));
}

// The bolts still in and not covered, the ones a tap unscrews, in the
// board's order (row by row, left to right).
export function free(board) {
    if (!board || !board.bolts) return [];
    return Object.keys(board.bolts).filter((id) => isIn(board, id) && !covered(board, id));
}

// The board as one key: its bolt ids (fresh for every board).
export function boardKey(board) {
    return board && board.bolts ? Object.keys(board.bolts).join(',') : null;
}

// The tray slots free (the bulbs still lit).
export function trayLeft(board) {
    return board && Array.isArray(board.tray) ? board.tray.filter((t) => t === null).length : 0;
}

// --- The board maker ---

// The plates' shapes, [w, h] in sites: a plate's own bolts fill its
// box (so no other bolt sits in a gap of it), 1 to 4 of them.
const SHAPES = [[2, 1], [1, 2], [3, 1], [1, 3], [2, 2], [4, 1]];
const SIDES = ['l', 'r', 't', 'b'];

// A pile of plates over the sites of a frame of `rows` rows, holding
// `total` bolts, `layers` deep at most, at random: the `total` sites
// nearest the frame's middle get a bolt; they are cut into plates, row by
// row, each a box of BOARD.perPlate bolts where one fits (the bigger the
// likelier; one bolt where nothing else does); the plates are stacked in
// a random order; then plates reach one site row or column past a side
// over bolts of plates under them (BOARD.reach; the strip holds no bolt of
// a plate above and lies under no plate above, and the plate stays within
// BOARD.span), at random, then again while more than `maxFree` bolts are
// free; no pile deeper than `layers`. Each plate (bottom first): { c0, c1,
// r0, r1, tier, own: [bolt index] }; each bolt: { c, r, plate }. null when
// more than `maxFree` stay free.
function pile(rows, total, layers, rand, maxFree = Math.min(BOARD.maxFree, Math.floor(total * BOARD.freeShare))) {
    const key = (c, r) => `${c},${r}`;
    const mid = [(S.cols - 1) / 2, (rows - 1) / 2];
    const ranked = sitesOf(rows)
        .map((st) => ({ ...st, d: Math.hypot((st.c - mid[0]) * S.dx, (st.r - mid[1]) * DY) + rand() * S.dx * 0.4 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, total);
    const used = new Set(ranked.map((st) => key(st.c, st.r)));
    const claimed = new Set();
    const groups = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < S.cols; c++) {
            if (!used.has(key(c, r)) || claimed.has(key(c, r))) continue;
            const open = ([w, h]) => {
                for (let y = r; y < r + h; y++) {
                    for (let x = c; x < c + w; x++) if (!used.has(key(x, y)) || claimed.has(key(x, y))) return false;
                }
                return true;
            };
            const ok = SHAPES.filter(([w, h]) => w * h >= BOARD.perPlate.min && w * h <= BOARD.perPlate.max && w <= BOARD.span.w && h <= BOARD.span.h && open([w, h]));
            let shape = [1, 1];
            if (ok.length) {
                let x = rand() * ok.reduce((sum, [w, h]) => sum + w * h, 0);
                shape = ok[ok.length - 1];
                for (const sh of ok) {
                    x -= sh[0] * sh[1];
                    if (x <= 0) {
                        shape = sh;
                        break;
                    }
                }
            }
            const [w, h] = shape;
            const cells = [];
            for (let y = r; y < r + h; y++) {
                for (let x = c; x < c + w; x++) {
                    claimed.add(key(x, y));
                    cells.push([x, y]);
                }
            }
            groups.push({ c0: c, c1: c + w - 1, r0: r, r1: r + h - 1, cells });
        }
    }
    const plates = shuffle(groups, rand);
    const bolts = [];
    const at = new Map();
    plates.forEach((p, j) => {
        p.own = p.cells.map(([c, r]) => {
            at.set(key(c, r), bolts.length);
            bolts.push({ c, r, plate: j });
            return bolts.length - 1;
        });
    });
    const meets = (a, b) => a.c0 <= b.c1 && b.c0 <= a.c1 && a.r0 <= b.r1 && b.r0 <= a.r1;
    const tiers = () => {
        const out = [];
        plates.forEach((p, j) => {
            out.push(plates.slice(0, j).reduce((m, q, i) => (meets(p, q) ? Math.max(m, out[i] + 1) : m), 0));
        });
        return out;
    };
    const inBox = (p, c, r) => p.c0 <= c && c <= p.c1 && p.r0 <= r && r <= p.r1;
    const coveredNow = () => {
        const out = new Set();
        bolts.forEach((b, i) => {
            if (plates.some((p, j) => j > b.plate && inBox(p, b.c, b.r))) out.add(i);
        });
        return out;
    };
    // plate j reaches over side `side`: whether it did
    const reach = (j, side) => {
        const p = plates[j];
        const strip = side === 'l' || side === 'r'
            ? Array.from({ length: p.r1 - p.r0 + 1 }, (_, k) => [side === 'l' ? p.c0 - 1 : p.c1 + 1, p.r0 + k])
            : Array.from({ length: p.c1 - p.c0 + 1 }, (_, k) => [p.c0 + k, side === 't' ? p.r0 - 1 : p.r1 + 1]);
        let lower = 0;
        for (const [c, r] of strip) {
            if (c < 0 || r < 0 || c >= S.cols || r >= rows || inCorner(c, r, rows)) return false;
            if (plates.some((q, i) => i > j && inBox(q, c, r))) return false;
            if (at.has(key(c, r))) {
                if (bolts[at.get(key(c, r))].plate > j) return false;
                lower += 1;
            }
        }
        if (!lower) return false;
        const was = { c0: p.c0, c1: p.c1, r0: p.r0, r1: p.r1 };
        if (side === 'l') p.c0 -= 1;
        else if (side === 'r') p.c1 += 1;
        else if (side === 't') p.r0 -= 1;
        else p.r1 += 1;
        if (p.c1 - p.c0 + 1 > BOARD.reach.w || p.r1 - p.r0 + 1 > BOARD.reach.h || Math.max(...tiers()) >= layers) {
            Object.assign(p, was);
            return false;
        }
        return true;
    };
    for (const j of shuffle(plates.map((p, i) => i), rand)) {
        for (const side of shuffle(SIDES, rand)) if (rand() < BOARD.reach.chance) reach(j, side);
    }
    for (let pass = 0; bolts.length - coveredNow().size > maxFree && pass < 6; pass++) {
        let grew = false;
        for (const j of shuffle(plates.map((p, i) => i), rand)) {
            if (bolts.length - coveredNow().size <= maxFree) break;
            for (const side of shuffle(SIDES, rand)) {
                if (reach(j, side)) {
                    grew = true;
                    break;
                }
            }
        }
        if (!grew) break;
    }
    if (bolts.length - coveredNow().size > maxFree) return null;
    const t = tiers();
    return { rows, plates: plates.map((p, j) => ({ c0: p.c0, c1: p.c1, r0: p.r0, r1: p.r1, tier: t[j], own: p.own })), bolts };
}

// Per bolt of `pileOf`, the plates (indices) over it: laid after its own
// and over its site.
function coverOf(pileOf) {
    return pileOf.bolts.map((b) => pileOf.plates.map((p, j) => j)
        .filter((j) => j > b.plate && pileOf.plates[j].c0 <= b.c && b.c <= pileOf.plates[j].c1 && pileOf.plates[j].r0 <= b.r && b.r <= pileOf.plates[j].r1));
}

// A random order to take every bolt out, each free when its turn comes (no
// plate still on covers it; a plate stays while it holds a bolt).
function removal(pileOf, cover, rand) {
    const left = pileOf.plates.map((p) => p.own.length);
    const todo = pileOf.bolts.map((b, i) => i);
    const order = [];
    while (todo.length) {
        const ready = todo.filter((i) => cover[i].every((j) => left[j] === 0));
        if (!ready.length) return null;
        const i = ready[Math.floor(rand() * ready.length)];
        todo.splice(todo.indexOf(i), 1);
        order.push(i);
        left[pileOf.bolts[i].plate] -= 1;
    }
    return order;
}

// The letters on the pile's bolts (index -> letter, null for a plain
// bolt): along a removal order, the spares on its last bolts (never
// needed), `plain` plain bolts among the others (three times as likely on
// a plate over another bolt, where unscrewing one helps) and the round's
// letters in their order on the rest; then a few letters swapped with one
// a little later (BOARD.shuffle). For the first-time demo (`demo`), the
// order's first bolt is plain and the first three letters keep their
// place (coach.js screwCoach taps them).
function lettering(pileOf, need, spares, plain, rand, { demo = false, swap = true } = {}) {
    const cover = coverOf(pileOf);
    const order = removal(pileOf, cover, rand);
    if (!order) return null;
    const n = order.length;
    const labels = new Array(n).fill(null);
    const body = order.slice(0, n - spares.length);
    order.slice(n - spares.length).forEach((i, k) => {
        labels[i] = spares[k];
    });
    const covering = new Set(cover.flat());
    const plainAt = new Set(demo && body.length ? [body[0]] : []);
    const pool = body.filter((i) => !plainAt.has(i));
    while (plainAt.size < plain && pool.length) {
        const weights = pool.map((i) => (covering.has(pileOf.bolts[i].plate) ? 3 : 1));
        let x = rand() * weights.reduce((a, b) => a + b, 0);
        let k = 0;
        while (k < pool.length - 1 && x >= weights[k]) {
            x -= weights[k];
            k += 1;
        }
        plainAt.add(pool[k]);
        pool.splice(k, 1);
    }
    const slots = body.filter((i) => !plainAt.has(i));
    const letters = need.map((x) => x.letter);
    const keep = demo ? 3 : 0;
    for (let k = keep; swap && k < letters.length - 1; k++) {
        if (rand() >= BOARD.shuffle.chance) continue;
        const j = Math.min(letters.length - 1, k + 1 + Math.floor(rand() * BOARD.shuffle.window));
        [letters[k], letters[j]] = [letters[j], letters[k]];
    }
    slots.forEach((i, k) => {
        labels[i] = letters[k];
    });
    return { labels, order };
}

// How deep a pile's plates go (its deepest pile: the top tier and one).
const depthOf = (pileOf) => pileOf.plates.reduce((m, p) => Math.max(m, p.tier + 1), 0);

// The board object of a pile and its letters: plates bottom first (`p0`),
// bolts row by row, left to right (`b0` first), the tray `traySize` slots,
// all free.
function boardOf(pileOf, labels, meta, traySize) {
    const boltOrder = pileOf.bolts.map((b, i) => i).sort((a, b) => pileOf.bolts[a].r - pileOf.bolts[b].r || pileOf.bolts[a].c - pileOf.bolts[b].c);
    const ids = new Map(boltOrder.map((i, k) => [i, `b${k}`]));
    const plateId = (j) => `p${j}`;
    const bolts = {};
    for (const i of boltOrder) {
        const b = pileOf.bolts[i];
        const id = ids.get(i);
        bolts[id] = { id, letter: labels[i], x: cx(b.c), y: cy(b.r), plate: plateId(b.plate) };
    }
    const plates = pileOf.plates.map((p, j) => ({
        id: plateId(j),
        ...boxOf(p),
        layer: j,
        tier: p.tier,
        bolts: boltOrder.filter((i) => pileOf.bolts[i].plate === j).map((i) => ids.get(i)),
    }));
    return {
        ...meta,
        rows: pileOf.rows,
        plates,
        bolts,
        cup: [],
        fallen: [],
        tray: new Array(traySize).fill(null),
        snaps: 0,
        layers: depthOf(pileOf),
    };
}

// The first-time demo's bolts on a board made for it (coach.js
// screwCoach): a free plain bolt, and each letter the demo taps on the
// first word (demoTaps) on a free bolt. Whether the board has them.
function demoReady(board, need) {
    const open = free(board).map((id) => board.bolts[id]);
    if (!open.some((b) => b.letter === null)) return false;
    const use = demoTaps(need.filter((x) => x.word === 0).map((x) => x.letter)).taps;
    const left = open.filter((b) => b.letter !== null).map((b) => b.letter);
    return use.every((l) => {
        const k = left.indexOf(l);
        if (k === -1) return false;
        left.splice(k, 1);
        return true;
    });
}

// A round's board (BACKLOG B-248): `words` the round's words in the order
// the game serves them (strings or { word }), `stage` the round's stage
// (stage.js stageRules: on stage 1 each word's first letter is given and
// has no bolt), `rand` (default Math.random) the random numbers, so the
// same `rand` makes the same board. Options: `tray` the round's tray slots
// (its bulbs, default bulbs.js BULBS), `demo` a board for the first-time
// demo (demoReady), `newId` the bolt ids (default b0, b1, ...). Its bolts:
// every letter the words need (needOf), BOARD.plain plain bolts and 0 to
// BOARD.spares.max spare copies of their most common letters (no letter
// that is in none of the words). Boards are drawn (pile, lettering) until
// one passes: at most BOARD.maxFree bolts free at the start, and the
// solver wins it with the round's tray in at least 2 ways (different
// plate-fall orders; it counts up to BOARD.ways); BOARD.tries at most,
// then one layer less (BOARD.layers.min at least), then the first board
// the solver wins at all, then the board drawn with no letters swapped
// (always won: taking its bolts in the order it was made spells the
// round). A board passes only with a pile BOARD.layers.least deep (or as
// deep as the layers it was drawn for, when fewer). The board says how
// many ways (`ways`), its deepest pile (`layers`) and how many boards
// were drawn (`tries`). null for a round that does not fit (fits).
export function makeBoard(words, stage, rand = Math.random, { tray = BULBS, demo = false, newId = null } = {}) {
    const list = wordsOf(words);
    if (!fits(list, stage)) return null;
    const traySize = Number.isInteger(tray) && tray > 0 ? tray : BULBS;
    const frame = frameOf(list);
    const rows = BOARD.rows[frame];
    const need = needOf(list, stage);
    const sites = sitesOf(rows).length;
    const plain = Math.min(plainOf(need.length), sites - need.length);
    const spareCount = Math.min(Math.floor(rand() * (BOARD.spares.max + 1)), sites - need.length - plain);
    const spares = spareLetters(need.map((x) => x.letter), spareCount, rand);
    const total = need.length + plain + spares.length;
    const meta = { frame, words: list, given: !!stageRules(stage).givenFirst };
    let tries = 0;
    let fallback = null;
    const kept = (board, ways) => rekey({ ...board, ways, tries }, newId);
    for (let layers = layersFor(total); layers >= BOARD.layers.min; layers--) {
        for (let t = 0; t < BOARD.tries; t++) {
            tries += 1;
            const p = pile(rows, total, layers, rand);
            if (!p || depthOf(p) < Math.min(layers, BOARD.layers.least)) continue;
            const lettered = lettering(p, need, spares, plain, rand, { demo });
            if (!lettered) continue;
            const board = boardOf(p, lettered.labels, meta, traySize);
            if (demo && !demoReady(board, need)) continue;
            const { ways } = solve(board, traySize);
            if (ways >= 1 && demo && !demoWins(board, need, traySize)) continue;
            if (ways >= 2) return kept(board, ways);
            if (ways >= 1 && !fallback) fallback = { board, ways };
        }
    }
    if (fallback) return kept(fallback.board, fallback.ways);
    // the board in the order it was made, no letters swapped: always won
    // (taking its bolts in that order spells the round)
    for (let t = 0; t < 1000; t++) {
        tries += 1;
        const p = pile(rows, total, rows * S.cols, rand, Infinity);
        if (!p) continue;
        const lettered = lettering(p, need, spares, plain, rand, { demo, swap: false });
        if (!lettered) continue;
        const board = boardOf(p, lettered.labels, meta, traySize);
        if (t < 500 && demo && !demoReady(board, need)) continue;
        return kept(board, Math.max(1, solve(board, traySize).ways));
    }
    return null;
}

// Whether the board still wins after the first-time demo's taps (coach.js
// screwCoach: a plain bolt, then demoTaps' letters, with the letter it
// leaves in the tray, if any, still there).
function demoWins(board, need, traySize) {
    const plan = demoTaps(need.filter((x) => x.word === 0).map((x) => x.letter));
    const open = free(board);
    const take = [];
    const plain = open.find((id) => board.bolts[id].letter === null);
    if (plain) take.push(plain);
    plan.taps.forEach((l) => {
        const id = open.find((x) => board.bolts[x].letter === l && !take.includes(x));
        if (id) take.push(id);
    });
    return solve(board, traySize, { out: take, placed: plan.placed, tray: plan.tray }).ways >= 1;
}

// `board` with every bolt id replaced by a fresh one from `newId()`, in the
// board's order (none: as it is).
function rekey(board, newId) {
    if (!newId) return board;
    const ids = new Map(Object.keys(board.bolts).map((id) => [id, newId()]));
    const bolts = {};
    for (const [old, id] of ids) bolts[id] = { ...board.bolts[old], id };
    return {
        ...board,
        plates: board.plates.map((p) => ({ ...p, bolts: p.bolts.map((b) => ids.get(b)) })),
        bolts,
        cup: board.cup.map((b) => ids.get(b)),
        tray: board.tray.map((b) => (b === null ? null : ids.get(b))),
    };
}

// --- The solver ---

// Whether the board can be won with a tray of `traySize` slots, and in how
// many ways: the number of different orders the plates fall in over the
// runs that spell every word (BACKLOG B-248), up to BOARD.ways. A search
// over the kid's taps by the game's rules (a plain bolt to the cup, the
// next letter to its slot, any other letter to the tray while it has room,
// a tray letter that is the next one snapping in), remembered per board
// state (the bolts out and the letters in the tray); a letter is sent to
// the tray only when its plate lies over another bolt still in (sending
// any other can't help: the count is of the runs that need no such waste).
// `start`: { out, placed, tray } bolts already out, letters already placed
// and letters in the tray (the first-time demo's). { ways, states }; ways
// 0 when it can't be won, or when the search takes more than BOARD.budget
// states.
export function solve(board, traySize = BULBS, start = {}) {
    const ids = Object.keys(board.bolts);
    const n = ids.length;
    if (n > 30) return { ways: 0, states: 0 };
    const index = new Map(ids.map((id, i) => [id, i]));
    const plates = board.plates;
    const pIndex = new Map(plates.map((p, j) => [p.id, j]));
    const own = ids.map((id) => pIndex.get(board.bolts[id].plate));
    const plateMask = plates.map((p, j) => ids.reduce((m, id, i) => (own[i] === j ? m | (1 << i) : m), 0));
    const over = ids.map((id, i) => plates.map((p, j) => j).filter((j) => j !== own[i] && plates[j].layer > plates[own[i]].layer
        && touches(plates[j], board.bolts[id].x, board.bolts[id].y)));
    const under = plates.map((p, j) => ids.reduce((m, id, i) => (over[i].includes(j) ? m | (1 << i) : m), 0));
    const letters = ids.map((id) => board.bolts[id].letter);
    const need = needs(board.words, !!board.given).map((x) => x.letter);
    const L = need.length;
    const T = traySize;
    const cap = BOARD.ways;
    const memo = new Map();
    let states = 0;
    const ABORT = {};
    const fallenBy = (mask, i) => ((mask & plateMask[own[i]]) === plateMask[own[i]] ? `${own[i]},` : '');
    const snap = (tray, k) => {
        let t = tray;
        let at = k;
        while (at < L) {
            const s = t.indexOf(need[at]);
            if (s === -1) break;
            t = t.slice(0, s) + t.slice(s + 1);
            at += 1;
        }
        return [t, at];
    };
    const dfs = (mask, tray, k) => {
        if (k >= L) return [''];
        const key = `${mask}|${tray}`;
        const hit = memo.get(key);
        if (hit) return hit;
        states += 1;
        if (states > BOARD.budget) throw ABORT;
        const place = [];
        const plain = [];
        const toTray = [];
        for (let i = 0; i < n; i++) {
            const bit = 1 << i;
            if (mask & bit) continue;
            if (!over[i].every((j) => (mask & plateMask[j]) === plateMask[j])) continue;
            if (letters[i] === null) plain.push(i);
            else if (letters[i] === need[k]) place.push(i);
            else if (tray.length < T && (under[own[i]] & ~mask) !== 0) toTray.push(i);
        }
        const out = new Set();
        const tryMove = (i, kind) => {
            const m2 = mask | (1 << i);
            let t2 = tray;
            let k2 = k;
            if (kind === 'place') k2 += 1;
            else if (kind === 'tray') t2 = [...tray, letters[i]].sort().join('');
            [t2, k2] = snap(t2, k2);
            const fellNow = fallenBy(m2, i);
            for (const s of dfs(m2, t2, k2)) {
                out.add(fellNow + s);
                if (out.size >= cap) return true;
            }
            return false;
        };
        let full = false;
        for (const i of place) if (!full) full = tryMove(i, 'place');
        for (const i of plain) if (!full) full = tryMove(i, 'plain');
        for (const i of toTray) if (!full) full = tryMove(i, 'tray');
        const res = [...out];
        memo.set(key, res);
        return res;
    };
    let mask = 0;
    (start.out || []).forEach((id) => {
        if (index.has(id)) mask |= 1 << index.get(id);
    });
    try {
        const held = Array.isArray(start.tray) ? [...start.tray].sort().join('') : '';
        const ways = dfs(mask, held, Math.min(L, start.placed || 0)).length;
        return { ways, states };
    } catch (e) {
        if (e === ABORT) return { ways: 0, states };
        throw e;
    }
}

// --- The word ---

// A word of the board as the play screen keeps it (state.current):
// classic's shape where the shared code reads it (round.js makeWord: word,
// image, audio, break, tray, placed, status, rightAtCheck, justPulled,
// filledOnce, boosts, misses), marked `screw`. `tray` holds only the
// blocks in slots (all `used`; there is no bench), `placed` one slot per
// letter; a letter bolt that comes off the board into a slot is a locked
// block of the bolt's id. On a stage with givenFirst the first letter
// starts in its slot, locked, a block marked `given` with no bolt (its id
// from `newId()`). `misses`: the letters sent to the tray while this word
// is the one on the TV that count against it (gears.js isClean: a word
// with none is clean, its sticker), `trays` all of them (the first-time
// demo's first is free: newgame.js freeMiss); `stuck` the bolt whose
// letter found the tray full (status 'stuck').
export function boardWord(entry, stage, newId) {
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
        trays: 0,
        stuck: null,
        screw: true,
    };
}

// --- The transitions ---

// The next slot to fill (the first empty one), or -1.
const nextSlot = (current) => (Array.isArray(current.placed) ? current.placed.findIndex((p) => !p) : -1);

// Whether every slot holds its letter: the word is spelled (main.js then
// settles it as correct). In this game a slot only ever takes the right
// letter.
export function spelled(current) {
    return !!current && Array.isArray(current.placed) && current.placed.length > 0 && current.placed.every(Boolean);
}

// Whether the word still takes taps: in play and not yet spelled.
const playing = (current) => !!current && !!current.screw && current.status === 'playing' && !spelled(current);

// `board` with bolt `id` out of its plate; the plate falls (joins
// `fallen`) when it holds no bolt any more.
function unscrew(board, id) {
    const plateId = board.bolts[id].plate;
    const plates = board.plates.map((p) => (p.id === plateId ? { ...p, bolts: p.bolts.filter((b) => b !== id) } : p));
    const empty = plates.find((p) => p.id === plateId).bolts.length === 0;
    return { ...board, plates, fallen: empty && !fell(board, plateId) ? [...board.fallen, plateId] : board.fallen };
}

// `current` with letter `letter` (bolt `id`) in its next slot, a locked
// block of that id.
function fill(current, id, letter) {
    const index = nextSlot(current);
    const placed = [...current.placed];
    placed[index] = { letter, tileId: id, locked: true };
    const filledOnce = placed.map((p, i) => i === index || !!(Array.isArray(current.filledOnce) && current.filledOnce[i]));
    return { ...current, placed, tray: [...current.tray, { id, letter, used: true }], filledOnce, justPulled: false };
}

// The tray's letters that are the word's next ones snap into their slots,
// one after the other, while there is one (the first tray slot holding the
// letter each time). { board, current, snapped: [bolt ids, in order] }.
function snapAll(board, current) {
    let b = board;
    let c = current;
    const snapped = [];
    for (;;) {
        const index = nextSlot(c);
        if (index === -1) break;
        const s = b.tray.findIndex((id) => id !== null && b.bolts[id].letter === c.word[index]);
        if (s === -1) break;
        const id = b.tray[s];
        const tray = [...b.tray];
        tray[s] = null;
        b = { ...b, tray, snaps: (b.snaps || 0) + 1 };
        c = fill(c, id, b.bolts[id].letter);
        snapped.push(id);
    }
    return { board: b, current: c, snapped };
}

// A new word on the board (main.js, right after it starts): the tray's
// letters that are its first ones snap in (snapAll). The same objects
// when nothing snaps.
export function startWord(board, current) {
    if (!board || !current || !current.screw || current.status !== 'playing') return { board, current, snapped: [] };
    return snapAll(board, current);
}

// A tap on bolt `boltId` (BACKLOG B-248): { kind, board, current, snapped },
// new objects (the same ones when nothing changes) and the tray letters
// that snapped after it, in order.
//   'none'     the word is not in play (answered, stuck or spelled) or the
//              bolt is not on the board: nothing changes
//   'covered'  a plate above covers it: nothing changes
//   'plain'    a plain bolt: it goes to the cup
//   'letter'   the word's next letter (any bolt of it): it leaves the
//              board for the next slot
//   'tray'     any other letter: it leaves the board for the first free
//              tray slot (its bulb goes off); the word's `trays` one more,
//              and its `misses` too unless `free` (the first-time demo's
//              first, newgame.js freeMiss)
//   'stuck'    any other letter with the tray full: it stays on the board,
//              the word is 'stuck' (`stuck` the bolt) and the round ends
//              (roundEnds)
// After a bolt leaves, a plate with no bolt left falls (`fallen`), and the
// tray's letters that are now the next ones snap in (snapAll).
export function tapBolt(board, current, boltId, { free: costless = false } = {}) {
    const none = { kind: 'none', board, current, snapped: [] };
    if (!playing(current) || !board || !isIn(board, boltId)) return none;
    if (covered(board, boltId)) return { ...none, kind: 'covered' };
    const bolt = board.bolts[boltId];
    if (bolt.letter === null) {
        const out = unscrew(board, boltId);
        const snapped = snapAll({ ...out, cup: [...out.cup, boltId] }, current);
        return { kind: 'plain', ...snapped };
    }
    if (bolt.letter === current.word[nextSlot(current)]) {
        return { kind: 'letter', ...snapAll(unscrew(board, boltId), fill(current, boltId, bolt.letter)) };
    }
    const slot = board.tray.indexOf(null);
    if (slot === -1) return { kind: 'stuck', board, current: { ...current, status: 'stuck', stuck: boltId }, snapped: [] };
    const tray = [...board.tray];
    tray[slot] = boltId;
    const word = { ...current, trays: (current.trays || 0) + 1, misses: (current.misses || 0) + (costless ? 0 : 1) };
    return { kind: 'tray', ...snapAll({ ...unscrew(board, boltId), tray }, word) };
}

// Whether the round ends after the word on screen (main.js onNext, in
// place of bulbs.js roundOver: in this game the bulbs are the tray, and
// a full tray only ends the round when a letter finds no slot): the word
// is stuck, or it is the round's last.
export function roundEnds(current, index, size) {
    return (!!current && current.status === 'stuck') || index >= size - 1;
}
