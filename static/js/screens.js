// screens.js — shows the container matching state.screen, hides the rest,
// and mirrors state.screen onto <body data-screen> as a CSS hook (the lab
// scene, frame and header placement of the play screen). The attribute is
// render output, written on every render and never read by any script.
// The boss (BACKLOG B-232) is the play scene: 'boss' shows #screen-play,
// and game.css keyed on body[data-screen="boss"] swaps its parts. On the
// play screen it also mirrors the round's game (state.round.game, BACKLOG
// B-233) onto <body data-game>, the same kind of CSS-only hook: game.css
// keyed on body[data-game="screw"] shows the screw puzzle's board and cup
// in place of the bench and the lever (BACKLOG B-236, B-248), and on
// body[data-game="runner"] the runner's track in the bench's place, the
// lever hidden and the robot's two layers lifted onto the track together
// (BACKLOG B-239; the same on body[data-game="letters"], the runner's
// letters mode, B-261, whose slots show on the rail from the start), and
// on body[data-game="sort"] the sorting bins in the
// bench's place and the card on the rail, the lever hidden (BACKLOG
// B-257), and on body[data-game="merge"] merge sorting's board in the
// bench's place, the lever hidden (BACKLOG B-265). Off the play screen
// there is none. The lab screen
// (BACKLOG B-253, the shop: 'lab') is a screen of its own, #screen-lab,
// and fades as any other.
//
// The screen fade (BACKLOG B-242, DESIGN "Motion"): on every change of
// state.screen, and as the page first shows the start screen, the veil
// (#screen-veil, a fixed layer of --bench-deep over the screens and under
// the header, the boost layer, a new game's crate and the frame; game.css)
// jumps to opaque and fades away in FADE.ms, with Web Animations. The new
// screen is shown at once under it (`display`, as before), so every render
// still measures a shown screen and the one-shots that start with it start
// as before, dimmed for their first 200 ms. The veil takes no taps. No
// fade between the play screen and the boss (they share #screen-play, and
// the boss's entrance has its own lights) and none on a re-render of the
// same screen (`fades`). The same fade under reduced motion: it is an
// opacity fade (DESIGN "Feedback"). Until screens.js first writes
// <body data-screen> the veil is opaque (game.css), so the page comes up
// out of the dark. FADE and fades are pure, no DOM; a Django test runs
// them, and renderScreens with a stand-in DOM, through node.

const SCREENS = {
    'start': 'screen-start',
    'theme': 'screen-theme',
    'stages': 'screen-stages',
    'play': 'screen-play',
    'round-end': 'screen-round-end',
    'gallery': 'screen-gallery',
    'boss': 'screen-play',
    'lab': 'screen-lab',
};

// The fade's numbers (starting values, DECISIONS 2026-12-15, B-242): the
// veil fades from opaque to clear over `ms`, eased by `ease` (DESIGN
// "Motion": 120–300 ms, ease-out).
export const FADE = { ms: 200, ease: 'ease-out' };

// Whether going from screen `prev` to screen `now` fades: a change of the
// container shown, so not the same screen again and not between 'play'
// and 'boss' (both #screen-play). `prev` null (nothing shown yet, the
// page's first render) fades.
export function fades(prev, now) {
    if (prev === now) return false;
    return SCREENS[prev] !== SCREENS[now];
}

// Render cache: the screen this module last showed (null before the first
// render), only to tell a change of screen from a re-render; nothing reads
// it as truth.
let shownScreen = null;
// DOM cache: the veil (#screen-veil), found on the first render.
let veil = null;

// The veil jumps to opaque and fades away; a fade still running is
// dropped first, so a quick second change starts from opaque again.
function fade() {
    if (!veil) veil = document.getElementById('screen-veil');
    if (!veil || typeof veil.animate !== 'function') return;
    for (const a of veil.getAnimations()) a.cancel();
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE.ms, easing: FADE.ease });
}

export function renderScreens(state) {
    const shown = SCREENS[state.screen];
    for (const id of new Set(Object.values(SCREENS))) {
        const el = document.getElementById(id);
        if (el) el.style.display = id === shown ? '' : 'none';
    }
    document.body.dataset.screen = state.screen;
    const game = state.screen === 'play' && state.round ? state.round.game : null;
    if (game) document.body.dataset.game = game;
    else delete document.body.dataset.game;
    if (fades(shownScreen, state.screen)) fade();
    shownScreen = state.screen;
}
