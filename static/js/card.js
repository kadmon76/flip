// card.js — renders the play screen from state: the picture on the TV
// screen, the round's bulbs (BACKLOG B-231; in the screw puzzle its tray,
// B-248) and split-flap counter on the brass plate, the slots on the rail (#letter-boxes) and the letter blocks on the bench
// (#letter-tray). Tile elements are keyed by tile id and kept alive
// across renders: they are moved between their bench spot and the slots,
// never recreated, so a re-render can't destroy a tile that is mid-drag.

import { makeDraggable, destroyDraggable, setDragEnabled, isLocked } from './drag.js';
import { slotLayout, blockLayout } from './layout.js';
import { BULBS } from './bulbs.js';

const $ = (id) => document.getElementById(id);

// DOM cache keyed by tile id. This mirrors state.current.tray; it is not
// game state and is rebuilt from state on every render.
const tiles = new Map();

export function renderCard(state) {
    // (merge sorting's waiting turn, BACKLOG B-265, has no word: the TV is
    // off, the plate shows the bulbs and the counter)
    const turn = !!state.current.merge;
    if (state.screen !== 'play' || (!state.current.word && !turn)) {
        if (!state.current.word) removeStaleTiles([]);
        return;
    }
    const { current, lives, round } = state;

    renderImage(current);
    if (current.screw && round.board) renderTray(round.board);
    else renderHearts(lives, round.bulbs);
    renderCounter(round, turn);
    // A runner word of gates mode (BACKLOG B-239, `current.row` and no
    // `letters`) shows no slots until it is answered (its gate passed, or
    // revealed): their count would give the word's length away. Then they
    // open with its letters in them. A letters word (BACKLOG B-261,
    // `current.letters`) shows them from the start, as classic does: the kid
    // spells it. A sorting word (BACKLOG B-257, `current.sort`) shows none
    // at all: its card lies on the rail (sortview.js); nor does a merge word
    // (BACKLOG B-265, `current.merge`): its cards lie on the board
    // (mergeview.js).
    const slots = current.sort || current.merge || (current.row && !current.letters && !current.placed.every(Boolean)) ? [] : current.placed;
    renderBoxes(slots.length, slots.length ? current.break : null);
    // The given letter's block (easy, BACKLOG B-204; round.js makeWord)
    // starts in its slot and has no spot on the bench.
    const bench = current.tray.filter((t) => !t.given);
    const spots = renderSpots(bench.length);

    removeStaleTiles(current.tray);
    // A block the clean-up boost took away (`gone`, BACKLOG B-219, boost.js
    // cleanUp) keeps its element until the word ends, hidden where it was
    // (class `gone`, game.css: out of the layout, no taps) and never moved
    // or dragged again; feedback.js puffs it away.
    const gone = new Set();
    current.tray.forEach((t) => {
        if (!tiles.has(t.id)) tiles.set(t.id, createTile(t));
        tiles.get(t.id).classList.toggle('gone', !!t.gone);
        if (t.gone) gone.add(t.id);
    });

    // Placed tiles live inside their box, upright; a locked one (class
    // `locked`: the riveted brass look in game.css, BACKLOG B-211) cannot
    // be moved… On the screw puzzle (BACKLOG B-248, `current.screw`) every
    // letter in a slot is locked, as nothing there moves a letter once it
    // is in, but only the given letter wears the brass look: the letters
    // from its bolts and its tray look like placed blocks. So do a runner
    // word's letters, which its gate put there (BACKLOG B-239), but his
    // letter (`hint`); and a letters word's caught letters (BACKLOG B-261),
    // but its given first letter on stage 1, brass as in classic. A letters
    // word's next empty slot, while the word plays, wears an amber ring
    // (`is-next`, game.css: pulsing on the dome's 1.2s), so the kid sees
    // which letter comes next.
    const boxes = $('letter-boxes').children;
    const locked = new Set();
    const given = new Set(current.tray.filter((t) => t.given).map((t) => t.id));
    const next = nextSlotOf(current);
    slots.forEach((slot, i) => {
        const brass = isLocked(slot) && (!(current.screw || current.row) || !!slot.hint || given.has(slot.tileId));
        boxes[i].classList.toggle('filled', !!slot);
        boxes[i].classList.toggle('locked', brass);
        boxes[i].classList.toggle('is-next', i === next);
        if (isLocked(slot)) locked.add(slot.tileId);
        if (slot) mount(tiles.get(slot.tileId), boxes[i], 0);
    });

    // …unused tiles lie on the bench, each in its own spot (tray order),
    // tilted as the layout says. A used tile leaves its spot empty, so the
    // other blocks never shuffle and a returned block lands where it was;
    // so does a gone one.
    const spotEls = $('letter-tray').children;
    bench.forEach((t, i) => {
        if (!t.used && !t.gone) mount(tiles.get(t.id), spotEls[i], spots[i].rot);
    });

    // Nothing drags on the screw puzzle: its letters come from its bolts;
    // nor on the runner (BACKLOG B-239): its letters come from its gate.
    // (A sorting word, BACKLOG B-257, has no blocks: its card drags,
    // sortview.js.)
    const play = current.status === 'playing' || current.status === 'wrong';
    setDragEnabled(play && !current.screw && !current.row, new Set([...locked, ...gone]));
}

// The slot a letters word's next letter goes into (BACKLOG B-261): its
// first empty slot while the word plays (status 'playing' or 'wrong'), else
// -1; -1 on every other word.
export function nextSlotOf(current) {
    if (!current || current.letters !== true || !Array.isArray(current.placed)) return -1;
    if (current.status !== 'playing' && current.status !== 'wrong') return -1;
    return current.placed.findIndex((p) => !p);
}

// No alt text: it would be English on screen if the picture failed to
// load (DESIGN "Words on screen"), and the picture is the question itself.
// The picture loads as the word starts, also while the TV holds it back:
// a sorting word's card waits with the TV off (BACKLOG B-257, `held`:
// the picture would give the answer away), class `tv-off` on the TV's
// screen (game.css: the lab picture's own dark screen shows), until the
// word is answered and tv.js tunes in to it; so does merge sorting's
// waiting turn (BACKLOG B-265), with no word and no picture yet (the one
// before stays, unseen).
function renderImage(current) {
    const img = $('play-image');
    if (current.image && img.getAttribute('src') !== current.image) img.src = current.image;
    img.alt = '';
    const tv = img.parentElement;
    if (tv && tv.classList) tv.classList.toggle('tv-off', !!current.held);
}

// The round's bulbs (BACKLOG B-231, bulbs.js): one per bulb the round
// started with (`count`, round.bulbs: 3 and the player's spares, up to
// 5), lit while `lives` (the ones still lit) reaches them, from the left.
// The spans are a DOM cache, made or removed only when the count changes
// (a new round), so a bulb feedback.js is flickering is never replaced;
// `data-count` lets game.css fit 4 or 5 on the plate.
function renderHearts(lives, count) {
    const row = $('tv-bulbs');
    if (!row) return;
    const n = Number.isInteger(count) && count > 0 ? count : Math.max(BULBS, Number.isInteger(lives) ? lives : 0);
    while (row.children.length > n) row.lastElementChild.remove();
    while (row.children.length < n) row.appendChild(document.createElement('span'));
    row.dataset.count = String(n);
    row.classList.remove('is-tray');
    Array.from(row.children).forEach((heart, i) => {
        heart.classList.toggle('lost', i >= lives);
        heart.classList.remove('last-free');
        heart.querySelectorAll('.tray-letter').forEach((el) => el.remove());
    });
}

// The screw puzzle's tray (BACKLOG B-248): the round's bulbs are its slots
// (board.tray, one per bulb, as many as the round started with). A slot
// holding a letter is a dark bulb with the letter on it (a cream disc,
// keyed by its bolt id: screwfx.js flies it in and out), a free one a lit
// bulb; while one slot is left it pulses gently (`last-free`, game.css).
// The discs are a DOM cache, made and removed as the tray's slots fill and
// free.
function renderTray(board) {
    const row = $('tv-bulbs');
    if (!row) return;
    const n = board.tray.length;
    while (row.children.length > n) row.lastElementChild.remove();
    while (row.children.length < n) row.appendChild(document.createElement('span'));
    row.dataset.count = String(n);
    row.classList.add('is-tray');
    const left = board.tray.filter((id) => id === null).length;
    Array.from(row.children).forEach((bulb, i) => {
        const id = board.tray[i];
        bulb.classList.toggle('lost', id !== null);
        bulb.classList.toggle('last-free', id === null && left === 1);
        let disc = bulb.querySelector(':scope > .tray-letter');
        if (disc && disc.dataset.bolt !== id) {
            disc.remove();
            disc = null;
        }
        if (id === null || disc) return;
        disc = document.createElement('i');
        disc.className = 'tray-letter';
        disc.dataset.bolt = id;
        disc.textContent = board.bolts[id].letter;
        bulb.appendChild(disc);
    });
}

// Split-flap counter "2 / 5": one flap per character ("2", "/", "5").
// The flaps are rebuilt only when the text changes. In a merge round
// (`answered`, BACKLOG B-265) it counts the words answered so far
// (round.index), "0/5" before the first.
function renderCounter(round, answered = false) {
    const el = $('word-counter');
    const n = answered ? round.index : round.index + 1;
    const text = `${n}/${round.size}`;
    el.setAttribute('aria-label', `${n} / ${round.size}`);
    if (el.textContent === text) return;
    el.innerHTML = '';
    for (const ch of text) {
        const flap = document.createElement('span');
        flap.className = ch === '/' ? 'flap flap-slash' : 'flap';
        flap.textContent = ch;
        el.appendChild(flap);
    }
}

// The slots on the rail (layout.js slotLayout; BACKLOG B-213): their
// size, the letter's size in them, how far a placed letter's tap area
// reaches past its slot (game.css, from --hit-x / --hit-y), each slot's
// place in the rail's grid (two grid columns per slot of the longest
// row, so every row is centred) and the brass joint of a word in two
// rows. Sizes depend on the rail width, so this runs on every render
// (main.js also re-renders on resize); the slots themselves are rebuilt
// only when the letter count changes.
function renderBoxes(count, brk) {
    const container = $('letter-boxes');
    const { size, gap, pad, font, hit, cols, cells, joints } = slotLayout(count, container.clientWidth, brk);
    container.style.setProperty('--slot-size', `${size}px`);
    container.style.setProperty('--slot-gap', `${gap}px`);
    container.style.setProperty('--rail-pad', `${pad}px`);
    container.style.setProperty('--slot-font', `${font}px`);
    container.style.setProperty('--hit-x', `${hit.x}px`);
    container.style.setProperty('--hit-y', `${hit.y}px`);
    container.style.setProperty('--cols', 2 * cols);
    if (container.children.length !== count) {
        container.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const box = document.createElement('div');
            box.className = 'letter-box';
            container.appendChild(box);
        }
    }
    cells.forEach(({ row, col }, i) => {
        const box = container.children[i];
        box.style.gridRow = String(row);
        box.style.gridColumn = `${col} / span 2`;
        renderJoint(box, joints.filter((j) => j.at === i).map((j) => j.side));
    });
}

// The brass joint of a word in two rows (BACKLOG B-213): one half at the
// end of the first row, one at the start of the second, showing it is one
// word in two chunks. Each half is a `.rail-joint` span with class `end`
// or `start` inside its slot, after the letter block (feedback.js reads
// a filled slot's block as its first child); its look is game.css
// `.rail-joint`, provisional and kept in that one rule set so it can be
// restyled or replaced. `sides` are the halves slot `box` has; the spans
// are a DOM cache, added and removed to match on every render.
function renderJoint(box, sides) {
    box.querySelectorAll('.rail-joint').forEach((el) => {
        if (!sides.includes(el.dataset.side)) el.remove();
    });
    sides.forEach((side) => {
        if (box.querySelector(`.rail-joint[data-side="${side}"]`)) return;
        const el = document.createElement('span');
        el.className = `rail-joint ${side}`;
        el.dataset.side = side;
        el.setAttribute('aria-hidden', 'true');
        box.appendChild(el);
    });
}

// One empty spot per tray tile on the bench, positioned from layout.js.
// The spots are a DOM cache: rebuilt when the tile count changes and
// repositioned on every render (the bench width can change on resize).
// Returns the layout so the caller can tilt each block.
function renderSpots(count) {
    const tray = $('letter-tray');
    const { size, spots, height } = blockLayout(count, tray.clientWidth);
    tray.style.setProperty('--block-size', `${size}px`);
    tray.style.height = `${height}px`;
    if (tray.children.length !== count) {
        // Old tiles still in a spot are re-mounted (or removed) below.
        tray.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const spot = document.createElement('div');
            spot.className = 'block-spot';
            tray.appendChild(spot);
        }
    }
    spots.forEach((s, i) => {
        tray.children[i].style.left = `${s.x}px`;
        tray.children[i].style.top = `${s.y}px`;
    });
    return spots;
}

function createTile(t) {
    const el = document.createElement('div');
    el.className = 'draggable-letter';
    el.textContent = t.letter;
    el.dataset.tileId = t.id;
    makeDraggable(el);
    return el;
}

function removeStaleTiles(tray) {
    const live = new Set(tray.map((t) => t.id));
    for (const [id, el] of tiles) {
        if (live.has(id)) continue;
        destroyDraggable(el);
        el.remove();
        tiles.delete(id);
    }
}

// Put `el` as the first child of `parent` (a slot or a bench spot), tilted
// by `rot` degrees; reset the drag transform whenever it actually moves.
// GSAP owns the tile's transform, so the tilt goes through it as well.
function mount(el, parent, rot = 0) {
    if (el.parentNode === parent) return;
    parent.insertBefore(el, parent.firstChild);
    gsap.set(el, { x: 0, y: 0, rotation: rot });
}
