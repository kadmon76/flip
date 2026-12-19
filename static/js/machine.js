// machine.js — the theme's machine and the parts the bosses win for it
// (BACKLOG B-249, PROGRESSION.md "Bosses"): each stage's boss guards one
// part, and the part goes into its own socket of the theme's machine.
// The six parts (the Parade Organ's, for every theme until each theme's
// machine is designed, M9; DECISIONS 2026-12-19): stage 1 a motor, 2 a
// drum, 3 bellows, 4 organ pipes, 5 a horn, long a big bulb. The machine
// is a still placeholder until M9's machines: a parade organ's cabinet
// on two wheels, a teal body with brass trim, a cream crest, a row of
// lamps, two cogs, and six sockets (the bulb's in the crest, the pipes and
// the horn above, the motor, the drum and the bellows below). A socket
// with its part shows the part in place; an empty one shows the part's
// outline, dashed and dim. It stays still and silent while a socket is
// empty; with all six in it is whole: its lamps lit and its bulb aglow,
// and as its last part clicks in it powers on once (machinefx.js).
//
// Everything is drawn in code (inline SVG, lit from the upper left, in
// the palette: game.css colours it from classes, no inline colours; DESIGN
// "The layer model", its exception for the parts and the machine), a new
// scene object until M9's machines replace it.
//
// The pure part (no DOM, no storage, no module state; a Django test runs
// it through node): PARTS and partOf (a stage's part), filledOf, socketsOf,
// isWhole and isLit (which sockets hold their part, from progress.js's
// `bosses` through its stations: a stage's part is in once its boss is
// beaten; "whole" only with all six), MACHINE (the drawing's numbers and
// the moment's, starting values), momentMs, machineSounds, POWER_MOVES and
// the markup (partMarkup, machineMarkup: strings). The DOM part: partIcon
// (a part on its own, for the thief's claw's flight, the console's window,
// the stage map's beaten station), machineEl (the machine, made once per
// host) and setMachine (its sockets and lamps from a socketsOf list,
// updated in place); bossview.js (the boss's win card), stagemap.js (the
// stage map, small) and machinefx.js (the moment) use them.

import { STAGES, isStage } from './stage.js';
import { stations } from './progress.js';

// Each stage's part (the Parade Organ's six).
export const PARTS = { 1: 'motor', 2: 'drum', 3: 'bellows', 4: 'pipes', 5: 'horn', long: 'bulb' };

// The part of `stage`, or null for anything that is not a stage.
export function partOf(stage) {
    return isStage(stage) ? PARTS[stage] : null;
}

// The stages whose part is in the machine (pure), in STAGES order: the
// stages whose boss is beaten in a theme's `progress` (progress.js
// stations over every stage: cleared with its boss beaten; a save from
// before the bosses counts its cleared stages', as the map does).
export function filledOf(progress) {
    return stations(STAGES, progress).filter((s) => s.beaten).map((s) => s.stage);
}

// The machine's six sockets (pure), in STAGES order: { stage, part,
// filled, arriving }. `arriving` is the stage whose part is on its way
// into its socket now (the boss's win card while the moment plays): it
// shows empty, its outline, until the part clicks in.
export function socketsOf(progress, arriving = null) {
    const filled = filledOf(progress);
    return STAGES.map((stage) => ({
        stage,
        part: PARTS[stage],
        filled: filled.includes(stage) && stage !== arriving,
        arriving: stage === arriving,
    }));
}

// Whether a theme's machine has all six parts (pure).
export function isWhole(progress) {
    return filledOf(progress).length === STAGES.length;
}

// Whether a socketsOf list shows the machine whole, its lamps lit (pure):
// every socket holds its part (one on its way is not in yet).
export function isLit(sockets) {
    return Array.isArray(sockets) && sockets.length === STAGES.length && sockets.every((s) => s.filled);
}

// The numbers (starting values, DECISIONS 2026-12-19):
//   view     the machine's drawing box in its units (240 x 222)
//   socket   a socket's side in those units; `sockets` each stage's
//            socket's top left corner; `fit` a part's size in its socket
//            (of the part's 64-unit box)
//   lamps    the lamps' centres (the crest's four, the top band's six),
//            lit in this order as it powers on
//   cogs     the two cogs' centres either side of the upper row
//   moment   the part's moment on the boss's win card (ms from the card):
//            the machine slides up into view (`rise`); the part flies from
//            the console's window into its socket (`fly`: from, for), the
//            last part of its flight turned a quarter off (`off` degrees),
//            then turns to fit (`turn`: from, for); it clicks in at
//            `click`: pressed in from `press` scale over `pressMs`, the
//            outline lit once (`glow`), a puff of `dust` cream specks
//            flying `dustFar` px over `dustMs`; the flying part is `size`
//            px across at its biggest; it is over at `ms`. Reduced motion:
//            the machine fades in (`fade`), the part fades in at its socket
//            at the click, the outline's light fades in and out.
//   power    with its last part in, it powers on once after the moment
//            (from `at`): its lamps come on one by one (`lamp` ms apart,
//            each over `lampMs`), its parts move once (`move` long, from
//            `moveAt`, `stagger` ms apart, in STAGES order), its cogs turn
//            and its bulb lights; `ms` long. Reduced motion: the lamps
//            and the bulb fade on together, nothing moves.
//   small    the stage map's machine: its height in px at most (the
//            picture's beside it, when that is less)
export const MACHINE = {
    view: { w: 240, h: 222 },
    socket: 54,
    sockets: { 1: [22, 140], 2: [93, 140], 3: [164, 140], 4: [57, 80], 5: [129, 80], long: [93, 11] },
    fit: 0.78,
    lamps: [[85.5, 52], [85.5, 34], [154.5, 34], [154.5, 52], [24, 73], [44, 73], [64, 73], [176, 73], [196, 73], [216, 73]],
    cogs: [[34, 107], [206, 107]],
    moment: {
        rise: 350, fly: [250, 600], off: -90, turn: [850, 250], click: 1100, press: 0.9, pressMs: 140,
        glow: 400, dust: 8, dustFar: [14, 24], dustMs: 400, size: 64, ms: 1500, fade: 250,
    },
    power: { at: 1500, lamp: 70, lampMs: 120, moveAt: 300, move: 600, stagger: 110, ms: 2000 },
    small: 84,
};

// How long the moment plays on the win card (pure): the part's flight and
// its click, then with the machine whole (its last part in) its power-on.
export function momentMs(whole) {
    return MACHINE.moment.ms + (whole ? MACHINE.power.ms : 0);
}

// The moment's sounds (audio.js machineSound's schedule, seconds from the
// card; pure): the clunk as the part clicks in, and with the machine
// whole the power-on as it starts (its lamps' ticks as they come on: how
// many, how far apart).
export function machineSounds(whole) {
    const out = [['clunk', MACHINE.moment.click / 1000]];
    if (whole) out.push(['powerOn', MACHINE.power.at / 1000, MACHINE.lamps.length, MACHINE.power.lamp / 1000]);
    return out;
}

// Each part's move as the machine powers on (Web Animations keyframes on
// its `.mc-move`, turning about its own box's centre unless `origin` says
// otherwise; machinefx.js): the motor hums (a quick shake; its wheel spins
// twice, `spin`), the drum bounces, the bellows squeeze, the pipes stretch
// up, the horn wobbles and blares, the bulb swells as it lights.
export const POWER_MOVES = {
    motor: { frames: ['none', 'translate(-1.5px, 0)', 'translate(1.5px, 0)', 'translate(-1.5px, 0)', 'translate(1.5px, 0)', 'none'], spin: 720 },
    drum: { frames: ['none', 'translateY(-6px) scale(1.04, 0.96)', 'scale(1.08, 0.9)', 'translateY(-4px)', 'none'], origin: '50% 100%' },
    bellows: { frames: ['none', 'scale(1, 0.78)', 'none', 'scale(1, 0.84)', 'none'], origin: '100% 50%' },
    pipes: { frames: ['none', 'scale(1, 1.12)', 'scale(1, 0.96)', 'scale(1, 1.06)', 'none'], origin: '50% 100%' },
    horn: { frames: ['none', 'rotate(-10deg) scale(1.06)', 'rotate(8deg) scale(1.1)', 'rotate(-4deg)', 'none'], origin: '0% 50%' },
    bulb: { frames: ['none', 'scale(1.14)', 'scale(0.96)', 'scale(1.06)', 'none'], origin: '50% 100%' },
};

// --- The drawings (strings; game.css colours them under `.mc`) ---
//
// Classes: `o` a shape with the ink outline (the part's silhouette: an
// empty socket shows these dashed, `.mc-ghost`); `f-*` a fill and `k-*` a
// stroke in a palette tone (br brass, bh brass lit, bd brass dark, lo
// brass dark shaded, cr cream, cl cream shaded, tl teal, am amber, ad amber
// deep, wd wood, ch charcoal, ink, off a dark bulb, gl glass). Every part
// is drawn in a 64-unit box, lit from the upper left.

const PART_SVG = {
    // a ribbed motor on its base, a lightning plate, its flywheel
    motor: '<rect class="f-lo" x="5.2" y="51" width="42" height="7" rx="2"/>'
        + '<rect class="o f-bd" x="4" y="50" width="42" height="7" rx="2"/>'
        + '<path class="k-bh" d="M7 51.8 H43" stroke-width="1.2"/>'
        + '<path class="o f-br" d="M10 44 L8 50 H20 L18 44 Z"/><path class="o f-br" d="M28 44 L26 50 H38 L36 44 Z"/>'
        + '<rect class="o f-br" x="4" y="17" width="36" height="29" rx="7"/>'
        + '<path class="k-bd" d="M10 21 V42 M15 20 V43 M35 21 V42" stroke-width="2"/>'
        + '<path class="k-cr" d="M9 21.5 H34" stroke-width="2" opacity=".55"/>'
        + '<rect class="o f-cr" x="19" y="22" width="12" height="18" rx="2"/>'
        + '<path class="f-ad k-ink" d="M26.6 24 L21 32 H24.6 L23 38.5 L29 29.6 H25.4 Z" stroke-width="0.8"/>'
        + '<circle class="f-lo" cx="50.2" cy="33.2" r="12.5"/>'
        + '<g class="mv-spin">'
        + '<circle class="o f-br" cx="49" cy="32" r="12.5"/>'
        + '<circle class="f-bd" cx="49" cy="32" r="8.6"/>'
        + '<path class="k-br" d="M49 23.6 V40.4 M40.6 32 H57.4 M43.1 26.1 L54.9 37.9 M54.9 26.1 L43.1 37.9" stroke-width="2.2"/>'
        + '<circle class="o f-cr" cx="49" cy="32" r="3.2"/>'
        + '<path class="k-bh" d="M39.6 29 A10 10 0 0 1 46 22.3" stroke-width="1.6"/>'
        + '</g>',
    // a parade drum: a teal shell, cream cords, brass hoops, a cream head,
    // two sticks crossed over it
    drum: '<path class="f-lo" d="M9.5 25.5 V49.5 A24 7 0 0 0 57.5 49.5 V25.5 Z"/>'
        + '<path class="o f-tl" d="M8 24 V48 A24 7 0 0 0 56 48 V24 Z"/>'
        + '<path class="k-cr" d="M11 28.5 L16.5 44.5 L22 30 L28 45.5 L34 30.5 L40 45.5 L46 30 L51.5 44.5 L54 32" stroke-width="1.6"/>'
        + '<path class="k-cr" d="M11.4 31 V44" stroke-width="2" opacity=".4"/>'
        + '<path class="o f-br" d="M8 44 A24 7 0 0 0 56 44 V48 A24 7 0 0 1 8 48 Z"/>'
        + '<ellipse class="o f-br" cx="32" cy="24" rx="24" ry="7"/>'
        + '<ellipse class="o f-cr" cx="32" cy="23.6" rx="20.4" ry="5.1"/>'
        + '<path class="k-bh" d="M10 22.4 Q16 18 27 17.2" stroke-width="1.4"/>'
        + '<g transform="translate(26 13.5) rotate(34.3)"><rect class="o f-wd" x="-13" y="-1.5" width="26" height="3" rx="1.5"/><circle class="o f-cr" cx="13" cy="0" r="2.4"/></g>'
        + '<g transform="translate(38 13.5) rotate(-34.3)"><rect class="o f-wd" x="-13" y="-1.5" width="26" height="3" rx="1.5"/><circle class="o f-cr" cx="-13" cy="0" r="2.4"/></g>',
    // fireplace bellows on their side, the nozzle to the right: two wooden
    // boards hinged at a brass collar, the pleated leather between them
    bellows: '<path class="o f-off" d="M12 15 L46 28 V36 L12 49 L7.5 44.5 L12 40 L7.5 35.5 L12 31 L7.5 26.5 L12 22 L7.5 17.8 Z"/>'
        + '<path class="k-ink" d="M20 18.2 V45.8 M28 21.2 V42.8 M36 24.2 V39.8" stroke-width="1.1" opacity=".55"/>'
        + '<path class="k-bh" d="M13.5 18.5 L44 30" stroke-width="1" opacity=".5"/>'
        + '<path class="o f-br" d="M47 28.6 L61 31 V33 L47 35.4 Z"/>'
        + '<path class="k-bh" d="M49 30 L59.5 31.6" stroke-width="1"/>'
        + '<g transform="translate(25 17.5) rotate(20.5)"><rect class="o f-wd" x="-24" y="-2.6" width="47" height="5.2" rx="2.6"/>'
        + '<path class="k-cr" d="M-20 -1.2 H18" stroke-width="1" opacity=".45"/><circle class="o f-bh" cx="0" cy="0" r="1.9"/></g>'
        + '<g transform="translate(25 46.5) rotate(-20.5)"><rect class="o f-wd" x="-24" y="-2.6" width="47" height="5.2" rx="2.6"/>'
        + '<path class="k-cr" d="M-20 -1.2 H18" stroke-width="1" opacity=".45"/></g>'
        + '<circle class="o f-wd" cx="3.6" cy="9.4" r="3.2"/><circle class="o f-wd" cx="3.6" cy="54.6" r="3.2"/>'
        + '<rect class="o f-br" x="43.5" y="24.5" width="5" height="15" rx="1.6"/>',
    // five organ pipes on a wooden base, the tallest in the middle, each
    // with its mouth
    pipes: '<rect class="f-lo" x="6.2" y="51" width="54" height="9" rx="2"/>'
        + [26, 16, 6, 16, 26].map((top, i) => {
            const x = 8 + i * 10;
            return `<rect class="o f-br" x="${x}" y="${top}" width="8" height="${44 - top}" rx="1.4"/>`
                + `<ellipse class="f-bd" cx="${x + 4}" cy="${top + 1.6}" rx="2.6" ry="0.9"/>`
                + `<path class="k-bh" d="M${x + 2} ${top + 3.5} V36" stroke-width="1.4"/>`
                + `<path class="f-ink" d="M${x + 1.8} 37.6 H${x + 6.2} V40 Q${x + 4} 42.4 ${x + 1.8} 40 Z"/>`
                + `<path class="o f-bd" d="M${x} 44 H${x + 8} L${x + 5.6} 50.5 H${x + 2.4} Z"/>`;
        }).join('')
        + '<rect class="o f-wd" x="5" y="50" width="54" height="9" rx="2"/>'
        + '<path class="k-cr" d="M8 52.2 H56" stroke-width="1" opacity=".45"/>',
    // a horn: the mouthpiece, its valves, its loop and a big flared bell
    horn: '<path class="k-ink" d="M14 33 V40 Q14 45 19 45 H29 Q34 45 34 40 V33" stroke-width="6.4"/>'
        + '<path class="k-br" d="M14 33 V40 Q14 45 19 45 H29 Q34 45 34 40 V33" stroke-width="3.6"/>'
        + '<path class="f-lo" d="M31.5 29.5 C41 29 50.5 25 57.5 15 Q61.5 32 57.5 49 C50.5 39 41 35 31.5 34.5 Z"/>'
        + '<path class="o f-br" d="M30 28.5 C40 28 50 24 57 14 Q61 31 57 48 C50 38 40 34 30 33.5 Z"/>'
        + '<path class="k-bh" d="M35 28.4 C43 27.6 49.5 24.5 54.5 18" stroke-width="1.8"/>'
        + '<ellipse class="o f-bd" cx="57.6" cy="31" rx="3.6" ry="16.6"/>'
        + '<ellipse class="f-ink" cx="58.4" cy="31" rx="1.8" ry="12" opacity=".45"/>'
        + '<rect class="o f-br" x="7" y="28.5" width="25" height="5.4" rx="2.2"/>'
        + '<path class="k-bh" d="M9 29.9 H29" stroke-width="1.1"/>'
        + '<path class="o f-bh" d="M2.5 27.4 Q5.6 31.2 2.5 35 L8.5 33 V29.4 Z"/>'
        + [15, 20.5, 26].map((x) => `<rect class="o f-br" x="${x - 2}" y="20.5" width="4" height="8.5" rx="0.8"/>`
            + `<rect class="o f-cr" x="${x - 2.8}" y="17.6" width="5.6" height="3.2" rx="1.3"/>`).join(''),
    // a big light bulb: a glass globe with its filament, a brass screw base
    bulb: '<path class="f-lo" d="M33.5 5.5 C45.5 5.5 53.5 14.5 53.5 25.5 C53.5 33.5 47.5 38.5 43.5 43.5 V47.5 H23.5 V43.5 C19.5 38.5 13.5 33.5 13.5 25.5 C13.5 14.5 21.5 5.5 33.5 5.5 Z" opacity=".5"/>'
        + '<path class="o f-gl" d="M32 4 C44 4 52 13 52 24 C52 32 46 37 42 42 V46 H22 V42 C18 37 12 32 12 24 C12 13 20 4 32 4 Z"/>'
        + '<path class="bulb-lit" d="M32 4 C44 4 52 13 52 24 C52 32 46 37 42 42 V46 H22 V42 C18 37 12 32 12 24 C12 13 20 4 32 4 Z"/>'
        + '<path class="k-ink" d="M26.5 44 V30 M37.5 44 V30" stroke-width="1" opacity=".6"/>'
        + '<path class="k-ad bulb-wire" d="M26.5 30 L28.3 23.5 L30.1 30 L32 23.5 L33.9 30 L35.7 23.5 L37.5 30" stroke-width="1.6"/>'
        + '<path class="k-cr" d="M18 17.5 Q21 9.5 29 8.2" stroke-width="2.6" opacity=".9"/>'
        + '<rect class="o f-bh" x="20.5" y="42.6" width="23" height="4" rx="1.6"/>'
        + '<rect class="o f-br" x="22" y="46" width="20" height="10" rx="2"/>'
        + '<path class="k-bd" d="M22.6 49.6 L41.4 48.2 M22.6 53 L41.4 51.6" stroke-width="1.5"/>'
        + '<path class="o f-ch" d="M27 56 H37 L35 60 H29 Z"/>',
};

// A part's drawing in its 64-unit box (pure; a string), or '' for
// anything that is not a stage.
export function partMarkup(stage) {
    const part = partOf(stage);
    return part ? `<g class="mp mp-${part}">${PART_SVG[part]}</g>` : '';
}

// A cog either side of the upper row (it turns as the machine powers on).
function cogMarkup([cx, cy]) {
    const teeth = Array.from({ length: 8 }, (_, i) => `<rect class="o f-br" x="${cx - 3}" y="${cy - 15}" width="6" height="7" rx="1.2" transform="rotate(${i * 45} ${cx} ${cy})"/>`).join('');
    return `<g class="mc-cog">${teeth}<circle class="o f-br" cx="${cx}" cy="${cy}" r="11"/>`
        + `<circle class="o f-bd" cx="${cx}" cy="${cy}" r="4"/><path class="k-bh" d="M${cx - 8} ${cy - 3} A8.5 8.5 0 0 1 ${cx - 3} ${cy - 8}" stroke-width="1.6"/></g>`;
}

// A wheel under the body (half hidden behind it).
function wheelMarkup(cx, cy) {
    return `<circle class="o f-br" cx="${cx}" cy="${cy}" r="13"/><circle class="f-bd" cx="${cx}" cy="${cy}" r="8.5"/>`
        + `<path class="k-br" d="M${cx - 8.5} ${cy} H${cx + 8.5} M${cx} ${cy - 8.5} V${cy + 8.5}" stroke-width="2"/><circle class="o f-cr" cx="${cx}" cy="${cy}" r="3"/>`;
}

// A socket: its dark recess in a brass rim (sunk: shaded along its top
// and left inside, light from the upper left), the part's outline (shown
// while it is empty, dashed and dim), the part in place (shown once it is
// in; `.mc-move` is what moves as the machine powers on) and its light
// (lit once as the part clicks in).
function socketMarkup(stage) {
    const [x, y] = MACHINE.sockets[stage];
    const s = MACHINE.socket;
    const k = MACHINE.fit;
    const pad = (s - 64 * k) / 2;
    const place = `translate(${x + pad} ${y + pad}) scale(${k})`;
    const part = partMarkup(stage);
    return `<g class="mc-socket" data-stage="${stage}">`
        + `<rect class="mc-hole" x="${x}" y="${y}" width="${s}" height="${s}" rx="9"/>`
        + `<path class="mc-hole-shade" d="M${x + 3} ${y + s - 9} V${y + 9} Q${x + 3} ${y + 3} ${x + 9} ${y + 3} H${x + s - 9}"/>`
        + `<g class="mc-ghost" transform="${place}">${part}</g>`
        + `<g class="mc-fill"><g transform="${place}"><g class="mc-move">${part}</g></g></g>`
        + `<rect class="mc-glow" x="${x - 2.5}" y="${y - 2.5}" width="${s + 5}" height="${s + 5}" rx="11"/>`
        + '</g>';
}

// A lamp: dark, and its lit glass over it (shown while the machine is
// whole; machinefx.js lights them one by one as it powers on).
function lampMarkup([cx, cy]) {
    return `<g class="mc-lamp"><circle class="o f-off" cx="${cx}" cy="${cy}" r="4"/>`
        + `<circle class="lamp-on" cx="${cx}" cy="${cy}" r="4"/>`
        + `<circle class="k-cr" cx="${cx - 1.3}" cy="${cy - 1.3}" r="1" stroke-width="1.2" opacity=".7"/></g>`;
}

// The machine's drawing (pure; a string) in its MACHINE.view box: the
// wheels behind the body, the body (teal, lit along its top and left, a
// brass trim), the crest (cream, brass trim), the lamps, the cogs and the
// six sockets in STAGES order.
export function machineMarkup() {
    const { w, h } = MACHINE.view;
    return `<svg class="mc" viewBox="0 0 ${w} ${h}" aria-hidden="true">`
        + wheelMarkup(50, 206) + wheelMarkup(190, 206)
        + '<rect class="f-lo" x="13" y="68" width="218" height="140" rx="12"/>'
        + '<rect class="o f-tl" x="11" y="66" width="218" height="140" rx="12"/>'
        + '<path class="k-tl-hi" d="M16 200 V78 Q16 71 23 71 H217" stroke-width="2.4"/>'
        + '<rect class="k-br" x="17" y="83" width="206" height="117" rx="8" stroke-width="2.4"/>'
        + '<path class="o f-cr" d="M78 82 V27 C78 9 98 3 120 3 C142 3 162 9 162 27 V82 Z"/>'
        + '<path class="k-br" d="M83 80 V28 C83 13 100 8 120 8 C140 8 157 13 157 28 V80" stroke-width="2"/>'
        + '<path class="k-cr" d="M81.5 70 V28 C81.5 13 99 6.5 112 6" stroke-width="1.6" opacity=".8"/>'
        + MACHINE.lamps.map(lampMarkup).join('')
        + MACHINE.cogs.map(cogMarkup).join('')
        + STAGES.map(socketMarkup).join('')
        + '</svg>';
}

// --- The DOM part (each call a new element; game.css sizes them) ---

// A part on its own (the thief's claw's part in flight, the console's
// window, the stage map's beaten station): its drawing in a span.
export function partIcon(stage) {
    const el = document.createElement('span');
    el.className = `boss-part part-${partOf(stage) || 'none'}`;
    el.dataset.stage = String(stage);
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg class="mc" viewBox="0 0 64 64">${partMarkup(stage)}</svg>`;
    return el;
}

// The machine (a new element): its drawing in a span, `small` for the
// stage map's.
export function machineEl(small = false) {
    const el = document.createElement('span');
    el.className = small ? 'machine machine-small' : 'machine';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = machineMarkup();
    return el;
}

// The machine `el` (machineEl) shows `sockets` (socketsOf): each socket
// `is-filled` (its part in place) or empty (its outline), `is-arriving`
// (its part on its way: the outline shows, the part waits hidden for
// machinefx.js to click it in), and the machine `is-lit` (whole: its lamps
// and its bulb). Updated in place; only classes change.
export function setMachine(el, sockets) {
    if (!el) return;
    const svg = el.querySelector('svg');
    for (const s of sockets) {
        const g = el.querySelector(`.mc-socket[data-stage="${s.stage}"]`);
        if (!g) continue;
        g.classList.toggle('is-filled', !!s.filled);
        g.classList.toggle('is-arriving', !!s.arriving);
    }
    if (svg) svg.classList.toggle('is-lit', isLit(sockets));
}
