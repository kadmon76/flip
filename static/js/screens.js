// screens.js — shows the container matching state.screen, hides the rest,
// and mirrors state.screen onto <body data-screen> as a CSS hook (the lab
// scene, frame and header placement of the play screen). The attribute is
// render output, written on every render and never read by any script.
// The boss (BACKLOG B-232) is the play scene: 'boss' shows #screen-play,
// and game.css keyed on body[data-screen="boss"] swaps its parts. On the
// play screen it also mirrors the round's game (state.round.game, BACKLOG
// B-233) onto <body data-game>, the same kind of CSS-only hook: game.css
// keyed on body[data-game="screw"] shows the screw puzzle's panel and cup
// in place of the bench and the lever (BACKLOG B-236), and on
// body[data-game="runner"] the runner's track in the bench's place, the
// lever hidden and the robot's two layers lifted onto the track together
// (BACKLOG B-239). Off the play screen there is none.

const SCREENS = {
    'start': 'screen-start',
    'theme': 'screen-theme',
    'stages': 'screen-stages',
    'play': 'screen-play',
    'round-end': 'screen-round-end',
    'gallery': 'screen-gallery',
    'boss': 'screen-play',
};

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
}
