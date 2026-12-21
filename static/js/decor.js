// decor.js — the lab's decorations, drawn in code (BACKLOG B-251; ROADMAP
// M11 "Lab decorations bought with gears"): the twelve of lab.js DECOR,
// three per spot, each a small object of the homemade 1960s lab (DESIGN
// "Direction"). Like gameicons.js: inline SVG, no image file (DESIGN "The
// layer model", its exception for the decorations), the parts are classes
// game.css colours from the palette (`.decor .dc-*`), no inline colour, no
// text and no letter (DESIGN "Words on screen"). Each is lit from the upper
// left (a cream or brass shine on its upper left edges, a shade on its lower
// right) with DESIGN's contact shadow down-right on the surface it stands
// on, outlined in ink as the clay assets are, and reads at 40px.
//
// Each drawing is a 64-unit box (viewBox 0 0 64 64), standing on y 60 (its
// base line), `xMidYMax meet`, so in any spot box it stands on the box's
// bottom, centred: decorview.js (B-252) sizes the box from lab.js SPOTS.
// The contact shadow (`dc-shadow`) is outside the inner layer (`dc-in`),
// so it stays on the surface while the decoration moves.
//
// REACT is each one's reaction to a correct word (the lab cheers with the
// kid as the TV's win ends, B-252: celebrate.js plays it, decorview.js
// cheerOf; also as one lands in its spot, B-253):
// per reaction name (lab.js DECOR `react`), its tracks, Web Animations
// keyframes on the inner layer or on a part inside it, 600 ms at most each
// (starting values, DECISIONS 2026-12-21). A track's `part` is the class
// `dc-<part>` of the element it moves; its transforms turn about the
// keyframes' `transformOrigin`, in the drawing's units (game.css sets
// `transform-box: view-box` on every element of a drawing).
//
// No state, no module globals: the tables are constants, and each call
// makes a new string.

// --- Small helpers (pure) ---

const r1 = (n) => Math.round(n * 10) / 10;

// DESIGN's contact shadow: a soft dark ellipse under the base, offset
// down-right.
function shadow(cx, rx) {
    return `<ellipse class="dc-shadow" cx="${r1(cx + 2.5)}" cy="61" rx="${rx}" ry="2.6"/>`;
}

// The shade of a round body lit from the upper left: the part of the
// circle (cx, cy, r) that a copy of it moved `d` up and left does not
// cover (a crescent on its lower right).
function crescent(cx, cy, r, d) {
    const u = Math.SQRT1_2;
    const mx = cx - (d / 2) * u;
    const my = cy - (d / 2) * u;
    const h = Math.sqrt(r * r - (d / 2) * (d / 2));
    const p1 = [r1(mx + h * u), r1(my - h * u)];
    const p2 = [r1(mx - h * u), r1(my + h * u)];
    return `<path class="dc-shade" d="M${p1[0]} ${p1[1]} A${r} ${r} 0 1 1 ${p2[0]} ${p2[1]} A${r} ${r} 0 0 0 ${p1[0]} ${p1[1]} Z"/>`;
}

// A fern's frond: a quadratic curve from its base (x0, y0) through (cx, cy)
// to its tip (x1, y1), `w` its half width at its widest, `n` rounded
// leaflets a side (a scalloped edge), its vein lit.
function frond(x0, y0, cx, cy, x1, y1, w, n, cls) {
    const at = (t) => [
        (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1,
        (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1,
    ];
    const width = (t) => w * Math.sin(Math.PI * (0.14 + 0.86 * Math.min(t, 1)));
    // the point `k` half widths off the curve at t (its left for k > 0)
    const off = (t, k) => {
        const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
        const ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
        const l = Math.hypot(tx, ty) || 1;
        const [px, py] = at(t);
        return `${r1(px - (ty / l) * width(t) * k)} ${r1(py + (tx / l) * width(t) * k)}`;
    };
    let d = `M${x0} ${y0}`;
    for (let i = 0; i < n; i++) d += ` Q${off((i + 0.55) / n, 1.7)} ${off((i + 1) / n, 0.12)}`;
    for (let i = n - 1; i >= 0; i--) d += ` Q${off((i + 0.45) / n, -1.7)} ${off(i / n, -0.12)}`;
    const [mx, my] = at(0.6);
    return `<path class="dc-o ${cls}" d="${d} Z" stroke-width="1"/>`
        + `<path class="dc-s-vein" d="M${x0} ${y0} Q${r1((x0 + cx) / 2 + (cx - x0) * 0.2)} ${r1((y0 + cy) / 2 + (cy - y0) * 0.2)} ${r1(mx)} ${r1(my)}" stroke-width="0.9"/>`;
}

// --- The drawings (strings; game.css colours them under `.decor`) ---
//
// Classes: `dc-o` a shape of the silhouette, with the ink outline (1.7
// units unless the shape gives its own `stroke-width`); `dc-shadow` the
// contact shadow; `dc-shade` a shade (ink, see-through); a fill in a
// palette tone: dc-br brass, dc-bd brass dark, dc-cr cream, dc-cl cream
// shaded, dc-tl teal, dc-th teal lit, dc-tk teal shaded, dc-tg teal glow,
// dc-am amber, dc-ah amber lit, dc-ad amber deep, dc-er the palette's red
// (terracotta, a toy's paint), dc-eh it lit, dc-el it shaded, dc-wd wood (a
// dark bulb's brown, lit), dc-wo a dark bulb's brown, dc-wl it shaded,
// dc-ch charcoal, dc-ink ink, dc-gl glass, dc-wt water, dc-lv a lava lamp's
// lit liquid, dc-halo its glow; a stroke (no fill): dc-s-hi cream lit (a
// shine), dc-s-br brass, dc-s-bh brass lit, dc-s-bd brass dark, dc-s-ink
// ink, dc-s-cl cream shaded, dc-s-tk teal shaded, dc-s-vein a frond's vein
// (teal lit), dc-s-er the red. The moving parts: dc-in (the inner layer),
// and per drawing the parts its reaction moves (dc-head, dc-top, dc-fish,
// dc-flakes, dc-blobs, dc-glow, dc-grille, dc-dial, dc-shine, dc-spark,
// dc-rocket, dc-puff, dc-balls).

const DRAW = {
    // A stack of three books on the bench: a teal one spine out (brass
    // bands, a blank label), a red one pages out, a mustard one spine out
    // on top (it flips up and drops back).
    books: () => shadow(31, 26)
        + '<g class="dc-in">'
        // the bottom book, spine out
        + '<rect class="dc-o dc-tl" x="6" y="48.6" width="49" height="11.4" rx="2.6"/>'
        + '<path class="dc-shade" d="M44 50.2 H51.6 Q53.4 50.2 53.4 52 V56.6 Q53.4 58.4 51.6 58.4 H44 Z"/>'
        + '<rect class="dc-o dc-br" x="11" y="48.6" width="3" height="11.4" stroke-width="1"/>'
        + '<rect class="dc-o dc-br" x="46" y="48.6" width="3" height="11.4" stroke-width="1"/>'
        + '<rect class="dc-o dc-cr" x="22" y="51.4" width="15" height="5.8" rx="1" stroke-width="1"/>'
        + '<path class="dc-s-hi" d="M8.4 50.4 H42" stroke-width="1.2" opacity=".7"/>'
        // the middle book, pages out
        + '<rect class="dc-o dc-el" x="10" y="39.4" width="43" height="9.6" rx="1.8"/>'
        + '<rect class="dc-cr" x="11.4" y="41.2" width="40.4" height="6" rx=".8"/>'
        + '<path class="dc-s-cl" d="M12.6 43.2 H50.6 M12.6 45.2 H50.6" stroke-width=".7"/>'
        + '<path class="dc-s-hi" d="M12 40.4 H40" stroke-width="1" opacity=".6"/>'
        // the top book, spine out (it flips up about its right end)
        + '<g class="dc-top">'
        + '<rect class="dc-o dc-ad" x="8" y="30.4" width="40" height="9.2" rx="2.4"/>'
        + '<path class="dc-shade" d="M39 32 H45.6 Q46.6 32 46.6 33.4 V36.8 Q46.6 38.2 45.6 38.2 H39 Z"/>'
        + '<path class="dc-s-ink" d="M13 30.4 V39.6 M42.6 30.4 V39.6" stroke-width="1.2"/>'
        + '<rect class="dc-o dc-cr" x="21" y="32.6" width="12" height="4.8" rx="1" stroke-width="1"/>'
        + '<path class="dc-s-hi" d="M10 32 H38" stroke-width="1.2" opacity=".8"/>'
        + '</g>'
        + '</g>',

    // A potted fern: fronds arching from a cream glazed pot with a brass
    // band.
    fern: () => shadow(31, 15)
        + '<g class="dc-in">'
        // the back fronds, shaded
        + frond(31, 42, 16, 12, 6, 20, 3.4, 8, 'dc-tk')
        + frond(33, 42, 48, 12, 58, 20, 3.4, 8, 'dc-tk')
        + frond(32, 42, 30, 14, 36, 4, 3.4, 8, 'dc-tk')
        // the front fronds, arching over and down
        + frond(30, 43, 10, 24, 3, 40, 3.4, 8, 'dc-th')
        + frond(34, 43, 54, 24, 61, 40, 3.4, 8, 'dc-th')
        + frond(31, 42, 20, 14, 13, 16, 3.4, 8, 'dc-tl')
        + frond(33, 42, 44, 14, 51, 16, 3.4, 8, 'dc-tl')
        // the pot: its rim, its body, its band
        + '<path class="dc-o dc-cr" d="M21.5 46 H42.5 L40 59 Q39.8 60 38.8 60 H25.2 Q24.2 60 24 59 Z"/>'
        + '<path class="dc-shade" d="M36 46.4 H42 L39.6 58.6 Q39.4 59.4 38.6 59.4 H34.6 Z"/>'
        + '<path class="dc-o dc-br" d="M22.6 51.4 H41.4 L40.9 54 H23.1 Z" stroke-width="1"/>'
        + '<rect class="dc-o dc-cr" x="19.5" y="41.6" width="25" height="5" rx="1.8"/>'
        + '<path class="dc-s-hi" d="M21.4 43.2 H38" stroke-width="1.2"/>'
        + '<path class="dc-s-hi" d="M24.6 48 L25.8 57" stroke-width="1.2" opacity=".8"/>'
        + '</g>',

    // A toy rocket on its stand: a cream tin body, its red nose and fins, a
    // brass porthole of teal glass; under it a puff (shown as it hops).
    rocket: () => shadow(31, 15)
        + '<g class="dc-in">'
        // the stand: a brass base and its rod
        + '<rect class="dc-o dc-bd" x="30.4" y="46" width="3.2" height="10" stroke-width="1"/>'
        + '<rect class="dc-o dc-br" x="17" y="54.6" width="30" height="5.4" rx="2.6"/>'
        + '<path class="dc-s-bh" d="M19.6 56.2 H38" stroke-width="1.2"/>'
        + '<circle class="dc-bd" cx="22" cy="57.6" r=".9"/><circle class="dc-bd" cx="42" cy="57.6" r=".9"/>'
        // the puff (hidden at rest)
        + '<g class="dc-puff">'
        + '<circle class="dc-o dc-cr" cx="25" cy="52" r="4" stroke-width="1"/>'
        + '<circle class="dc-o dc-cr" cx="39" cy="52" r="4" stroke-width="1"/>'
        + '<circle class="dc-o dc-cr" cx="32" cy="50.6" r="5" stroke-width="1"/>'
        + '</g>'
        // the rocket
        + '<g class="dc-rocket">'
        + '<path class="dc-o dc-er" d="M25.6 33 L16.6 45.6 Q16.2 47.6 18.2 47 L25.6 43 Z"/>'
        + '<path class="dc-o dc-er" d="M38.4 33 L47.4 45.6 Q47.8 47.6 45.8 47 L38.4 43 Z"/>'
        + '<rect class="dc-o dc-bd" x="27.4" y="44" width="9.2" height="4" rx="1"/>'
        + '<path class="dc-o dc-cr" d="M25.6 45 V21 Q25.6 11.6 32 4.6 Q38.4 11.6 38.4 21 V45 Z"/>'
        + '<path class="dc-shade" d="M34.6 9.4 Q38.4 14 38.4 21 V45 H34.6 Z"/>'
        + '<path class="dc-o dc-er" d="M27.3 16 Q28.6 9.8 32 5.2 Q35.4 9.8 36.7 16 Z"/>'
        + '<path class="dc-o dc-er" d="M25.6 37.2 H38.4 V40.2 H25.6 Z" stroke-width="1.2"/>'
        + '<path class="dc-o dc-el" d="M30.6 37 H33.4 V48.6 Q32 49.8 30.6 48.6 Z" stroke-width="1.2"/>'
        + '<circle class="dc-o dc-br" cx="32" cy="25.6" r="4.6"/>'
        + '<circle class="dc-tl" cx="32" cy="25.6" r="2.8"/>'
        + '<circle class="dc-cr" cx="31" cy="24.6" r=".9"/>'
        + '<path class="dc-s-hi" d="M27.6 21 V35 M28 16.4 Q29.4 11.6 31 9.4" stroke-width="1.3"/>'
        + '</g>'
        + '</g>',

    // A rubber duck facing right: an amber body with its tail up, a round
    // head, an orange beak, a glinting eye, a wing.
    duck: () => shadow(32, 22)
        + '<g class="dc-in">'
        + '<path class="dc-o dc-am" d="M6.6 30.6 C10.6 35.4 14.4 38.4 19.4 39.4 C26 36.4 36 36.2 44 38.8 C52.6 41 57.4 46 56.4 51.4 C55.4 57.4 47 60 33 60 C19 60 10 58 8.4 51 C7.4 46 8.2 39.6 6.6 30.6 Z"/>'
        + '<path class="dc-shade" d="M56.2 49 C55.6 56.2 47 58.6 33 58.6 C21 58.6 13 57 10.4 52.4 C17 55.4 26 56.4 34 56 C44 55.6 52.4 53.6 56.2 49 Z"/>'
        + '<path class="dc-o dc-ah" d="M19.4 45.4 C25 42.4 33 42.8 38.6 46.2 C35.4 51.4 26 52.6 19.4 45.4 Z" stroke-width="1.2"/>'
        + '<path class="dc-s-hi" d="M10 39.6 C11 43 13 44.6 16.4 43.6" stroke-width="1.4"/>'
        + '<circle class="dc-o dc-am" cx="40.6" cy="26" r="12.4"/>'
        + crescent(40.6, 26, 12.4, 4.2)
        + '<path class="dc-o dc-ad" d="M50.4 24.8 Q56.6 21.6 60.4 26 Q59 31.4 51 31.4 Q49 28.2 50.4 24.8 Z"/>'
        + '<path class="dc-s-ink" d="M51.2 28 Q55.4 28.6 59.4 27.4" stroke-width=".9"/>'
        + '<ellipse class="dc-ink" cx="44.2" cy="22.6" rx="2.1" ry="2.5"/>'
        + '<circle class="dc-cr" cx="43.5" cy="21.6" r=".8"/>'
        + '<path class="dc-s-hi" d="M30.6 24.6 Q31.4 18.4 37 15.6" stroke-width="1.6"/>'
        + '</g>',

    // A cactus in a clay pot: a teal column with two arms, ribs and cream
    // spines, a little red flower on top.
    cactus: () => shadow(31, 13)
        + '<g class="dc-in">'
        // its arms (behind the column)
        + '<path class="dc-o dc-tl" d="M27 35.6 H21.6 Q17.4 35.6 17.4 31.4 V24.6 Q17.4 21 20.6 21 Q23.8 21 23.8 24.6 V30 H27 Z"/>'
        + '<path class="dc-o dc-tl" d="M37 31.6 H42.4 Q46.6 31.6 46.6 27.4 V19.6 Q46.6 16 43.4 16 Q40.2 16 40.2 19.6 V26 H37 Z"/>'
        + '<path class="dc-s-tk" d="M20.6 23 V32" stroke-width=".9"/>'
        + '<path class="dc-s-tk" d="M43.4 18 V28" stroke-width=".9"/>'
        // the column
        + '<path class="dc-o dc-tl" d="M26 45 V17.4 Q26 10.4 32 10.4 Q38 10.4 38 17.4 V45 Z"/>'
        + '<path class="dc-shade" d="M34.6 11.6 Q38 13 38 17.4 V45 H34.6 Z"/>'
        + '<path class="dc-s-tk" d="M30 13 V44 M34 12.4 V44" stroke-width=".9"/>'
        + '<path class="dc-s-vein" d="M27.6 17 V40" stroke-width="1.3"/>'
        // its spines
        + '<path class="dc-s-cl" d="M25 20 l-1.8 -1 M25 27 l-1.8 -1 M25 34 l-1.8 -1 M39 22 l1.8 -1 M39 30 l1.8 -1 M39 38 l1.8 -1'
        + ' M16.4 26 l-1.8 -.6 M47.6 22 l1.8 -.6 M32 22 v-1.6 M32 31 v-1.6" stroke-width=".9"/>'
        // its flower
        + '<circle class="dc-o dc-eh" cx="29.4" cy="9.6" r="2.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-eh" cx="34.6" cy="9.6" r="2.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-eh" cx="32" cy="7" r="2.4" stroke-width="1"/>'
        + '<circle class="dc-am" cx="32" cy="9.4" r="1.4"/>'
        // the pot: its rim and its body
        + '<path class="dc-o dc-el" d="M21.4 48.4 H42.6 L40.2 59 Q40 60 39 60 H25 Q24 60 23.8 59 Z"/>'
        + '<path class="dc-shade" d="M36.4 48.8 H42 L39.8 58.6 Q39.6 59.4 38.8 59.4 H35 Z"/>'
        + '<rect class="dc-o dc-er" x="19" y="43.6" width="26" height="5.4" rx="1.6"/>'
        + '<path class="dc-s-hi" d="M21 45.2 H37" stroke-width="1.1" opacity=".75"/>'
        + '<path class="dc-s-hi" d="M24.6 50.6 L25.6 57.4" stroke-width="1.1" opacity=".6"/>'
        + '</g>',

    // A bobblehead of the robot: his big cream head (the dark visor, his
    // teal eyes, brass ears and cap) on a brass spring over his small body
    // with its orange patch, on a brass stand.
    bobble: () => shadow(31, 13)
        + '<g class="dc-in">'
        + '<rect class="dc-o dc-br" x="20" y="54.4" width="24" height="5.6" rx="2.6"/>'
        + '<path class="dc-s-bh" d="M22.6 56 H38" stroke-width="1.1"/>'
        + '<path class="dc-o dc-cr" d="M25.4 55 Q24.6 44.6 28 41.4 H36 Q39.4 44.6 38.6 55 Z"/>'
        + '<path class="dc-shade" d="M35 41.8 H36 Q39.4 44.6 38.6 55 H35.4 Z"/>'
        + '<rect class="dc-o dc-er" x="29" y="45.4" width="6" height="5" rx="1" stroke-width="1"/>'
        + '<path class="dc-s-bd" d="M32 42 L29.6 40.8 L34.4 39.6 L29.6 38.4 L34.4 37.2 L32 36" stroke-width="1.4"/>'
        + '<g class="dc-head">'
        + '<circle class="dc-o dc-br" cx="17.4" cy="22.4" r="3.6"/>'
        + '<circle class="dc-o dc-br" cx="46.6" cy="22.4" r="3.6"/>'
        + '<path class="dc-o dc-br" d="M27 9.4 Q32 3.6 37 9.4 Z"/>'
        + '<circle class="dc-tg" cx="32" cy="5.6" r="1.4"/>'
        + '<circle class="dc-o dc-cr" cx="32" cy="22" r="14.6"/>'
        + crescent(32, 22, 14.6, 4.4)
        + '<ellipse class="dc-o dc-ch" cx="32.6" cy="23.6" rx="10.6" ry="7.2" transform="rotate(8 32.6 23.6)"/>'
        + '<path class="dc-tg" d="M25.6 25.4 Q25.6 21 28.2 21 Q30.8 21 30.8 25.4 Q28.2 23.6 25.6 25.4 Z"/>'
        + '<path class="dc-tg" d="M34.8 26.2 Q34.8 21.8 37.4 21.8 Q40 21.8 40 26.2 Q37.4 24.4 34.8 26.2 Z"/>'
        + '<path class="dc-s-hi" d="M20.4 17.6 Q23 10.6 30 8.6" stroke-width="1.6"/>'
        + '</g>'
        + '</g>',

    // A goldfish bowl: a round glass bowl of teal water on a wooden
    // coaster, an amber goldfish, gravel at the bottom, a shine on the glass.
    goldfish: () => shadow(31, 13)
        + '<g class="dc-in">'
        + '<rect class="dc-o dc-wd" x="20.4" y="56.4" width="23.2" height="3.6" rx="1.6"/>'
        + '<path class="dc-o dc-gl" d="M21.2 19 A21 21 0 0 0 23.1 57 L40.9 57 A21 21 0 0 0 42.8 19 Z"/>'
        + '<path class="dc-wt" d="M14.8 27 A21 21 0 0 0 23.1 57 L40.9 57 A21 21 0 0 0 49.2 27 Z"/>'
        + '<path class="dc-shade" d="M49.6 30 A21 21 0 0 1 40.9 57 L33 57 Q47 50 49.6 30 Z"/>'
        + '<ellipse class="dc-s-hi" cx="32" cy="27" rx="17.2" ry="1.8" stroke-width="1" opacity=".7"/>'
        + '<circle class="dc-bd" cx="26" cy="54.6" r="1.6"/><circle class="dc-br" cx="30" cy="55.2" r="1.5"/>'
        + '<circle class="dc-cl" cx="34" cy="54.8" r="1.6"/><circle class="dc-bd" cx="38" cy="55.2" r="1.4"/>'
        + '<g class="dc-fish">'
        + '<path class="dc-o dc-ad" d="M36.6 40.4 L44.2 34.4 Q42.4 40.4 44.2 46.4 Z" stroke-width="1.3"/>'
        + '<path class="dc-o dc-ad" d="M27 36.2 Q31 32 34.4 36 Z" stroke-width="1.1"/>'
        + '<ellipse class="dc-o dc-ad" cx="30.6" cy="40.4" rx="8" ry="5"/>'
        + '<path class="dc-s-hi" d="M25.6 38.6 Q28 36.4 31.6 36.2" stroke-width="1.1"/>'
        + '<circle class="dc-ink" cx="26.4" cy="39.6" r="1.2"/>'
        + '</g>'
        + '<ellipse class="dc-o dc-gl" cx="32" cy="19" rx="11.6" ry="2.4" stroke-width="1.3"/>'
        + '<path class="dc-s-hi" d="M15.4 35 Q16 25.6 22.6 21.8" stroke-width="2"/>'
        + '<circle class="dc-cr" cx="17" cy="40" r="1"/>'
        + '</g>',

    // A snow globe: a glass globe on a wooden base with a brass band, a
    // teal fir on a snowy mound inside, cream flakes (they swirl).
    snowglobe: () => shadow(31, 15)
        + '<g class="dc-in">'
        + '<circle class="dc-o dc-gl" cx="32" cy="29" r="17"/>'
        + '<path class="dc-o dc-cr" d="M17.6 38.6 Q32 31.6 46.4 38.6 Q44 44 32 45.4 Q20 44 17.6 38.6 Z" stroke-width="1.1"/>'
        + '<path class="dc-o dc-tl" d="M32 18 L37 26 H34.6 L39 33.6 H25 L29.4 26 H27 Z" stroke-width="1.2"/>'
        + '<rect class="dc-o dc-wo" x="30.8" y="33.6" width="2.4" height="3" stroke-width=".9"/>'
        + crescent(32, 29, 17, 5)
        + '<g class="dc-flakes">'
        + '<circle class="dc-cr" cx="24" cy="22" r="1.2"/><circle class="dc-cr" cx="40" cy="20" r="1.1"/>'
        + '<circle class="dc-cr" cx="22" cy="31" r="1"/><circle class="dc-cr" cx="42" cy="29" r="1.2"/>'
        + '<circle class="dc-cr" cx="35" cy="16" r="1"/><circle class="dc-cr" cx="27" cy="17" r=".9"/>'
        + '<circle class="dc-cr" cx="37" cy="36" r="1"/><circle class="dc-cr" cx="44" cy="35" r=".9"/>'
        + '</g>'
        + '<path class="dc-s-hi" d="M19.4 26.6 Q21 18.6 27.6 14.8" stroke-width="2"/>'
        + '<path class="dc-o dc-wo" d="M17.4 60 L21.4 44.6 H42.6 L46.6 60 Z"/>'
        + '<path class="dc-shade" d="M38.8 46 H42 L45.6 59.4 H40 Z"/>'
        + '<rect class="dc-o dc-br" x="19.6" y="44" width="24.8" height="4" rx="1.4"/>'
        + '<path class="dc-s-bh" d="M21.6 45.4 H38" stroke-width="1"/>'
        + '<path class="dc-s-hi" d="M21.6 50 L19.4 58.4" stroke-width="1.1" opacity=".5"/>'
        + '</g>',

    // A lava lamp: a brass cone base and cap, the glass between them full
    // of a lit amber liquid with red blobs (they rise as it glows).
    lavalamp: () => shadow(31, 14)
        + '<g class="dc-glow"><ellipse class="dc-halo" cx="32" cy="28" rx="18" ry="22"/></g>'
        + '<g class="dc-in">'
        + '<path class="dc-o dc-lv" d="M25.2 44.6 C20.4 36.4 21.4 27.4 26.4 11.6 H37.6 C42.6 27.4 43.6 36.4 38.8 44.6 Z"/>'
        + '<g class="dc-blobs">'
        + '<path class="dc-o dc-er" d="M25.8 43 C24.8 38.6 27.8 35.4 32 36.2 C36.4 35.4 39.4 38.8 38.2 43 Z" stroke-width="1.1"/>'
        + '<ellipse class="dc-o dc-er" cx="29.6" cy="27.4" rx="3.8" ry="4.6" stroke-width="1.1"/>'
        + '<circle class="dc-o dc-er" cx="35" cy="18" r="2.5" stroke-width="1.1"/>'
        + '</g>'
        + '<path class="dc-shade" d="M36.4 12.6 H37.6 C42.4 27.8 43.2 36.6 38.8 44.6 H35.6 C39.6 36 39 27 36.4 12.6 Z"/>'
        + '<path class="dc-s-hi" d="M25.8 35 Q24.8 25.4 27.8 15" stroke-width="1.6"/>'
        + '<path class="dc-o dc-br" d="M26.2 11.8 L28.4 4.4 H35.6 L37.8 11.8 Z"/>'
        + '<path class="dc-s-bh" d="M28.6 10.4 L29.8 6" stroke-width="1"/>'
        + '<path class="dc-o dc-br" d="M18.6 60 L24.6 43.6 H39.4 L45.4 60 Z"/>'
        + '<path class="dc-shade" d="M36.6 44.6 H38.8 L44.2 59.4 H39.6 Z"/>'
        + '<path class="dc-s-bh" d="M24.6 46 L21 57.6" stroke-width="1.2"/>'
        + '<circle class="dc-bd" cx="32" cy="52" r="1.2"/>'
        + '</g>',

    // A gumball machine: a glass globe of gumballs under a brass cap, on a
    // red stand with a brass coin plate, its cream knob and a chute.
    gumball: () => shadow(31, 14)
        + '<g class="dc-in">'
        + '<circle class="dc-o dc-gl" cx="32" cy="24" r="15.4"/>'
        + '<g class="dc-balls">'
        + '<circle class="dc-o dc-er" cx="24.6" cy="34" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-tg" cx="31.6" cy="35" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-am" cx="38.6" cy="34" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-cr" cx="21.2" cy="27.8" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-am" cx="28" cy="28.6" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-er" cx="35" cy="28.4" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-tl" cx="42" cy="27.6" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-tg" cx="24.8" cy="21.8" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-cr" cx="31.6" cy="22.4" r="3.4" stroke-width="1"/>'
        + '<circle class="dc-o dc-er" cx="38.4" cy="21.6" r="3.4" stroke-width="1"/>'
        + '</g>'
        + crescent(32, 24, 15.4, 4.6)
        + '<path class="dc-s-hi" d="M19.4 21 Q21 13.4 27.6 10.6" stroke-width="2"/>'
        + '<path class="dc-o dc-br" d="M23.4 11.4 Q32 2.4 40.6 11.4 Z"/>'
        + '<circle class="dc-o dc-br" cx="32" cy="4.6" r="2.2"/>'
        + '<path class="dc-o dc-er" d="M22.6 40.6 H41.4 L45 60 H19 Z"/>'
        + '<path class="dc-shade" d="M37.4 41.4 H41 L44.2 59.4 H39.4 Z"/>'
        + '<path class="dc-s-hi" d="M23.6 42.6 L20.6 58" stroke-width="1.2" opacity=".7"/>'
        + '<rect class="dc-o dc-br" x="21" y="37.8" width="22" height="4.2" rx="1.4"/>'
        + '<rect class="dc-o dc-br" x="26.4" y="45" width="11.2" height="8.4" rx="1.6" stroke-width="1.2"/>'
        + '<circle class="dc-o dc-cr" cx="32" cy="49.2" r="2.6" stroke-width="1"/>'
        + '<path class="dc-s-ink" d="M32 47.6 V50.8" stroke-width=".9"/>'
        + '<path class="dc-o dc-ch" d="M28.4 55.2 H35.6 V58.4 H28.4 Z" stroke-width="1"/>'
        + '</g>',

    // A valve radio: a wooden cabinet with a round top, a cream cloth
    // grille behind brass bars (it pulses), an amber dial with its needle,
    // two cream knobs.
    radio: () => shadow(31, 25)
        + '<g class="dc-in">'
        + '<path class="dc-o dc-wd" d="M6.6 60 V37 Q6.6 25 18.6 25 H45.4 Q57.4 25 57.4 37 V60 Z"/>'
        + '<path class="dc-shade" d="M51 27.4 Q57 30 57 37 V59.4 H52.6 V38 Q52.6 31 51 27.4 Z"/>'
        + '<path class="dc-s-hi" d="M9 46 V37.6 Q9 27.6 19 27.4 H40" stroke-width="1.5" opacity=".7"/>'
        + '<rect class="dc-wl" x="6.6" y="56" width="50.8" height="4"/>'
        + '<g class="dc-grille">'
        + '<rect class="dc-o dc-cl" x="11.4" y="31" width="25" height="22.6" rx="5"/>'
        + '<path class="dc-s-bd" d="M12.4 36.6 H35.4 M12.2 42.2 H35.6 M12.4 47.8 H35.4" stroke-width="2.2"/>'
        + '<path class="dc-s-bh" d="M13.4 35.8 H34.4 M13.2 41.4 H34.6 M13.4 47 H34.4" stroke-width=".9"/>'
        + '</g>'
        + '<g class="dc-dial">'
        + '<rect class="dc-o dc-am" x="39.6" y="31" width="13.6" height="10.6" rx="2.2"/>'
        + '</g>'
        + '<path class="dc-s-ink" d="M42 34 V35.6 M44.6 34 V36.2 M47.2 34 V35.6 M49.8 34 V36.2" stroke-width=".8"/>'
        + '<path class="dc-s-er" d="M46.4 39.6 L48.6 32.8" stroke-width="1.1"/>'
        + '<circle class="dc-o dc-cr" cx="43" cy="48.4" r="3.1" stroke-width="1.2"/>'
        + '<circle class="dc-o dc-cr" cx="50" cy="48.4" r="3.1" stroke-width="1.2"/>'
        + '<path class="dc-s-ink" d="M43 45.8 V47.4 M50 45.8 V47.4" stroke-width=".9"/>'
        + '</g>',

    // A brass trophy cup: its bowl with two handles on a stem and foot, on
    // a wooden plinth with a blank brass plate; a shine on the bowl (it
    // sweeps across) and a sparkle on its rim.
    trophy: () => shadow(31, 13)
        + '<g class="dc-in">'
        + '<path class="dc-o dc-wd" d="M19.6 60 L20.6 50.4 H43.4 L44.4 60 Z"/>'
        + '<path class="dc-shade" d="M38.6 51 H43 L43.8 59.4 H39.2 Z"/>'
        + '<rect class="dc-o dc-br" x="27" y="53" width="10" height="4.2" rx=".8" stroke-width="1"/>'
        + '<path class="dc-o dc-br" d="M24.2 50.6 L26.4 46.4 H37.6 L39.8 50.6 Z"/>'
        + '<rect class="dc-o dc-br" x="30.2" y="36" width="3.6" height="10.6"/>'
        + '<ellipse class="dc-o dc-br" cx="32" cy="41.4" rx="3.6" ry="1.8" stroke-width="1.2"/>'
        // the handles: an ink loop with a brass one over it
        + '<path class="dc-s-ink" d="M18.6 13 Q8.2 12.6 9 20.6 Q10 27.8 21.4 28.4 M45.4 13 Q55.8 12.6 55 20.6 Q54 27.8 42.6 28.4" stroke-width="5.4"/>'
        + '<path class="dc-s-br" d="M18.6 13 Q8.2 12.6 9 20.6 Q10 27.8 21.4 28.4 M45.4 13 Q55.8 12.6 55 20.6 Q54 27.8 42.6 28.4" stroke-width="2.6"/>'
        + '<path class="dc-o dc-br" d="M16.6 9 H47.4 Q47.6 31.4 32 37.6 Q16.4 31.4 16.6 9 Z"/>'
        + '<path class="dc-shade" d="M41 10 H46.4 Q46.4 29 33.4 36.2 Q42.6 28 41 10 Z"/>'
        + '<ellipse class="dc-o dc-bd" cx="32" cy="9" rx="15.4" ry="2.8"/>'
        + '<path class="dc-s-bh" d="M19.2 8.4 Q24 6.6 31 6.4" stroke-width="1.1"/>'
        + '<g class="dc-shine"><path class="dc-s-hi" d="M21.6 13.4 Q22 22 25.4 28.4" stroke-width="2.6"/></g>'
        + '<g class="dc-spark"><path class="dc-cr" d="M46 2.6 L47.1 6.4 L50.8 7.4 L47.1 8.4 L46 12.2 L44.9 8.4 L41.2 7.4 L44.9 6.4 Z"/></g>'
        + '</g>',
};

// The drawing of decoration `id` (a string: one `<svg>`, `class="decor
// decor-<id>"`, its viewBox the 64-unit box, standing on its bottom edge),
// or '' for an id with no drawing.
export function decorSvg(id) {
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(DRAW, id)) return '';
    return `<svg class="decor decor-${id}" viewBox="0 0 64 64" preserveAspectRatio="xMidYMax meet" aria-hidden="true">`
        + DRAW[id]()
        + '</svg>';
}

// --- The reactions (starting values) ---

// Keyframes `frames` (transform lists, optional opacity and offset) each
// turning about `origin` (in the drawing's units).
function about(origin, frames) {
    return frames.map((f) => ({ ...f, transformOrigin: origin }));
}

// Per reaction name (lab.js DECOR `react`): its tracks, `{ part, ms,
// delay, easing, frames }`, each on the element of class `dc-<part>`,
// `delay` + `ms` at most 600. Every frame of a track lists the same
// transform functions, so nothing spins back between them; the last frame
// is the drawing at rest.
export const REACT = {
    // the duck hops and squashes (its shadow shrinks as it rises)
    hop: [
        { part: 'in', ms: 520, delay: 0, easing: 'ease-out', frames: about('32px 60px', [
            { transform: 'translate(0px, 0px) scale(1, 1)' },
            { transform: 'translate(0px, 0.5px) scale(1.08, 0.88)', offset: 0.16 },
            { transform: 'translate(0px, -10px) scale(0.94, 1.08)', offset: 0.46 },
            { transform: 'translate(0px, 0px) scale(1.1, 0.86)', offset: 0.76 },
            { transform: 'translate(0px, 0px) scale(1, 1)' },
        ]) },
        { part: 'shadow', ms: 520, delay: 0, easing: 'ease-out', frames: about('34.5px 61px', [
            { transform: 'scale(1, 1)', opacity: 1 },
            { transform: 'scale(1.06, 1)', opacity: 1, offset: 0.16 },
            { transform: 'scale(0.7, 0.7)', opacity: 0.6, offset: 0.46 },
            { transform: 'scale(1.08, 1)', opacity: 1, offset: 0.76 },
            { transform: 'scale(1, 1)', opacity: 1 },
        ]) },
    ],
    // the fern and the cactus sway from their pot
    sway: [
        { part: 'in', ms: 600, delay: 0, easing: 'ease-in-out', frames: about('32px 60px', [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-6deg)', offset: 0.22 },
            { transform: 'rotate(5deg)', offset: 0.5 },
            { transform: 'rotate(-2.5deg)', offset: 0.76 },
            { transform: 'rotate(0deg)' },
        ]) },
    ],
    // the bobblehead's head wobbles on its spring
    wobble: [
        { part: 'head', ms: 600, delay: 0, easing: 'ease-out', frames: about('32px 37px', [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-14deg)', offset: 0.15 },
            { transform: 'rotate(11deg)', offset: 0.36 },
            { transform: 'rotate(-7deg)', offset: 0.56 },
            { transform: 'rotate(4deg)', offset: 0.76 },
            { transform: 'rotate(0deg)' },
        ]) },
    ],
    // the top book flips up about its right end and drops back
    flipUp: [
        { part: 'top', ms: 520, delay: 0, easing: 'ease-out', frames: about('48px 39.6px', [
            { transform: 'translate(0px, 0px) rotate(0deg)' },
            { transform: 'translate(0px, -2px) rotate(34deg)', offset: 0.36 },
            { transform: 'translate(0px, 0px) rotate(0deg)', offset: 0.64 },
            { transform: 'translate(0px, -0.5px) rotate(7deg)', offset: 0.82 },
            { transform: 'translate(0px, 0px) rotate(0deg)' },
        ]) },
    ],
    // the rocket hops off its stand with a puff
    launch: [
        { part: 'rocket', ms: 560, delay: 0, easing: 'ease-out', frames: about('32px 48px', [
            { transform: 'translate(0px, 0px) scale(1, 1)' },
            { transform: 'translate(0px, 0.6px) scale(1.04, 0.94)', offset: 0.12 },
            { transform: 'translate(0px, -12px) scale(0.97, 1.04)', offset: 0.44 },
            { transform: 'translate(0px, 0px) scale(1.04, 0.94)', offset: 0.8 },
            { transform: 'translate(0px, 0px) scale(1, 1)' },
        ]) },
        { part: 'puff', ms: 520, delay: 40, easing: 'ease-out', frames: about('32px 54px', [
            { transform: 'scale(0.5, 0.5)', opacity: 0 },
            { transform: 'scale(1, 1)', opacity: 1, offset: 0.25 },
            { transform: 'scale(1.35, 1.2)', opacity: 0 },
        ]) },
    ],
    // the goldfish leaps and flips over in its bowl
    fishFlip: [
        { part: 'fish', ms: 560, delay: 0, easing: 'ease-in-out', frames: about('32px 40.4px', [
            { transform: 'translate(0px, 0px) rotate(0deg)' },
            { transform: 'translate(0px, -12px) rotate(-180deg)', offset: 0.45 },
            { transform: 'translate(0px, 0px) rotate(-360deg)', offset: 0.85 },
            { transform: 'translate(0px, 0px) rotate(-360deg)' },
        ]) },
    ],
    // the snow globe's flakes swirl round it (it rocks a little)
    swirl: [
        { part: 'flakes', ms: 600, delay: 0, easing: 'ease-out', frames: about('32px 29px', [
            { transform: 'rotate(0deg)', opacity: 1 },
            { transform: 'rotate(150deg)', opacity: 0.6, offset: 0.5 },
            { transform: 'rotate(360deg)', opacity: 1 },
        ]) },
        { part: 'in', ms: 360, delay: 0, easing: 'ease-in-out', frames: about('32px 60px', [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-4deg)', offset: 0.33 },
            { transform: 'rotate(3deg)', offset: 0.66 },
            { transform: 'rotate(0deg)' },
        ]) },
    ],
    // the lava lamp's blobs rise as it glows
    bubble: [
        { part: 'blobs', ms: 600, delay: 0, easing: 'ease-in-out', frames: about('32px 44px', [
            { transform: 'translate(0px, 0px) scale(1, 1)' },
            { transform: 'translate(0px, -5px) scale(0.94, 1.08)', offset: 0.5 },
            { transform: 'translate(0px, 0px) scale(1, 1)' },
        ]) },
        { part: 'glow', ms: 600, delay: 0, easing: 'ease-in-out', frames: [
            { opacity: 0 },
            { opacity: 1, offset: 0.4 },
            { opacity: 0 },
        ] },
    ],
    // the gumball machine shakes and its gumballs rattle
    shake: [
        { part: 'in', ms: 460, delay: 0, easing: 'ease-in-out', frames: about('32px 60px', [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-5deg)', offset: 0.14 },
            { transform: 'rotate(5deg)', offset: 0.34 },
            { transform: 'rotate(-4deg)', offset: 0.54 },
            { transform: 'rotate(2deg)', offset: 0.76 },
            { transform: 'rotate(0deg)' },
        ]) },
        { part: 'balls', ms: 460, delay: 0, easing: 'linear', frames: about('32px 28px', [
            { transform: 'translate(0px, 0px)' },
            { transform: 'translate(1px, -1.6px)', offset: 0.2 },
            { transform: 'translate(-1px, -0.6px)', offset: 0.4 },
            { transform: 'translate(1px, -1.2px)', offset: 0.6 },
            { transform: 'translate(0px, -0.4px)', offset: 0.8 },
            { transform: 'translate(0px, 0px)' },
        ]) },
    ],
    // the radio's grille pulses to a beat and its dial brightens
    pulse: [
        { part: 'grille', ms: 560, delay: 0, easing: 'ease-out', frames: about('23.9px 42.3px', [
            { transform: 'scale(1, 1)' },
            { transform: 'scale(1.09, 1.09)', offset: 0.14 },
            { transform: 'scale(1, 1)', offset: 0.4 },
            { transform: 'scale(1.07, 1.07)', offset: 0.56 },
            { transform: 'scale(1, 1)' },
        ]) },
        { part: 'dial', ms: 560, delay: 0, easing: 'ease-out', frames: [
            { opacity: 1 },
            { opacity: 0.55, offset: 0.14 },
            { opacity: 1, offset: 0.4 },
            { opacity: 0.6, offset: 0.56 },
            { opacity: 1 },
        ] },
    ],
    // a shine sweeps across the trophy and sparkles on its rim
    shine: [
        { part: 'shine', ms: 560, delay: 0, easing: 'ease-in-out', frames: about('0px 0px', [
            { transform: 'translate(0px, 0px)', opacity: 1 },
            { transform: 'translate(15px, 0px)', opacity: 1, offset: 0.55 },
            { transform: 'translate(15px, 0px)', opacity: 0, offset: 0.68 },
            { transform: 'translate(0px, 0px)', opacity: 0, offset: 0.7 },
            { transform: 'translate(0px, 0px)', opacity: 1 },
        ]) },
        { part: 'spark', ms: 300, delay: 280, easing: 'ease-out', frames: about('46px 7.4px', [
            { transform: 'scale(0) rotate(0deg)', opacity: 0 },
            { transform: 'scale(1.3) rotate(45deg)', opacity: 1, offset: 0.45 },
            { transform: 'scale(0) rotate(90deg)', opacity: 0 },
        ]) },
    ],
};
