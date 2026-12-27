// main.js — wiring: theme selection and the theme's stage map (BACKLOG
// B-217: a theme card opens its stage screen, a station there starts a
// round of its stage), round flow (its progress recorded at the round
// end; the struggle help, BACKLOG B-220: after three words in a row that
// were not clean the next two are easier ones), the console controls
// (check dome, reset lever, speaker), the header's mute toggle, its music
// toggle (BACKLOG B-245) and the play screen's back button, the kid-idle
// timer, the dome-nudge timer and the press timer (BACKLOG B-226) for the
// robot and his voice's frames,
// the TV's lock (tv.js) and the picture's life after it (picture.js,
// BACKLOG B-221) with its win on a correct check (BACKLOG B-222; each
// word's own, from the theme's wins file, B-228, its sounds audio.js's),
// screen renders. The kid's gears (gears.js,
// BACKLOG B-218): a word's at its correct check, the round's at its end,
// kept in state.gears for the gear counters (cogs.js); and spent on boosts
// (BACKLOG B-219, boost.js, boosttray.js): the boost button, its tray and
// the boost itself, and on the lab's decorations (BACKLOG B-253: the lab
// screen, its bench the shop, onLab, onLabTap; labview.js). The round's bulbs (bulbs.js, BACKLOG B-231): 3 and the
// player's spare bulbs for the whole round, one off per wrong check; the
// round ends when the last goes off; a perfect round earns a spare. The
// boss at the end of every stage (BACKLOG B-232, boss.js; the thief bot,
// a memory game against his clock): started from the stage map's station
// of a cleared stage whose boss waits, or the round end's thief button;
// its beats (flip, pair, miss and his swap on every second one (BACKLOG
// B-247), a fake caught, a fake called
// out by a second tap (BACKLOG B-234), the ending, his escape) are timers
// here, its screen bossview.js's and bossfx.js's; a win's end card plays
// the part going into the theme's machine (BACKLOG B-249, machine.js,
// machinefx.js), a tap skipping it to its end.
// The game slot (BACKLOG B-233, games.js; PROGRESSION.md "Games"): a
// round plays one game, picked as it starts (round.game); the play
// screen's taps and each word's start reach it through PLAYS, and every
// game writes a word's result through settle and ends the round through
// onNext. Built: classic, the screw puzzle (BACKLOG B-248, screw.js: one
// board for the round, round.board, its bolts' taps onBolt; its board
// screwview.js's, its motion screwfx.js's), the runner's gates mode (BACKLOG B-239, runner.js: its
// lanes' taps are onLane and onSwipe, its rows' timers armRun's; its track
// runnerview.js's, its feel runnerfx.js's, B-240) and the sorting bins
// (BACKLOG B-257, sort.js: its cards from more than one theme's solved
// words, their data merged in state.data; a bin's tap or the card let go
// over it, onBin; a right drop settled at the TV's lock, onTuned; its bins
// and card sortview.js's, its feel sortfx.js's, B-258) and the runner's
// letters mode (BACKLOG B-261, letterrun.js: the runner's track, taps and
// row timers, each row's pass a letter caught or missed, letterPass; its
// gates of letter blocks runnerview.js's). A new game opens
// (BACKLOG B-237, newgame.js): its new-game moment, the crate, on the next
// stage map or round end
// (armCrate, startCrate; crate.js), and its first-time demo on the first
// word of the player's first round of it (state.demo; coach.js's mitten:
// on the screw puzzle it taps through onDemoTap, B-248; on the runner the
// word's first row waits for the kid's first tap while it shows the lane,
// onTuned, B-241; on the sorting bins it carries a ghost of the card into
// the right bin until the kid's first drop, whose first wrong one costs no
// bulb, onBin, B-259; on the runner's letters mode the word's first
// LETTERS.demoRows rows each wait for the kid's tap while it shows the
// right letter's lane, onTuned and lettersNext, its first wrong pass free,
// letterPass, B-263; on merge sorting, whose demo is the round's board, it
// carries a ghost of a card onto the other card of its theme until the
// kid's first join, which ends the demo and, wrong, costs no bulb, onJoin,
// mergeDemoOver, B-267).
// The days played (BACKLOG B-250, daily.js): a round reaching its end or
// a boss ending (won or lost) marks today played, for the streak and the
// day's box (state.daily). The day's box on the theme screen (BACKLOG
// B-254, daybox.js): a tap on a ready box saves its gift and opens it
// (onDayBox, state.dayGift), a tap on one not ready knocks (dayKnocks), a
// tap during its opening skips it (onDayGiftSkip).
// The lab's decorations (BACKLOG B-252, lab.js): the player's record in
// state.lab, which decorview.js draws around the TV on the play screen.
// The first time (BACKLOG B-255): the gears the kid had as the lab screen
// showed (onLab, lab.js afterSeen: the lab button glows for something new
// to buy), the robot's point at the glowing lab button noted once
// (armLabNudge) and the bench's ghost mitten ended by the kid's first tap
// on a decoration (onLabTap, coach.js labCoach).

import { state, setState, subscribe } from './state.js';
import { renderScreens } from './screens.js';
import { renderCard } from './card.js';
import { checkedWrong, returnAll, giveHint, afterHint, revealed } from './drag.js';
import { renderFeedback } from './feedback.js';
import { renderTv } from './tv.js';
import { renderPicture } from './picture.js';
import { winsUrl } from './wins.js';
import { renderControls, domeAction, canReset, speakerAction, PRESS_MS } from './controls.js';
import { speakWord, stopWord, init as initAudio, renderSound, loadMuted, saveMuted, loadMusic, saveMusic, voiceWave, peekLine, winSound, bossTick } from './audio.js';
import { starsFor } from './score.js';
import { renderCelebrate } from './celebrate.js';
import { add as addSticker, remove as removeSticker } from './stickers.js';
import { load as loadGears, add as addGears, spend as spendGears, isClean, wordGears, GEARS } from './gears.js';
import { renderGears } from './cogs.js';
import { boostOn, offered, pickable, canAfford, giveLetter, cleanUp, isBoosted, COSTS } from './boost.js';
import { renderBoost } from './boosttray.js';
import { renderGallery } from './gallery.js';
import { renderStageMap, nextCrate } from './stagemap.js';
import { renderFlaps } from './flaps.js';
import { renderRobot, renderTalk, idleWait, nudgeWait, pressWait, pressDue, wordKey, IDLE_MS, labNudgeDue } from './character.js';
import { stagesOf } from './stage.js';
import { pickRound, makeWord, swapForStruggle, solvedFirst } from './round.js';
import { wordsFor as missedWords, record as recordMissed } from './missed.js';
import { forTheme as progressFor, currentStage, record as recordProgress, load as loadProgress, stations, recordBoss, bossLossesOf } from './progress.js';
import { load as loadPlayers, add as addPlayer, select as selectPlayer, markTutored } from './players.js';
import { renderCoach, resetCoach, followCoach, demoCoach, labCoach } from './coach.js';
import { load as loadKeys, open as openTheme, record as recordKeys, isOpen, held as keysHeld } from './keys.js';
import { load as loadSpares, record as recordBulbs, startBulbs, afterCheck, missKind, roundOver, BULBS } from './bulbs.js';
import { renderLocks, padlock } from './locks.js';
import { rulesOf, dealDeck, judge, canDecline, declineOf, swapsOn, swapPick, swapCards, startClock, withEvent, hold, release, thiefAt, reachesAt,
    bossStars, pairGears, BOSS_GEARS, BEAT, KNOCK, PUSH, zapMs, pairMs, swapMs, fakeMs, entranceMs } from './boss.js';
import { renderBoss, renderBossClock } from './bossview.js';
import { renderBossFx } from './bossfx.js';
import { momentMs, isWhole } from './machine.js';
import { renderMachineFx } from './machinefx.js';
import { thiefFace } from './thief.js';
import { unlocked as unlockedGames, playable, pickGame, resultOf, CLASSIC, GAMES } from './games.js';
import { makeBoard, fitRound, demoFirst, boardWord, startWord, tapBolt, spelled, roundEnds, trayLeft, seeded } from './screw.js';
import { renderScrew } from './screwview.js';
import { renderScrewFx, fxView, fxPlan } from './screwfx.js';
import { runnerWord, startRow, steer, pass, nextRow, hintGate, revealRun, passAt, holdRow, resumeRow, RUN } from './runner.js';
import { renderRunner, renderRunClock } from './runnerview.js';
import { renderRunnerFx } from './runnerfx.js';
import { lettersWord, catchPass, letterNext, hintLetter, revealLetters, LETTERS } from './letterrun.js';
import { sortRound, sortWord, drop, hintBin, revealSort, mergeData, mergeWins } from './sort.js';
import { renderSort } from './sortview.js';
import { renderSortFx } from './sortfx.js';
import { mergeRound, makeBoard as mergeBoard, join as joinPiles, hintOn, revealOf, stop as stopBoard, done as boardDone, roundEnds as mergeEnds, pileAt, mergeWord, mergeWait } from './merge.js';
import { renderMerge } from './mergeview.js';
import { renderMergeFx } from './mergefx.js';
import { load as loadLastGame, record as recordGame } from './lastgame.js';
import { load as loadNewgame, markMoment, markDemo, newGames, needsDemo, freeMiss, nextGame } from './newgame.js';
import { renderCrate, crateScreen, CRATE } from './crate.js';
import { renderMenuRobot, renderMenuTalk } from './menurobot.js';
import { load as loadDaily, played as recordDay, dayOf } from './daily.js';
import { load as loadLab } from './lab.js';
import { save as saveLab, afterBuy, afterPlace, afterTakeDown, decorOf } from './lab.js';
// the day's box (BACKLOG B-254): its gift, saved at the tap (onDayBox)
import { open as openDay, boxState, giftFor, boxRand } from './daily.js';
import { afterGive, notOwned } from './lab.js';
// the first time (BACKLOG B-255): the gears seen in the lab, the robot's
// point at the glowing lab button, the bench's mitten
import { afterSeen, afterNudge, afterCoach } from './lab.js';
import { addSpare } from './bulbs.js';
import { renderDayBox, DAY_BOX } from './daybox.js';
import { renderLab, benchTap, spotTarget } from './labview.js';
import { renderPlayDecor } from './decorview.js';
// The save modules' keys, for the first player to take over the saves
// made before players existed (players.js add); each key stays named only
// in its own module.
import { KEY as STICKERS_KEY } from './stickers.js';
import { KEY as GEARS_KEY } from './gears.js';
import { KEY as MISSED_KEY } from './missed.js';
import { KEY as PROGRESS_KEY } from './progress.js';
import { renderStart, renderPlayerButton } from './start.js';

const $ = (id) => document.getElementById(id);

const ROUND_SIZE = 5;
let tileSeq = 0;

// A fresh tile id for round.js makeWord, unique over the session (card.js
// keys the DOM tiles by id).
const newTileId = () => `t${++tileSeq}`;

// --- Theme screen ---

// themes.json shape: { "animals": "/static/data/animals.json", ... }.
// Each data file: { "duck": { image, audio, stage }, ... }; the
// theme card shows the image of the first word (the theme's picture),
// and the gallery (gallery.js) lists every word, so each theme keeps its
// word list; and its stages (stage.js stagesOf: the stages its data has
// words in, in order), for the bulbs on its card and its stage map
// (BACKLOG B-217).
async function loadThemes() {
    const index = await fetch('/static/config/themes.json').then((r) => r.json());
    const themes = await Promise.all(Object.entries(index).map(async ([name, dataUrl]) => {
        const data = await fetch(dataUrl).then((r) => r.json());
        const words = Object.keys(data).map((word) => ({ word, image: data[word].image }));
        return { name, dataUrl, image: words.length ? words[0].image : null, words, stages: stagesOf(data) };
    }));
    setState({ themes });
}

// The stages a theme has cleared, from state.progress (progress.js
// load(), BACKLOG B-217); none for a theme never finished.
function clearedOf(state, name) {
    const progress = (state.progress || {})[name];
    return progress && Array.isArray(progress.cleared) ? progress.cleared : [];
}

// DOM cache: the themes array the buttons were last built from. Not game
// state; the buttons are rebuilt whenever state.themes is replaced.
let builtThemes = null;

// One cream card per theme showing the theme's picture, not its name
// (DESIGN "Other screens (interim)"); the name is only the aria-label.
// Under the picture, the theme's progress as a small row of bulbs, one
// per stage, lit when cleared (BACKLOG B-217, renderStageBulbs); the
// rows are updated in place on every render, so they follow
// state.progress. A tap opens the theme's stage screen.
function renderThemeButtons(state) {
    const container = $('theme-buttons');
    if (state.themes !== builtThemes) {
        builtThemes = state.themes;
        container.innerHTML = '';
        for (const theme of state.themes) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'theme-btn panel';
            btn.dataset.theme = theme.name;
            btn.setAttribute('aria-label', theme.name);
            if (theme.image) {
                const img = document.createElement('img');
                img.src = theme.image;
                img.alt = '';
                btn.appendChild(img);
            }
            // shown while the theme is locked (locks.js, keys.js)
            btn.appendChild(padlock());
            const row = document.createElement('span');
            row.className = 'stage-bulbs';
            row.setAttribute('aria-hidden', 'true');
            btn.appendChild(row);
            btn.addEventListener('click', () => onTheme(theme));
            container.appendChild(btn);
        }
    }
    state.themes.forEach((theme, i) => {
        renderStageBulbs(container.children[i].lastElementChild, theme.stages || [], clearedOf(state, theme.name));
    });
}

// --- Start screen: who's playing (human, 2026-10-24; players.js, start.js) ---

// A player starts: the theme screen with their own saves (players.js
// keyOf scopes the save modules to the current player), and the robot's
// greeting (character.js greet, on the start -> theme change). The tap
// that got here is the first gesture, so his voice can play.
function startAs(players) {
    setState({
        screen: 'theme', players: players.list, player: players.current, picking: false, naming: null, theme: null,
        progress: loadProgress(), gears: loadGears(), keys: loadKeys(), newgame: loadNewgame(), daily: loadDaily(),
        lab: loadLab(), labPreview: null, dayGift: null,
    });
}

function onPlayer(id) {
    if (state.screen !== 'start') return;
    const players = selectPlayer(id);
    if (players) startAs(players);
}

function onNewPlayer() {
    if (state.screen !== 'start') return;
    setState({ picking: true });
}

// A picture picked: the name step for it (start.js), the kid types their
// name (human, 2026-10-24).
function onPickPic(pic) {
    if (state.screen !== 'start') return;
    setState({ naming: pic });
}

// Go on the name step (or the keyboard's enter): a new player with the
// picture and the typed name (players.js cleans it; it may be empty),
// playing at once. The first player on the device takes over the saves
// made before players existed. The field's text is read only here, at
// the tap, as the kid's input; it is not game state.
function onNameOk() {
    if (state.screen !== 'start' || !state.naming) return;
    const name = $('player-name').value;
    const players = addPlayer(state.naming, [STICKERS_KEY, PROGRESS_KEY, GEARS_KEY, MISSED_KEY], name);
    if (players) startAs(players);
}

function onNameBack() {
    if (state.screen !== 'start') return;
    setState({ naming: null });
}

function onPickBack() {
    if (state.screen !== 'start') return;
    setState({ picking: false });
}

// The first word's tutorial (coach.js; human, 2026-10-24): for a player
// who has not seen it and has solved no word yet (a kid with progress
// from before players knows the game), on the first word of their round.
function needsTutorial() {
    const me = (state.players || []).find((p) => p.id === state.player);
    if (!me || me.tutored) return false;
    return Object.values(state.progress || {}).every((t) => !t || !Array.isArray(t.solved) || t.solved.length === 0);
}

// The tutorial's word is answered (correct or revealed): it never comes
// back for this player.
function tutorialSeen() {
    if (!state.tutorial) return;
    const players = markTutored(state.player);
    if (players) setState({ players: players.list });
}

// A new game's demo word is answered (correct or revealed; BACKLOG B-237):
// its demo never comes back for this player (newgame.js markDemo).
function demoSeen() {
    if (!state.demo) return;
    setState({ newgame: markDemo(state.round.game) });
}

// The theme screen's player button: back to the start screen, to switch.
function onSwitchPlayer() {
    if (state.screen !== 'theme') return;
    setState({ screen: 'start', picking: false, naming: null, players: loadPlayers().list });
}

const START = { onPlayer, onNew: onNewPlayer, onPick: onPickPic, onPickBack };

// --- Stage screen (BACKLOG B-217, stagemap.js) ---

// A theme card opens the theme's stage map; no round starts yet. A
// locked theme's card (keys.js; human, 2026-10-24) opens the theme
// instead while the kid holds a key: the key is used, the padlock pops
// off (celebrate.js) and the robot says his theme-open line; the kid taps
// again to play it. With no key, a locked card does nothing.
function onTheme(theme) {
    if (state.screen !== 'theme') return;
    if (!isOpen(theme.name, state.keys, state.progress)) {
        if (keysHeld(state.keys, state.progress) > 0) setState({ keys: openTheme(theme.name, state.progress) });
        return;
    }
    setState({ screen: 'stages', theme: theme.name });
}

// A station: a round of its stage, if the stage is open (cleared, or the
// theme's current stage; progress.js stations, from the same
// state.progress the map shows); a cleared stage whose boss is not beaten
// yet starts its boss instead (BACKLOG B-232: the thief on its station).
// A not-open station is disabled anyway.
function onStation(stage) {
    if (state.screen !== 'stages') return;
    const theme = state.themes.find((t) => t.name === state.theme);
    if (!theme) return;
    const station = stations(theme.stages, state.progress[theme.name]).find((s) => s.stage === stage && s.open);
    if (!station) return;
    if (station.boss) startBoss(theme, stage);
    else startRound(theme, stage);
}

// The theme's wins file (BACKLOG B-228: each word's own win, wins.js), at
// wins.js winsUrl beside its data file, or null when it has none (a
// missing or broken file is none: those words play the shared win).
function loadWins(dataUrl) {
    const url = winsUrl(dataUrl);
    if (!url) return Promise.resolve(null);
    try {
        return fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    } catch (e) {
        return Promise.resolve(null);
    }
}

// The data and wins files of a sorting round's bins (BACKLOG B-257):
// `data` and `wins` the round's theme's, the other bins' fetched (their
// themes' dataUrl, state.themes), each wins file or none (loadWins):
// { data, wins }, every card's entry in one (sort.js mergeData,
// mergeWins), or null when a data file cannot be fetched.
async function sortFiles(bins, name, data, wins) {
    const others = bins.filter((t) => t !== name).map((t) => (state.themes || []).find((r) => r.name === t));
    if (others.some((t) => !t || !t.dataUrl)) return null;
    try {
        const files = await Promise.all(others.map((t) => Promise.all([fetch(t.dataUrl).then((r) => r.json()), loadWins(t.dataUrl)])));
        return { data: mergeData(data, files.map((f) => f[0])), wins: mergeWins(wins, files.map((f) => f[1])) };
    } catch (e) {
        return null;
    }
}

// `chosen`: the stage picked on the stage map (BACKLOG B-217); none for
// play again, which plays the theme's current stage.
async function startRound({ name, dataUrl }, chosen = null) {
    // One round at a time: while the data file of a round just started is
    // on its way, another tap (a second tap on a station, or play again)
    // starts nothing (BACKLOG B-209, review fix).
    if (state.startingRound) return;
    // Where the tap came from: the theme's stage screen (a station) or
    // its round end (play again).
    const from = state.screen;
    setState({ startingRound: true });
    // data shape: { "duck": { image, audio, stage, break }, ... }; the
    // theme's wins file (BACKLOG B-228) comes with it, or none
    const winsFile = loadWins(dataUrl);
    let data;
    try {
        data = await fetch(dataUrl).then((r) => r.json());
    } catch (e) {
        setState({ startingRound: false });
        throw e;
    }
    const wins = await winsFile;
    // The kid left while the data file was on its way (the stage screen's
    // back arrow, the round end's themes, then maybe another theme's
    // card): no round starts (BACKLOG B-217, review fix).
    if (state.screen !== from || state.theme !== name) {
        setState({ startingRound: false });
        return;
    }
    // The round's stage (BACKLOG B-216, B-217; round.stage below, fixed
    // for the round): the stage picked on the stage map (a cleared stage,
    // replayed, or the current one), else the theme's current stage, the
    // first of the stages its data has words in that the kid has not
    // cleared, or whose boss is not beaten yet (BACKLOG B-232: the boss
    // guards the next stage; progress.js currentStage; all done: the last
    // one), so after a clear, play again replays the stage until its boss
    // is beaten, then starts the next one. A replay of a
    // cleared stage records its solved words at the round end and clears
    // nothing new (progress.js afterRound). Its rules (stage.js
    // stageRules) start every word of the round (round.js makeWord): on
    // stage 1 the first letter is given, on stages 3-5 extra letters lie
    // on the bench. The words (round.js pickRound, PROGRESSION.md
    // "Rounds"): up to two of the words this theme's earlier rounds
    // missed come back, in random places, if their stage is this one or
    // an earlier one (missed.js; BACKLOG B-208; human 2026-10-25), then
    // the stage's words not yet solved (progress.js), its solved words,
    // the earlier stages' words, and only while places are left the later
    // stages'.
    // A long word's `break` (BACKLOG B-213) says where its slots go to a
    // second row (round.js makeWord, layout.js slotLayout).
    const progress = progressFor(name);
    const stage = chosen === null ? currentStage(data, progress) : chosen;
    // The round's game (BACKLOG B-233, games.js pickGame; PROGRESSION.md
    // "Games"), fixed for the round (round.game): mostly classic, now and
    // then another game the player has unlocked (games.js unlocked, by the
    // stages open in any theme, state.progress; playable), never two
    // recognition rounds in a row and never the same game other than
    // classic twice (the last round's game, lastgame.js, kept per player
    // and recorded now); a game whose new-game moment the player has had
    // stays theirs whatever stage it opens at now (newgame.js moments,
    // BACKLOG B-239). The tutorial word's round is always classic. The
    // game's first word starts through the slot (PLAYS). A game whose words
    // are the solved words ('solved') plays only once the player has enough
    // of them (games.js playable, with state.themes: the sorting bins, BACKLOG
    // B-257, want two themes of 3 solved words each; merge sorting, B-265,
    // as well) and brings its own words: the sorting bins' and merge
    // sorting's below.
    const tutorial = needsTutorial();
    const had = state.newgame ? state.newgame.moments : [];
    let game = tutorial ? CLASSIC : pickGame(playable(unlockedGames(state.progress, state.themes, GAMES, had), state.progress, GAMES, state.themes), loadLastGame());
    const pick = (size) => pickRound(data, size, stage, missedWords(name), progress.solved);
    // The screw puzzle's round (BACKLOG B-248): its words all go on one
    // board, so it has as many as fit (screw.js fitRound: 5, else 4, down
    // to 2, picked as any round's are); a stage whose words fit two at
    // most on no board plays classic instead.
    const fitted = game === 'screw' ? fitRound(pick, stage) : null;
    if (game === 'screw' && !fitted) game = CLASSIC;
    // The sorting bins' round (BACKLOG B-257, sort.js sortRound): its bins
    // (the themes with 3 solved words, in the theme screen's order) and its
    // cards, the player's solved words of those themes, the round's theme's
    // first; none when the round's theme has no bin (classic then). The
    // other bins' data and wins files are fetched now (sortFiles), so
    // state.data and state.wins hold every card's entry (mergeData,
    // mergeWins; the TV, the picture's life and his voice read a word
    // there); progress.js and keys.js read the round's theme's own data
    // (round.themeData). A file that cannot be fetched plays classic.
    const sorting = game === 'sort' ? sortRound(state.progress, state.themes, name, Math.random) : null;
    let files = null;
    if (sorting) {
        files = await sortFiles(sorting.bins, name, data, wins);
        if (state.screen !== from || state.theme !== name) {
            setState({ startingRound: false });
            return;
        }
    }
    if (game === 'sort' && !files) game = CLASSIC;
    // Merge sorting's round (BACKLOG B-265, merge.js mergeRound): its five
    // cards, 3 solved words of the round's theme and 2 of one other theme
    // with a sorting bin (sort.js binThemes); none when the round's theme
    // has no bin (classic then). The other theme's data and wins files are
    // fetched as a sorting round's are (sortFiles), so state.data and
    // state.wins hold every card's entry; progress.js and keys.js read the
    // round's theme's own data (round.themeData). A file that cannot be
    // fetched plays classic.
    const merging = game === 'merge' ? mergeRound(state.progress, state.themes, name, Math.random) : null;
    if (merging) {
        files = await sortFiles(merging.themes, name, data, wins);
        if (state.screen !== from || state.theme !== name) {
            setState({ startingRound: false });
            return;
        }
    }
    if (game === 'merge' && !files) game = CLASSIC;
    recordGame(game);
    // The player's first round of a new game with a demo (BACKLOG B-237,
    // B-241, B-259, B-263, B-267; newgame.js needsDemo: the screw puzzle,
    // the runner, the sorting bins, the runner's letters mode, merge
    // sorting): its first word is the game's demo (coach.js demoCoach;
    // merge sorting's is its board until the kid's first join, onJoin).
    const demo = !tutorial && needsDemo(state.newgame, game);
    // The screw puzzle's demo round (BACKLOG B-248, DECISIONS 2026-12-19)
    // serves first a word with at least 4 letters to place (screw.js
    // demoFirst), so the demo's taps leave the kid letters to place; the
    // board below is made for the words in the order they are served.
    const served = game === 'screw' && demo ? demoFirst(fitted, stage) : fitted;
    // a sorting round's words are its cards, each with its theme (its bin);
    // so are merge sorting's (BACKLOG B-265), in the order they are dealt
    // into the board's places
    const dealt = files
        ? (sorting || merging).words.map(({ word, theme }) => ({ word, theme, image: files.data[word].image, audio: files.data[word].audio, break: files.data[word].break }))
        : (served || pick(ROUND_SIZE)).map((word) => ({ word, image: data[word].image, audio: data[word].audio, break: data[word].break }));
    // the letters mode's (BACKLOG B-261) are the round's, picked as
    // classic's, played with the words the kid has solved first (round.js
    // solvedFirst, progress.js `solved` of the round's theme), so the kid
    // learns the speed on words already spelled
    const words = game === 'letters' ? solvedFirst(dealt, progress.solved) : dealt;
    // The round's bulbs (BACKLOG B-231, bulbs.js startBulbs): 3 and the
    // player's spare bulbs, for the whole round (state.lives, the ones
    // still lit; round.bulbs, how many the TV shows). In the screw puzzle
    // they are its tray's slots (BACKLOG B-248).
    const bulbs = startBulbs(loadSpares());
    // The screw puzzle's board (BACKLOG B-248, screw.js makeBoard): every
    // letter of the round's words, made from a seed drawn now (`seed`, so
    // a board can be made again), won with this tray in more than one way;
    // for the first-time demo, with its bolts free (coach.js screwCoach).
    // The debug output says how many ways the solver found.
    let board = null;
    if (game === 'screw') {
        const seed = Math.floor(Math.random() * 4294967296);
        board = { ...makeBoard(words, stage, seeded(seed), { tray: bulbs, demo, newId: newTileId }), seed };
        console.debug('flip: screw board', { ways: board.ways, layers: board.layers, tries: board.tries, words: board.words, seed });
    }
    // Merge sorting's board (BACKLOG B-265, merge.js makeBoard): a pile of
    // one card per word, word i in place i; main.js keeps on it the joins
    // made so far (`joins`) and the last one (`last`: its kind, 'right',
    // 'wrong' or 'reveal', and its places), which the lamps and the robot
    // read (`missed`: the card a wrong join missed, or that a reveal flew).
    if (game === 'merge') board = { ...mergeBoard(words), joins: 0, last: null };
    const round = { index: 0, size: words.length, stage, bulbs, results: [], cleared: [], justCleared: false, keyEarned: false, spareEarned: false, game };
    // a sorting round's bins (BACKLOG B-257)
    const bins = files && sorting ? sorting.bins : null;
    stopWord();
    setState({
        theme: name,
        // a sorting round's: every card's entry (BACKLOG B-257), its
        // theme's own data kept in round.themeData (merge sorting's too,
        // BACKLOG B-265, with its board)
        data: files ? files.data : data,
        wins: files ? files.wins : wins,
        words,
        screen: 'play',
        round: { ...round, ...(board ? { board } : {}), ...(files ? { bins, themeData: data } : {}) },
        // the runner's words (BACKLOG B-239) take their gates' words from
        // the theme's data, and he starts a round in the middle lane (also
        // in the letters mode's, BACKLOG B-261); the sorting bins' (BACKLOG
        // B-257) the round's bins; merge sorting's (BACKLOG B-265) is its
        // waiting turn (merge.js mergeWait: the TV off until an answer)
        current: playOf(game).word(words[0], stage, { data, lane: 1, bins }),
        tutorial,
        demo,
        lives: bulbs,
        pressed: null,
        speaking: false,
        roundsStarted: state.roundsStarted + 1,
        lastInput: performance.now(),
        idleBeat: null,
        nudges: 0,
        filledNudged: false,
        tuned: false,
        boostMenu: null,
        startingRound: false,
    });
    armIdle();
}

// --- The game slot (BACKLOG B-233, games.js) ---

// What each game of games.js GAMES plays: how a word of it starts
// (`word(entry, stage, { data, lane })`: its `current`; `data` the theme's
// data file, `lane` the robot's lane on the word before, which only the
// runner reads) and the play screen's taps it handles. Classic: its words
// are round.js makeWord's, its taps the console's (the dome, the lever, the
// speaker) and the boosts' (the boost button, its tray, its glowing slots
// and its scrim). The screw puzzle (BACKLOG B-248): its words are screw.js
// boardWord's, their letters on the round's one board (round.board, made
// by startRound), each word's start snapping in the tray's letters that
// are its first (`begin`, screwBegin), its taps a bolt's (onBolt), the
// speaker and the dome as "next" only (a word is spelled by its bolts); no
// lever and no boosts (games.js boostsOff); its round ends when a letter
// finds the tray full (`over`, screw.js roundEnds, in place of bulbs.js
// roundOver), and keeps its words (`keepsWords`: no struggle swap, the
// board holds their letters). The runner (BACKLOG B-239):
// its words are runner.js runnerWord's, its first row's words and lanes
// drawn from a seed drawn per word (`seed`), each later row's lanes at
// random (runNext), his lane carried from the word before; its taps a lane's (onLane: a tap on a lane, onSwipe: a swipe or
// an arrow key, a lane up or down), the speaker and the dome as "next"
// only (a word is answered by the gate he runs through); no lever and no
// boosts. The sorting bins (BACKLOG B-257): its words are sort.js
// sortWord's, each with the round's bins (round.bins); its taps a bin's
// (onBin: a tap on a bin's column, or the card let go over one), the
// speaker and the dome as "next" only (a word is answered by the bin its
// card goes into); no lever and no boosts; it keeps its words (`keepsWords`:
// no struggle swap, its cards are the player's solved words already).
// The runner's letters mode (BACKLOG B-261, letterrun.js): its words are
// letterrun.js lettersWord's, drawn from a seed per word as the runner's,
// his lane carried from the word before; its taps the runner's (a lane, a
// swipe or an arrow key, the speaker, the dome as "next" only: the word is
// spelled by the letters he catches); its rows' timers the runner's
// (armRun, keyed on the round's game: its passes letterPass, letterrun.js
// catchPass, its next rows lettersNext, letterNext, LETTERS.catchGapMs
// after a caught letter and RUN.gapMs after a wrong or idle pass,
// letterGap); no lever and no boosts; it has no `keepsWords`, so the
// struggle swap works as in classic. Merge sorting (BACKLOG B-265,
// merge.js): its words are the cards on the round's board (round.board,
// made by startRound), and `current` is the word on the TV, a turn per
// answer (mergeWait's before the first, then mergeWord's for each join's
// first answered word); its taps a join's (onJoin: a pile let go over
// another pile's place), a card's (onMergeCard: a tap on a card or a crate
// says its front card's word), the speaker (the word on the TV) and the
// dome as "next" only (onMergeDome: once the board is done or stopped); no
// lever and no boosts; it keeps its words (`keepsWords`: its cards are
// solved words), writes its own results as its words are answered
// (`ownsResults`: onNext writes none for the turn on the TV, and the
// cards not joined get none), and its round ends when the board is done or
// stopped or no bulb is left (`over`, merge.js roundEnds).
// Every game of GAMES has an entry; a later game adds its own.
const PLAYS = {
    classic: {
        word: (entry, stage) => makeWord(entry, stage, newTileId),
        dome: onDome,
        lever: onLever,
        speak: onSpeak,
        boost: onBoost,
        boostPick: onBoostPick,
        boostSlot: onBoostSlot,
        boostClose: onBoostClose,
    },
    screw: {
        word: (entry, stage) => boardWord(entry, stage, newTileId),
        begin: screwBegin,
        bolt: onBolt,
        speak: onSpeak,
        dome: onScrewDome,
        over: () => roundEnds(state.current, state.round.index, state.round.size),
        keepsWords: true,
    },
    runner: {
        word: runnerPlayWord,
        lane: onLane,
        swipe: onSwipe,
        speak: onSpeak,
        dome: onRunnerDome,
    },
    sort: {
        word: sortPlayWord,
        bin: onBin,
        speak: onSpeak,
        dome: onSortDome,
        keepsWords: true,
    },
    letters: {
        word: lettersPlayWord,
        lane: onLane,
        swipe: onSwipe,
        speak: onSpeak,
        dome: onRunnerDome,
    },
    merge: {
        word: () => mergeWait(newTileId),
        join: onJoin,
        card: onMergeCard,
        speak: onSpeak,
        dome: onMergeDome,
        over: () => mergeEnds(state.round.board, state.lives),
        keepsWords: true,
        ownsResults: true,
    },
};

// The play of `game` (PLAYS); classic's for a game it has no entry for,
// and with no round in play (round.game null), where its taps find no
// round and do nothing, as before the slot.
function playOf(game) {
    return PLAYS[game] || PLAYS[CLASSIC];
}

// A tap on the play screen, handed to the round's game (round.game):
// its handler `name` with `args`, if it has one.
function tap(name, ...args) {
    const play = playOf(state.round.game);
    if (play[name]) play[name](...args);
}

// The one way every game writes a word's result (BACKLOG B-233): into
// round.results at the round's index (a wrong check's result is replaced
// by the word's next check), made by games.js resultOf from exactly
// classic's fields (word, correct, clean, boosted; a game that gives no
// `clean` or `boosted` gets false; a recognition game's result also gets
// counts: false). A correct word earns what it
// always did, now: its sticker when it is clean and counts (stickers.js
// add, PROGRESSION.md "Repetition and stickers": newSticker, true only if
// the book did not have it yet; never for a word that took a miss or a
// boost, BACKLOG B-218, B-219, nor for a recognition game's) and its gears
// (gears.js wordGears: 1, and 1 more when clean, a recognition game's
// too), so a round left with the back button keeps them (B-201 takes back
// only its stickers). Returns the patch for the game's own setState: the
// round with its results and, on a correct word, the gear count after
// them (celebrate.js flies cogs to it). Every game then ends the word
// with onNext, which ends the round as it always did (bulbs.js roundOver).
// A sorting word's result also carries its `theme` (BACKLOG B-257: its
// card's, which missed.js records it under; merge sorting's too, B-265).
// `round` is the round it writes into (state.round unless given: merge
// sorting writes the two words of one join one after the other, B-265).
function settle({ word, correct, clean = false, boosted = false, theme = null }, round = state.round) {
    const results = [...round.results];
    const result = resultOf(round.game, theme ? { word, correct, clean, boosted, theme } : { word, correct, clean, boosted });
    results[round.index] = result;
    if (!result.correct) return { round: { ...round, results } };
    result.newSticker = result.clean && result.counts !== false && addSticker(state.theme, result.word);
    return { round: { ...round, results }, gears: addGears(wordGears(result)) };
}

// --- The screw puzzle (BACKLOG B-248, screw.js; PROGRESSION.md "Games") ---

// The dome on the screw puzzle: "next" only, once the word is answered or
// stuck (its bolts spell it; controls.js domeAction has no 'check' for a
// screw word, so the dome is unlit until then).
function onScrewDome() {
    if (domeAction(state.current) === 'next') onDome();
}

// The board and the word after a tap (screw.js tapBolt) or a word's start
// (startWord): into state together, the bulbs lit the tray's free slots
// (screw.js trayLeft); a word its letters have spelled is settled.
function screwMove(before, moved) {
    setState({ round: { ...state.round, board: moved.board }, current: moved.current, lives: trayLeft(moved.board) });
    if (spelled(moved.current)) settleSpelled(before, moved.current);
}

// A tap on a bolt (screw.js tapBolt): a plain bolt goes to the cup, the
// word's next letter to its slot, any other letter to the tray (its bulb
// off; the first one on a new game's demo word costs the word nothing,
// BACKLOG B-237, newgame.js freeMiss), and the tray's letters that are now
// the next ones snap in (screwMove). A letter that finds the tray full
// sticks: the word's result is written as not correct (settle) and the
// round ends after it (onNext, through PLAYS.screw.over); no hint, no
// reveal. A covered bolt, or a tap while the word is not in play (spelled,
// answered or stuck), does nothing.
function onBolt(boltId) {
    const { current, round } = state;
    if (state.screen !== 'play' || state.pressed || !current.screw || !round.board) return;
    const before = fxView(round.board, current, round.index);
    const tapped = tapBolt(round.board, current, boltId, { free: freeMiss(state.demo, current.trays) });
    if (tapped.kind === 'none' || tapped.kind === 'covered') return;
    if (tapped.kind === 'stuck') {
        setState({ ...settle({ word: current.word, correct: false }), current: tapped.current });
        demoSeen();
        armNudge();
        return;
    }
    screwMove(before, tapped);
}

// A new word on the board (PLAYS.screw.begin, right after onNext shows it):
// the tray's letters that are its first ones snap into its slots (screw.js
// startWord), in their own setState so the motion and the robot see them
// come.
function screwBegin() {
    const { current, round } = state;
    if (!current.screw || !round.board) return;
    const before = fxView(round.board, current, round.index);
    const begun = startWord(round.board, current);
    if (begun.snapped.length) screwMove(before, begun);
}

// A screw word whose slots are all filled (`word`, after the board view
// `before`) is settled as classic's correct check (onCheck): its result
// through settle (clean when no letter went to the tray while it was on
// the TV, but a demo's first: gears.js isClean with its misses; no boosts
// on this game), so its sticker when clean and its gears, and the word
// 'correct' (the TV's win, the robot's correct moment, the dome "next").
// Not at once: when its last letter has landed (screwfx.js fxPlan's
// length), if the word is still the one on the screen; meanwhile the dome
// stays unlit and its bolts take no tap.
function settleSpelled(before, word) {
    const wait = fxPlan(before, fxView(state.round.board, word, state.round.index)).length;
    setTimeout(() => {
        if (state.screen !== 'play' || state.current !== word) return;
        const settled = settle({ word: word.word, correct: true, clean: isClean(true, word.misses || 0, false), boosted: false });
        setState({ ...settled, current: { ...word, status: 'correct' } });
        demoSeen();
        armNudge();
    }, wait);
}

// --- The runner, gates mode (BACKLOG B-239, runner.js; PROGRESSION.md "Games") ---

// A runner word: runner.js runnerWord with its row's words and lanes drawn
// from a seed drawn now (`seed`, kept on the word), its gates' words from
// the theme's data, his lane the one he was in on the word before (the
// middle one as a round starts).
function runnerPlayWord(entry, stage, { data, lane } = {}) {
    const seed = Math.floor(Math.random() * 4294967296);
    return { ...runnerWord(entry, data || state.data || {}, stage, newTileId, seeded(seed), lane), seed };
}

// The dome on the runner: "next" only, once the word is answered (its gate
// answers it; controls.js domeAction has no 'check' for a runner word), as
// the screw puzzle's.
function onRunnerDome() {
    if (domeAction(state.current) === 'next') onDome();
}

// A tap on lane `lane` (runnerview.js): he slides there and the row knows
// the kid steered (runner.js steer); a row waiting at the right edge (after
// a row nobody steered, or a new game's demo word's first row, BACKLOG
// B-241) starts rolling now. Nothing once the word is answered.
function onLane(lane) {
    const { current } = state;
    if (state.screen !== 'play' || !current.row) return;
    const steered = steer(current, lane, performance.now());
    if (steered !== current) setState({ current: steered });
}

// A swipe up (-1) or down (1) on the track, or the arrow keys: one lane
// from his.
function onSwipe(dir) {
    const { current } = state;
    if (state.screen !== 'play' || !current.row) return;
    onLane(Math.max(0, Math.min(RUN.lanes - 1, current.lane + dir)));
}

// Memo (CLAUDE.md "Subscribers may keep a memo"): the runner row this
// subscriber last heard, so only a new one arms its timer. Overwritten on
// every setState; never read by another module.
let rowHeard = null;

// The row's timers (runner.js's clock), keyed on the round's game (the
// runner's gates mode, BACKLOG B-239, or its letters mode, B-261): on every
// new row of a runner word on the play screen (it started, waits, was
// steered into, held, resumed, passed), its pass at passAt (runPass; on a
// letters round letterPass), or, once it has passed and the word is not
// answered, the next row after its gap (runNext, RUN.gapMs after the pass;
// on a letters round lettersNext, letterGap: LETTERS.catchGapMs after a
// caught letter, else RUN.gapMs). A row waiting for a tap, or held while
// the page is hidden (onRunAway), has no passAt and arms nothing; its next
// state arms its own. Each timer drops out when its row is no longer the
// word's (a new row, a new word, another screen): the row lives in the
// timer's own closure, as bossLater's beat.
function armRun(s) {
    const row = s.screen === 'play' && s.current.row ? s.current.row : null;
    if (row === rowHeard) return;
    rowHeard = row;
    if (!row) return;
    const answered = s.current.status === 'correct' || s.current.status === 'revealed';
    if (row.passed && answered) return;
    const reach = passAt(row);
    if (reach === null) return;
    const letters = s.round.game === 'letters';
    const at = row.passed ? reach + (letters ? letterGap(s.current) : RUN.gapMs) : reach;
    const due = () => {
        if (state.screen !== 'play' || state.current.row !== row) return;
        const wait = at - performance.now();
        if (wait > 0) {
            setTimeout(due, Math.max(16, wait));
            return;
        }
        if (row.passed) (letters ? lettersNext : runNext)();
        else (letters ? letterPass : runPass)();
    };
    setTimeout(due, Math.max(0, at - performance.now()));
}

// The row reaches him (runner.js pass). The right gate: the word is
// settled as classic's correct check is (its result through settle:
// clean when it had no miss of its own, gears.js isClean; no boosts on this
// game; a recognition game's result, counts: false, so its gears but no
// sticker and not solved), in the same setState as its letters in the
// slots. Another gate he was steered into is classic's wrong check: one of
// the round's bulbs off (bulbs.js afterCheck; none on the tutorial word,
// nor on the runner's demo word's first wrong pass, BACKLOG B-241,
// newgame.js freeMiss), the word's own misses one more, its result written
// as not correct (settle); its second
// miss brings his hint, the right sign glowing on every row from then on
// (runner.js hintGate, in the same setState), its third, or the round's
// last bulb gone, reveals it (runner.js revealRun: he takes the right lane
// himself; the round then ends after it, onNext). Nobody steering: nothing
// is counted. `lastPass` keeps the row and the lane of the pass and its
// kind, for the signs (runnerview.js).
function runPass() {
    const { current, lives } = state;
    const { kind, current: passed } = pass(current);
    if (kind === 'none') return;
    const lastPass = { seq: passed.row.seq, lane: passed.lane, kind };
    if (kind === 'right') {
        const misses = passed.misses || 0;
        const settled = settle({ word: passed.word, correct: true, clean: isClean(true, misses, false), boosted: false });
        setState({ ...settled, current: { ...passed, lastPass, status: 'correct' } });
        tutorialSeen();
        demoSeen();
        armNudge();
        return;
    }
    if (kind === 'idle') {
        setState({ current: { ...passed, lastPass } });
        return;
    }
    const misses = (current.misses || 0) + 1;
    const left = afterCheck(lives, false, state.tutorial || freeMiss(state.demo, current.misses));
    const miss = missKind(misses, left);
    const settled = settle({ word: current.word, correct: false });
    const word = { ...passed, misses, lastPass };
    if (miss === 'reveal') {
        setState({ lives: left, ...settled, current: revealRun(word) });
        tutorialSeen();
        demoSeen();
        armNudge();
        return;
    }
    setState({ lives: left, ...settled, current: miss === 'hint' ? hintGate(word) : word });
}

// RUN.gapMs after a row passed him without answering the word: the next
// row of the same words, the lanes shuffled again (runner.js nextRow). After
// a wrong gate it rolls at once; after a row nobody steered it waits at the
// right edge for a tap, unless the kid tapped a lane since (`steered`):
// then it rolls at once too, so that tap is not lost.
function runNext() {
    const { current } = state;
    const next = nextRow(current, performance.now(), Math.random, { wait: !current.steered });
    if (next !== current) setState({ current: next });
}

// The page hidden (another app, the phone locked): the row stands still
// until it shows again (runner.js holdRow, resumeRow), so no row passes him
// away from it; its timers drop out and the resumed row arms its own.
function onRunAway(hidden) {
    const { current } = state;
    if (state.screen !== 'play' || !current.row || current.status === 'correct' || current.status === 'revealed') return;
    const now = performance.now();
    const row = hidden ? holdRow(current.row, now) : resumeRow(current.row, now);
    if (row !== current.row) setState({ current: { ...current, row } });
}

// --- The runner, letters mode (BACKLOG B-261, letterrun.js; PROGRESSION.md "Games") ---

// A letters word: letterrun.js lettersWord with its first row's letters and
// lanes drawn from a seed drawn now (`seed`, kept on the word, as a runner
// word's: runnerview.js keys its row on it), his lane the one he was in on
// the word before (the middle one as a round starts). Its slots show from
// the start; on stage 1 its first letter is given.
function lettersPlayWord(entry, stage, { lane } = {}) {
    const seed = Math.floor(Math.random() * 4294967296);
    return { ...lettersWord(entry, stage, newTileId, seeded(seed), lane), seed };
}

// The row of letters reaches him (letterrun.js catchPass). The right
// letter is caught: it goes into the next slot, locked, and the next
// letter's row comes LETTERS.catchGapMs later (lettersNext). The last one:
// the word is spelled, settled as classic's correct check is (its result
// through settle: clean when it had no miss of its own, gears.js isClean;
// no boosts on this game; a spelling game's result, so its sticker when
// clean, its gears, and it counts toward the stage), in the same setState
// as its last letter in its slot. Another letter he was steered into is
// classic's wrong check: one of the round's bulbs off (bulbs.js
// afterCheck; none on the tutorial word, nor on a new game's demo word's
// first wrong pass, newgame.js freeMiss, BACKLOG B-263), the word's own
// misses one more, its result written as not correct (settle), nothing
// placed; its second miss brings his hint, the right letter's block
// glowing on every row until it is caught (letterrun.js hintLetter, in the
// same setState), its third, or the round's last bulb gone, reveals it (letterrun.js
// revealLetters: he takes the right lane himself and the word's empty
// slots fill; the round then ends after it, onNext). Nobody steering at a
// wrong letter: nothing is counted. `lastPass` keeps the row, the lane of
// the pass and its kind ('right' for a catch, also the last), for the
// gates (runnerview.js) and the robot's bump (character.js).
function letterPass() {
    const { current, lives } = state;
    const { kind, current: passed } = catchPass(current);
    if (kind === 'none') return;
    const lastPass = { seq: passed.row.seq, lane: passed.lane, kind: kind === 'spelled' ? 'right' : kind };
    if (kind === 'spelled') {
        const misses = passed.misses || 0;
        const settled = settle({ word: passed.word, correct: true, clean: isClean(true, misses, false), boosted: false });
        setState({ ...settled, current: { ...passed, lastPass, status: 'correct' } });
        tutorialSeen();
        demoSeen();
        armNudge();
        return;
    }
    if (kind === 'right' || kind === 'idle') {
        setState({ current: { ...passed, lastPass } });
        return;
    }
    const misses = (current.misses || 0) + 1;
    const left = afterCheck(lives, false, state.tutorial || freeMiss(state.demo, current.misses));
    const miss = missKind(misses, left);
    const settled = settle({ word: current.word, correct: false });
    const word = { ...passed, misses, lastPass };
    if (miss === 'reveal') {
        setState({ lives: left, ...settled, current: revealLetters(word) });
        tutorialSeen();
        demoSeen();
        armNudge();
        return;
    }
    setState({ lives: left, ...settled, current: miss === 'hint' ? hintLetter(word) : word });
}

// Whether the row of `current` was caught (its last pass a right one).
const caughtRow = (current) => !!current.row && !!current.lastPass && current.lastPass.seq === current.row.seq && current.lastPass.kind === 'right';

// From a row passing him to the next one (armRun): LETTERS.catchGapMs
// after a caught letter (the caught row's roll-off, so one row is on the
// track at a time), RUN.gapMs after a wrong or idle pass, as in gates mode.
function letterGap(current) {
    return caughtRow(current) ? LETTERS.catchGapMs : RUN.gapMs;
}

// The next row (letterrun.js letterNext): after a catch the next empty
// slot's letters, rolling at once, a little quicker (letterMs); after a
// wrong pass the same letters, the lanes shuffled, rolling at once; after a
// row nobody steered the same letters waiting at the right edge for a tap,
// unless the kid tapped a lane since (`steered`): then they roll at once
// too, so that tap is not lost (as runNext). On a new game's demo word
// (BACKLOG B-263, state.demo) each of its first LETTERS.demoRows rows waits
// at the right edge for the kid's tap, whatever the row before did, while
// coach.js's mitten taps the right letter's block (lettersCoach) and he
// points at it (the first one from onTuned); the rows after it roll.
function lettersNext() {
    const { current } = state;
    const demo = !!state.demo && current.row.seq < LETTERS.demoRows;
    const next = letterNext(current, performance.now(), Math.random, { wait: demo || (!caughtRow(current) && !current.steered) });
    if (next !== current) setState({ current: next });
}

// --- The sorting bins (BACKLOG B-257, sort.js; PROGRESSION.md "Games") ---

// A sorting word: sort.js sortWord with its theme (its bin, on the round's
// word entry) and the round's bins (`bins`, as the round starts; else
// round.bins).
function sortPlayWord(entry, stage, { bins } = {}) {
    return sortWord(entry, entry.theme, bins || state.round.bins || [], newTileId);
}

// The dome on the sorting bins: "next" only, once the word is answered
// (its bin answers it; controls.js domeAction has no 'check' for a
// sorting word), as the runner's.
function onSortDome() {
    if (domeAction(state.current) === 'next') onDome();
}

// The card goes into bin `index` of the round's (a tap on its column, or the
// card let go over it; sortview.js): sort.js drop. Its own bin: the card
// stays in it and the TV tunes in to its picture (no longer held); the word
// is settled at the lock (onTuned). Another bin is classic's wrong check:
// one of the round's bulbs off (bulbs.js afterCheck; none on the tutorial
// word, nor on the sorting bins' demo word's first, BACKLOG B-259,
// newgame.js freeMiss), the word's own
// misses one more, its result written as not correct (settle, with its
// theme), the card back on the rail; its second miss brings his hint, the
// right bin's label glowing (sort.js hintBin, in the same setState), its
// third, or the round's last bulb gone, reveals it (sort.js revealSort:
// the card goes into its bin by itself, the TV tunes in; the round then
// ends after it, onNext). Nothing while the word is answered or off the
// play screen.
function onBin(index) {
    const { current, lives } = state;
    if (state.screen !== 'play' || state.pressed || !current.sort) return;
    const { kind, current: dropped } = drop(current, current.bins[index]);
    if (kind === 'none') return;
    if (kind === 'right') {
        setState({ current: dropped });
        return;
    }
    const misses = (current.misses || 0) + 1;
    const left = afterCheck(lives, false, state.tutorial || freeMiss(state.demo, current.misses));
    const miss = missKind(misses, left);
    const settled = settle({ word: current.word, correct: false, theme: current.theme });
    const word = { ...dropped, misses };
    if (miss === 'reveal') {
        setState({ lives: left, ...settled, current: revealSort(word) });
        tutorialSeen();
        demoSeen();
        armNudge();
        return;
    }
    setState({ lives: left, ...settled, current: miss === 'hint' ? hintBin(word) : word });
}

// The TV has tuned in to a sorting word's picture after a right drop: the
// word is settled as classic's correct check (its result through settle:
// clean when it had no miss of its own, gears.js isClean; no boosts on this
// game; a recognition game's result, counts: false, so its gears but no
// sticker and not solved; its theme), in the same setState as `tuned`, so
// the TV's win, the cogs and the robot's correct moment come with the
// picture. Returns whether it settled one.
function sortLock() {
    const { current } = state;
    if (!current.sort || current.bin === null || current.status === 'correct' || current.status === 'revealed') return false;
    const settled = settle({ word: current.word, correct: true, clean: isClean(true, current.misses || 0, false), boosted: false, theme: current.theme });
    setState({ ...settled, tuned: true, current: { ...current, status: 'correct' } });
    tutorialSeen();
    demoSeen();
    armNudge();
    return true;
}

// --- Merge sorting (BACKLOG B-265, merge.js; PROGRESSION.md "Games") ---

// The card of `word` as the round dealt it (state.words: { word, theme,
// image, audio, break }), or null.
function mergeCard(word) {
    return (state.words || []).find((w) => w && w.word === word) || null;
}

// The TV's turn for a join's answered words (merge.js join's or revealOf's
// `answered`, the first on the TV): merge.js mergeWord of the first, its
// entry from state.data (every card's, mergeData), its theme its card's,
// its own misses the board's; `pair` the other word a two-card join
// answered (his Correct says it after the TV's word); `status` 'playing'
// (main.js settles 'correct' at the picture's lock, mergeLock) or
// 'revealed'. With the patch every new word gets (onNext's): the TV tunes
// in, the kid-idle beat and the nudges start over.
function mergeTurn(answered, board, { pair = null, status = 'playing' } = {}) {
    const word = answered[0];
    const card = mergeCard(word) || {};
    const entry = { word, image: card.image, audio: card.audio, break: card.break, ...(state.data[word] || {}) };
    return {
        current: mergeWord(entry, card.theme, newTileId, { pair, status, misses: board.misses[word] || 0 }),
        tuned: false,
        speaking: false,
        lastInput: performance.now(),
        idleBeat: null,
        nudges: 0,
        filledNudged: false,
    };
}

// The results of `answered` (in that order) written into `round` through
// settle, one after the other at the round's index (the words answered so
// far), each with its card's theme; `correct` per word. Clean when the word
// had no miss of its own (gears.js isClean; no boosts on this game). A
// recognition game's results (counts: false): its gears but no sticker,
// not solved. Returns the patch: the round with the results and the index
// past them, and the gear count after them (state.gears) when one was right.
function mergeSettle(round, answered, correct) {
    let patch = { round };
    answered.forEach((word) => {
        const ok = correct(word);
        const theme = (mergeCard(word) || {}).theme || null;
        const out = settle({ word, correct: ok, clean: isClean(ok, round.board.misses[word] || 0, false), boosted: false, theme }, patch.round);
        patch = { ...patch, ...out, round: { ...out.round, index: out.round.index + 1 } };
    });
    return patch;
}

// A board whose bins are all full takes no more joins: it is over
// (merge.js stop), so the dome reads `over` alone (controls.js domeAction).
function ended(board) {
    return boardDone(board) ? stopBoard(board) : board;
}

// The pile in place `from` let go over the pile in place `to`
// (mergeview.js): merge.js join. The same theme (a right join): the piles
// become one in place `to`, and the loose cards in them are answered, the
// board and their results (mergeSettle, right) in state at once and the TV
// on the first (mergeTurn, with `pair` the second on two loose cards): it
// tunes in and its lock brings the Correct moment and the cogs (mergeLock);
// a new answer cuts the word playing, as a new word does; the join that
// fills the last bin ends the board (`ended`). Another theme (a
// wrong join): classic's wrong check, in the same setState: one of the
// round's bulbs off (bulbs.js afterCheck; none on the tutorial word, never
// a merge round, nor on merge sorting's demo round's first join, BACKLOG
// B-267, newgame.js freeMiss with the joins made before it), one miss for
// the loose card in it (the dragged one when
// both are loose; none when neither is: the bulb only), its second miss
// his hint (merge.js hintOn: it glows with its partner pile, the robot
// points at that one), its third, or the round's last bulb gone, the
// reveal (merge.js revealOf: it flies onto its partner pile by itself, the
// TV tunes in to it, its result not correct and its loose partner's right,
// at once); the last bulb also stops the board (merge.js stop), with
// nothing to reveal when no card was loose. On merge sorting's demo round
// (BACKLOG B-267) the kid's first join, right or wrong, ends the demo in
// the same setState (mergeDemoOver). Nothing while the board is not in play
// (a full bin dragged, the board over, off the play screen).
function onJoin(from, to) {
    const { round, lives } = state;
    const board = round.board;
    if (state.screen !== 'play' || state.pressed || round.game !== 'merge' || !board || !state.current.merge) return;
    const joined = joinPiles(board, from, to);
    if (joined.kind === 'none') return;
    const joins = (board.joins || 0) + 1;
    const free = state.tutorial || freeMiss(state.demo, board.joins || 0);
    const over = mergeDemoOver();
    if (joined.kind === 'right') {
        const next = ended({ ...joined.board, joins, last: { kind: 'right', from, to } });
        const settled = mergeSettle({ ...round, board: next }, joined.answered, () => true);
        stopWord();
        setState({ ...settled, ...mergeTurn(joined.answered, next, { pair: joined.answered[1] || null }), ...over });
        armIdle();
        return;
    }
    const left = afterCheck(lives, false, free);
    const word = joined.missed;
    const miss = word === null ? null : missKind(joined.board.misses[word], left);
    let next = { ...joined.board, joins, last: { kind: 'wrong', from, to, missed: word } };
    if (!(left > 0)) next = stopBoard(next);
    if (miss === 'reveal') {
        const own = next.piles.find((p) => p.cards.includes(word));
        const shown = revealOf(next, word);
        if (shown.answered.length) {
            const target = shown.board.piles.find((p) => p.cards.includes(word));
            // (the wrong join's places too: mergefx.js plays its bounce
            // before the card flies, BACKLOG B-266)
            const revealed = ended({ ...shown.board, last: { kind: 'reveal', from: own.place, to: target.place, missed: word, wrong: { from, to } } });
            const settled = mergeSettle({ ...round, board: revealed }, shown.answered, (w) => w !== word);
            stopWord();
            setState({ lives: left, ...settled, ...mergeTurn(shown.answered, revealed, { status: 'revealed' }), ...over });
            armIdle();
            armNudge();
            return;
        }
    }
    if (miss === 'hint') next = hintOn(next, word);
    setState({ lives: left, round: { ...round, board: next }, ...over });
    if (next.over) armNudge();
}

// Merge sorting's demo round (BACKLOG B-267): its demo is the board, not a
// word, and holds until the kid's first join, right or wrong (coach.js
// mergeCoach). The patch for a join: on the demo round, the demo over and
// had for this player (newgame.js markDemo), so it never comes back; else
// nothing.
function mergeDemoOver() {
    if (!state.demo) return {};
    return { demo: false, newgame: markDemo(state.round.game) };
}

// A tap on the pile in place `place` (a card or a crate; mergeview.js): its
// front card's word, played as the speaker plays the word (speakWord, the
// speaker lit meanwhile, controls.js speakerState); the word is always
// hearable (PROGRESSION.md "Principles"). Nothing while muted, or for a
// word with no audio file.
function onMergeCard(place) {
    if (state.screen !== 'play' || state.muted) return;
    const pile = pileAt(state.round.board, place);
    if (!pile || !pile.cards.length) return;
    const word = pile.cards[pile.cards.length - 1];
    const audio = (state.data[word] || {}).audio || (mergeCard(word) || {}).audio;
    if (!audio) return;
    setState({ speaking: true });
    speakWord(audio, () => setState({ speaking: false }));
}

// The dome on merge sorting: "next" only, once the board is done (both
// bins full) or stopped (the round's last bulb), with the word on the TV
// locked (controls.js domeAction with the board); its press ends the round
// (onNext, through PLAYS.merge.over).
function onMergeDome() {
    if (domeAction(state.current, state.round.board) === 'next') onDome();
}

// The TV has tuned in to a merge turn's word after a right join: its
// results are in (onJoin); its status becomes 'correct' with `tuned`, so
// the TV's win, the cogs (celebrate.js, cogs.js turnGears) and the robot's
// Correct moment come with the picture. Returns whether it did.
function mergeLock() {
    const { current } = state;
    if (!current.merge || !current.word || current.status !== 'playing') return false;
    setState({ tuned: true, current: { ...current, status: 'correct' } });
    armNudge();
    return true;
}

// --- Play screen: the console (DESIGN "Controls and states") ---

// Check dome, also "next": it shows `dome-pressed` for 120ms, then the
// result. What the press does is decided again when the 120ms are up (a
// block may have been taken out meanwhile). `pressed` is cleared in the
// same setState as the result.
function onDome() {
    if (state.screen !== 'play' || state.pressed || !domeAction(state.current, state.round.board)) return;
    setState({ pressed: 'dome' });
    setTimeout(() => {
        const action = state.screen === 'play' ? domeAction(state.current, state.round.board) : null;
        if (action === 'check') onCheck({ pressed: null });
        else if (action === 'next') onNext({ pressed: null });
        if (state.pressed === 'dome') setState({ pressed: null });
    }, PRESS_MS.dome);
}

// Reset lever: down for 250ms, and the placed blocks go back to their
// start spots at once (feedback.js shakes the rail and hops the blocks).
// Which ones go (BACKLOG B-215b, drag.js leverResult; the same on every
// stage): after a wrong check the letters it found right that are still
// in their own slot stay and lock, every other one goes; a pull again
// right after a pull starts the word over; before any wrong check every
// one goes. The given letter, the robot's letter and a boost's letter
// always stay. Input is not blocked; tapping a single placed block still
// returns only that block (drag.js).
function onLever() {
    if (state.screen !== 'play' || state.pressed || !canReset(state.current)) return;
    setState({ pressed: 'lever', current: returnAll(state.current) });
    setTimeout(() => {
        if (state.pressed === 'lever') setState({ pressed: null });
    }, PRESS_MS.lever);
}

// Speaker: plays the word's audio file through audio.js; `speaking` shows
// `speaker-on` until it ends. A word without an audio file shows
// `speaker-cap` and the tap is ignored. On every stage, before and after
// the word is answered, a tap plays the word (BACKLOG B-215,
// controls.js speakerAction); a tap while muted is ignored (nothing would
// play).
function onSpeak() {
    const { current } = state;
    if (state.screen !== 'play') return;
    if (speakerAction(current) !== 'word' || state.muted) return;
    setState({ speaking: true });
    speakWord(current.audio, () => setState({ speaking: false }));
}

// `extra` is merged into the result's setState (the dome passes
// `pressed: null`).
function onCheck(extra = {}) {
    const { current, lives } = state;
    if (!current.placed.every(Boolean)) return;
    if (current.status !== 'playing') return;

    const answer = current.placed.map((p) => p.letter).join('');
    const correct = answer === current.word;
    // clean (BACKLOG B-218, gears.js isClean): checked correct on the
    // word's first check (none of the word's own wrong checks yet,
    // `current.misses`; the round's bulbs are counted apart, BACKLOG
    // B-231), with no boost; boosted (BACKLOG B-219, boost.js isBoosted):
    // the word took a boost, so it still counts for its stage and earns
    // its correct-word gear, but no clean gear and no sticker. The result
    // goes into round.results through the slot's settle (BACKLOG B-233),
    // which on a correct word also adds its sticker and its gears.
    const misses = current.misses || 0;
    const boosted = isBoosted(current);
    const clean = isClean(correct, misses, boosted);
    const settled = settle({ word: current.word, correct, clean, boosted });
    // A wrong check (BACKLOG B-231, bulbs.js): one of the round's bulbs
    // goes off (afterCheck; none on the tutorial word) and the word counts
    // one more miss of its own; what it does to the word (missKind) is the
    // word's own rule: its second miss brings the robot's letter, its third
    // reveals it, and so does the round's last bulb going off (the round
    // then ends after it, onNext).
    const missed = misses + 1;
    const left = correct ? lives : afterCheck(lives, false, state.tutorial);
    const kind = correct ? null : missKind(missed, left);

    if (correct) {
        // settle added the word's sticker (only a clean word's) and its
        // gears; state.gears is the count after them.
        setState({ ...settled, current: { ...current, status: 'correct' }, ...extra });
        tutorialSeen();
        armNudge();
    } else if (kind === 'reveal') {
        setState({ lives: left, ...settled, current: { ...revealed(current), misses: missed }, ...extra });
        tutorialSeen();
        armNudge();
    } else {
        // The word's own second miss also gives one letter, on every
        // stage (BACKLOG B-206, drag.js giveHint): in the same setState,
        // so the robot (character.js hintGiven) and the fly-in
        // (feedback.js) see it with the miss. A word then checked correct
        // is solved as any other, but not clean: it earns no sticker and
        // no clean gear (BACKLOG B-218). The check notes the letters it
        // found right, the ones the lever keeps (drag.js checkedWrong,
        // BACKLOG B-215b).
        const checked = { ...checkedWrong(current), misses: missed };
        setState({ lives: left, ...settled, current: kind === 'hint' ? giveHint(checked) : checked, ...extra });
        // With extras his letter can finish the word, in place of an extra
        // letter (BACKLOG B-207, drag.js afterHint): the word then reopens
        // and the dome lights at once. Its own setState, after the
        // miss's, so the robot, the sound and the motion see the miss.
        const reopened = afterHint(state.current);
        if (reopened !== state.current) setState({ current: reopened });
    }
}

// Next word, or the round-end screen after the fifth, or sooner when the
// round's last bulb has gone off (BACKLOG B-231, bulbs.js roundOver: the
// word it went off on was revealed; the words not reached are not played,
// have no result and are recorded as nothing, not as missed). The dome
// offers it only after a correct answer or a reveal, so every word has a
// result by then; one without would count as wrong. The word clip stops
// with its word. At the round end the theme's missed words are recorded (missed.js,
// BACKLOG B-208): the words not checked correct are remembered, the ones
// checked correct come out (not in a recognition game, BACKLOG B-233:
// its results have counts: false); and so is its progress (progress.js,
// BACKLOG B-216): the words checked correct are solved (again not a
// recognition game's), and the round's stage is
// cleared once all its words are; the round keeps the theme's cleared
// stages and whether this round cleared its own, for the round-end's
// stage bulbs, and state.progress is read again for the theme cards and
// the stage map (BACKLOG B-217); and reaching the round end earns the
// round's gears (gears.js GEARS.round, BACKLOG B-218; its words' gears
// were added at their checks); and the spare bulbs (bulbs.js record,
// BACKLOG B-231): the round's spares still lit are kept and a perfect
// round earns one (round.spareEarned, popped in by celebrate.js). A
// round left with the back button never gets here, so it records
// nothing and earns no round gears (B-201). The round's bulbs carry on to
// the next word, which starts by the round's stage rules, as the first did (BACKLOG
// B-215). Before it starts, the struggle help (BACKLOG B-220, round.js
// swapForStruggle; PROGRESSION.md "Guardrails"): when this word and the
// two before it were not clean (a wrong check, a boost or a reveal), the
// next two words are swapped for solved words of the theme's earlier
// stages (progress.js: the solved words as the round started; nothing is
// recorded before its end), in the same setState as the next word, with
// no sign to the kid. Not on stage 1, nor when no earlier word is solved.
// The words swapped out have no result, so the round end records nothing
// about them: they stay unsolved and come back in a later round. Every
// game ends its words and its round here (BACKLOG B-233): a word without
// a result gets one as settle makes it (games.js resultOf), and the next
// word starts through the round's game (PLAYS).
function onNext(extra = {}) {
    const { round, current } = state;
    const play = playOf(round.game);
    const results = [...round.results];
    // (merge sorting, BACKLOG B-265, wrote its results as its words were
    // answered: none for the turn on the TV, none for a card not joined)
    if (!play.ownsResults && !results[round.index]) results[round.index] = resultOf(round.game, { word: current.word, correct: false, clean: false });

    stopWord();
    const nextIndex = round.index + 1;
    if (play.over ? play.over() : roundOver(state.lives, round.index, round.size)) {
        // a game with its own end (the screw puzzle, BACKLOG B-248: a full
        // tray): the words it did not finish are missed (not merge
        // sorting's, BACKLOG B-265: the cards not joined are words not
        // reached, B-231)
        if (play.over && !play.ownsResults) state.words.forEach((w, i) => {
            if (!results[i]) results[i] = resultOf(round.game, { word: w.word, correct: false, clean: false });
        });
        // (each result on its own theme's list: a sorting round's cards come
        // from more than one theme, BACKLOG B-257, missed.js byTheme)
        recordMissed(state.theme, results);
        // (the round's theme's own data: a sorting round's state.data holds
        // every card's entry, BACKLOG B-257, round.themeData)
        const { progress, justCleared } = recordProgress(state.theme, round.themeData || state.data, round.stage, results);
        // theme keys (keys.js; human, 2026-10-24): a first stage cleared,
        // or the safety key after rounds with none
        const all = loadProgress();
        const keys = recordKeys(state.progress, all, (state.themes || []).map((t) => t.name));
        // (in the screw puzzle the bulbs still lit are its tray's free
        // slots, BACKLOG B-248)
        const spare = recordBulbs(state.lives, results, round.size);
        // today played (daily.js, BACKLOG B-250): the streak, the day's box
        const daily = recordDay(dayOf(new Date()));
        setState({
            round: { ...round, results, cleared: progress.cleared, justCleared, keyEarned: keys.earned, spareEarned: spare.earned },
            progress: all,
            keys: keys.ring,
            daily,
            gears: addGears(GEARS.round),
            screen: 'round-end',
            tutorial: false,
            demo: false,
            speaking: false,
            idleBeat: null,
            nudges: 0,
            filledNudged: false,
            boostMenu: null,
            ...extra,
        });
    } else {
        const words = play.keepsWords ? state.words : swapForStruggle(state.words, round.index, results, state.data, round.stage, progressFor(state.theme).solved);
        setState({
            words,
            round: { ...round, index: nextIndex, results },
            current: playOf(round.game).word(words[nextIndex], state.round.stage, { data: state.data, lane: current.lane }),
            tutorial: false,
            demo: false,
            speaking: false,
            lastInput: performance.now(),
            idleBeat: null,
            nudges: 0,
            filledNudged: false,
            tuned: false,
            boostMenu: null,
            ...extra,
        });
        if (play.begin) play.begin();
        armIdle();
    }
}

// --- The kid-idle beat (CHARACTER "Kid idle 10s", character.js) ---

// Any input on the play screen: while the beat has not come yet, note
// when (the idle timer counts from it); if the robot has sunk out of
// boredom, the beat is over and he pops back up. After that, inputs on
// this word are not recorded.
function onInput() {
    // (merge sorting's waiting turn, BACKLOG B-265, has no word yet)
    if (state.screen !== 'play' || (!state.current.word && !state.current.merge)) return;
    if (state.idleBeat === 'sunk') setState({ idleBeat: 'over' });
    else if (state.idleBeat === null) setState({ lastInput: performance.now() });
}

// The idle timer of the word now showing: it checks when the kid could
// first have been idle IDLE_MS, and again for what is left if there was
// input since; it ends when the beat comes or when the word or the
// screen changes. Nothing is kept outside state: the word it belongs to
// lives in the timer's own closure.
function armIdle() {
    const word = wordKey(state);
    const tick = () => {
        if (wordKey(state) !== word) return;
        const wait = idleWait(state, performance.now());
        if (wait === null) return;
        if (wait > 0) setTimeout(tick, wait);
        else setState({ idleBeat: 'sunk' });
    };
    setTimeout(tick, IDLE_MS);
}

// --- The robot's nudge toward the dome (BACKLOG B-212, character.js) ---

// Armed when the word is answered (onCheck: correct or revealed), when
// the dome starts to mean "next": if it is not pressed within
// NUDGE_MS.first, one more `nudges` (the robot points at it, character.js
// domeNudge), and again every NUDGE_MS.every (character.js nudgeWait). It
// ends when the word or the screen changes or the dome is pressed;
// nothing is kept outside state: the word it belongs to lives in the
// timer's own closure, as armIdle's does.
function armNudge() {
    const word = wordKey(state);
    const tick = () => {
        if (wordKey(state) !== word || nudgeWait(state) === null) return;
        setState({ nudges: state.nudges + 1 });
        const next = nudgeWait(state);
        if (next !== null) setTimeout(tick, next);
    };
    const wait = nudgeWait(state);
    if (wait !== null) setTimeout(tick, wait);
}

// --- The robot's press nudge (BACKLOG B-226, character.js) ---

// Memo (CLAUDE.md "Subscribers may keep a memo"): the word state
// (`current`) this subscriber last heard, so only a new one arms the press
// timer. Overwritten on every setState; never read by another module.
let pressHeard = null;

// The press timer: when a new word state has every slot filled on a word
// the robot points at the dome on (character.js pressWait: the first
// rounds, not the tutorial word, not checked yet, his press nudge not come
// yet on this word), a random 4-7s later `filledNudged` is set (his
// filledNudge moment: a rare press line), if the word is still in that
// very state and the dome not pressed (pressDue): a block moved, a check,
// a lever pull or a boost since makes a new `current` and cancels it.
// Nothing else is kept outside state: the word state it was armed on
// lives in the timer's own closure.
function armPress(s) {
    const before = pressHeard;
    pressHeard = s.current;
    if (s.current === before) return;
    const wait = pressWait(s);
    if (wait === null) return;
    const armed = s.current;
    setTimeout(() => {
        if (pressDue(state, armed)) setState({ filledNudged: true });
    }, wait);
}

// --- Boosts (BACKLOG B-219, PROGRESSION.md "Boosts", "Guardrails") ---

// The boost button (the console's gear counter): while it is on (boost.js
// boostOn: the word's first try made, no boost on it yet, not answered)
// a tap opens the tray (boosttray.js). Not while a control is held: the
// dome's check or the lever's pull is under way.
function onBoost() {
    if (state.screen !== 'play' || state.pressed || state.boostMenu || !boostOn(state.current)) return;
    setState({ boostMenu: 'tray' });
}

// A tap anywhere but the tray or a glowing slot closes them, costing
// nothing.
function onBoostClose() {
    if (state.boostMenu) setState({ boostMenu: null });
}

// A boost tapped in the tray. One the kid can't afford is not spent: the
// tray closes and `lockedTaps` goes up by one (the robot shakes his head
// with his `no-gears` line, character.js speakerLocked, and a dud latch
// clicks, audio.js, BACKLOG B-246; the gear counter flickers,
// feedback.js). "Remember this one" makes the slots that aren't locked
// glow for the kid to pick one (onBoostSlot);
// "First letter" and "Clean-up" happen at once.
function onBoostPick(kind) {
    if (state.screen !== 'play' || state.boostMenu !== 'tray') return;
    const { current } = state;
    if (!boostOn(current) || !offered(current).includes(kind)) {
        setState({ boostMenu: null });
        return;
    }
    if (!canAfford(state.gears, kind)) {
        setState({ boostMenu: null, lockedTaps: state.lockedTaps + 1 });
        return;
    }
    if (kind === 'remember') setState({ boostMenu: 'pick' });
    else pay(kind, kind === 'first' ? giveLetter(current, 0) : cleanUp(current));
}

// A glowing slot tapped after "Remember this one": the robot puts its
// right letter there (boost.js giveLetter), also when it was already
// there.
function onBoostSlot(index) {
    if (state.screen !== 'play' || state.boostMenu !== 'pick') return;
    if (!boostOn(state.current) || !pickable(state.current).includes(index)) {
        setState({ boostMenu: null });
        return;
    }
    pay('remember', giveLetter(state.current, index));
}

// The boost happens: its gears are taken (gears.js spend) and `next`
// (the word after it) is shown, in one setState with the count after it.
// The word notes which boost it took (`boostKind`: his line, B-224). The
// robot's boostGiven (character.js) and the motion (feedback.js) key on
// the change. Not enough gears in the store after all: nothing is spent,
// as onBoostPick.
function pay(kind, next) {
    const gears = spendGears(COSTS[kind]);
    if (gears === null) setState({ boostMenu: null, lockedTaps: state.lockedTaps + 1 });
    else setState({ boostMenu: null, gears, current: { ...next, boostKind: kind } });
}

// --- The TV (BACKLOG B-214, tv.js) ---

// tv.js tells when a new word's picture has locked at the end of its
// tune-in (or of its fade in under reduced motion): the robot's "Picture
// shown" moment plays on the change (character.js; not on a sorting word,
// BACKLOG B-257, whose picture shows only once it is answered, at the
// lock its right drop is settled at, sortLock). tv.js stops a tune-in
// when the word or the screen changes, so the call is always about the
// word now showing.
function onTuned() {
    if (state.screen !== 'play' || state.tuned) return;
    // a sorting word's picture (BACKLOG B-257) tunes in only once it is
    // answered: a right drop is settled now
    if (state.current.sort && sortLock()) return;
    // a merge turn's (BACKLOG B-265) tunes in only once a join answered it:
    // its word is correct now
    if (state.current.merge && mergeLock()) return;
    // a runner word's first row (BACKLOG B-239, runner.js startRow; a
    // letters word's too, B-261): it
    // shows at the right edge now and rolls RUN.leadMs later; on a new
    // game's demo word (BACKLOG B-241, state.demo) it waits there until the
    // kid taps a lane (onLane, runner.js steer), while coach.js's mitten
    // taps the right gate's lane (runnerCoach; on a letters word the right
    // letter's block, lettersCoach, B-263, whose next rows lettersNext
    // makes wait too) and he points at it
    const { current } = state;
    const started = current.row ? startRow(current, performance.now() + RUN.leadMs, { wait: !!state.demo }) : current;
    setState(started === current ? { tuned: true } : { tuned: true, current: started });
}

// --- Round-end screen ---

const STAR = 'M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.5l-6 3.3 1.3-6.7-5-4.6 6.8-.8z';

// A sticker (amber disc with a light star; class `off`: dark), the icon
// for "sticker" on every screen.
function sticker(off = false) {
    const el = document.createElement('span');
    el.className = off ? 'sticker off' : 'sticker';
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
    return el;
}

// The theme's stages as a row of bulbs (BACKLOG B-216; DESIGN "Other
// screens" conventions): one bulb per stage in `stages` (stage.js
// stagesOf: the stages the theme's data has words in), lit when it is in
// `cleared`, dark when not. The bulbs are kept and updated in place
// (made or removed only when the count changes), so a re-render never
// replaces a bulb celebrate.js is flaring (BACKLOG B-244); each carries its stage in
// data-stage for it. No text: the stage is only in aria-label.
function renderStageBulbs(el, stages, cleared) {
    while (el.children.length > stages.length) el.lastElementChild.remove();
    while (el.children.length < stages.length) el.appendChild(document.createElement('span'));
    stages.forEach((stage, i) => {
        const lit = cleared.includes(stage);
        const bulb = el.children[i];
        bulb.className = lit ? 'bulb' : 'bulb off';
        bulb.dataset.stage = String(stage);
        bulb.setAttribute('aria-label', `stage ${stage}: ${lit ? 'cleared' : 'not cleared'}`);
    });
    el.setAttribute('aria-label', `stages cleared: ${stages.filter((s) => cleared.includes(s)).length} / ${stages.length}`);
}

// Stars, the spare bulb a perfect round earned beside them (BACKLOG
// B-231, round.spareEarned; celebrate.js pops it in), the theme's stage
// bulbs (with the sealed crate of the new game the stage's boss brings on
// the next one, BACKLOG B-244), the score as split-flaps (the words solved out of the round's
// size, also when its bulbs ran out early), the
// new-sticker count (a sticker and "+N", the sticker dark at +0; only a
// clean word can be new in the book, BACKLOG B-218) and one row per word
// played (thumbnail, word, a sticker if the word is new in the book, a lit
// or dark bulb; a word the round did not reach, its bulbs gone, has no
// row); the round's gears beside the count are cogs.js's. No
// English (DESIGN "Words on screen"): only the words and numbers.
// The rows are rebuilt from state.round.results on every render; the
// list is small and nothing on this screen is interactive per row.
function renderRoundEnd(state) {
    if (state.screen !== 'round-end') return;
    const { results, size } = state.round;
    const correct = results.filter((r) => r.correct).length;
    const stars = starsFor(correct, size);

    document.querySelectorAll('#round-stars span').forEach((star, i) => {
        star.classList.toggle('earned', i < stars);
    });
    $('round-spare').hidden = !state.round.spareEarned;
    // the thief (BACKLOG B-232): a round that just cleared its stage
    // offers its boss straight away, his face drawn in code (made once)
    const bossBtn = $('boss-btn');
    bossBtn.hidden = !(state.round.justCleared && bossWaits(state, state.theme, state.round.stage));
    if (!bossBtn.hidden && !bossBtn.firstElementChild) bossBtn.appendChild(thiefFace());
    const stages = stagesOf(state.round.themeData || state.data);
    renderStageBulbs($('round-stages'), stages, state.round.cleared || []);
    // what comes next (BACKLOG B-244): while the round's stage's boss
    // waits and beating him opens a stage that brings a new game, a sealed
    // crate sits on that stage's dark bulb
    const coming = nextGame(state.progress, state.themes, state.theme, state.round.stage, state.newgame);
    const next = stages.indexOf(state.round.stage) + 1;
    Array.from($('round-stages').children).forEach((bulb, i) => nextCrate(bulb, coming && i === next ? coming : null));
    renderFlaps($('round-score'), `${correct} / ${size}`);
    const fresh = results.filter((r) => r.correct && r.newSticker).length;
    const news = $('round-new');
    news.innerHTML = '';
    news.setAttribute('aria-label', `new stickers: ${fresh}`);
    news.appendChild(sticker(fresh === 0));
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = `+${fresh}`;
    news.appendChild(count);

    const list = $('round-words');
    list.innerHTML = '';
    // (merge sorting's results, BACKLOG B-265, are in the order its words
    // were answered: each word's is found by its word; a card not joined has
    // none)
    const merged = state.round.game === 'merge';
    state.words.forEach((entry, i) => {
        const result = merged ? results.find((r) => r && r.word === entry.word) : results[i];
        if (!result) return;
        const ok = !!result.correct;
        const li = document.createElement('li');
        li.className = ok ? 'correct' : 'wrong';

        const img = document.createElement('img');
        img.src = entry.image;
        img.alt = '';
        li.appendChild(img);

        const word = document.createElement('span');
        word.className = 'word';
        word.textContent = entry.word;
        li.appendChild(word);

        if (ok && result.newSticker) {
            const badge = sticker();
            badge.setAttribute('aria-label', 'new sticker');
            li.appendChild(badge);
        }

        // lit bulb: checked correct; dark bulb: missed (the TV's bulbs' look)
        const bulb = document.createElement('span');
        bulb.className = ok ? 'bulb' : 'bulb off';
        bulb.setAttribute('aria-label', ok ? 'correct' : 'wrong');
        li.appendChild(bulb);

        list.appendChild(li);
    });
}

// New round in the same theme: new random words, the round's bulbs (its
// spares too, BACKLOG B-231) and results reset by startRound, at the theme's current stage (progress.js
// currentStage, BACKLOG B-216), so after a round that cleared its stage
// it is that stage again until its boss is beaten (BACKLOG B-232: the
// round end's thief button starts the boss), then the next one; also
// after a replay of a cleared stage (B-217 leaves play again as B-216
// made it). Falls back to the theme screen if
// the theme is somehow missing from state.themes.
function onPlayAgain() {
    const theme = state.themes.find((t) => t.name === state.theme);
    if (theme) startRound(theme);
    else onThemes();
}

// The theme screen, from the round-end (themes) or the stage screen's
// back arrow (BACKLOG B-217): no theme, no round.
function onThemes() {
    leaveRound({ screen: 'theme', theme: null });
}

// No round in play any more: the word clip stops and the round's data,
// words, results and word are cleared, with `patch` (the screen to show,
// and on the theme screen no theme) in the same setState.
function leaveRound(patch) {
    stopWord();
    setState({
        ...patch,
        data: null,
        wins: null,
        words: [],
        round: { index: 0, size: ROUND_SIZE, stage: null, bulbs: BULBS, results: [], cleared: [], justCleared: false, keyEarned: false, spareEarned: false, game: null },
        current: { word: null, image: null, audio: null, placed: [], tray: [], status: 'playing' },
        demo: false,
        pressed: null,
        speaking: false,
        idleBeat: null,
        nudges: 0,
        filledNudged: false,
        tuned: false,
        boostMenu: null,
    });
}

// --- Header: the play screen's back button (BACKLOG B-201, B-217) ---

// Leave the round for the theme's stage screen at once (B-217; it went
// to the theme screen until then), no confirmation. The unfinished round
// is dropped: the stickers it added to the book (words spelled clean
// this round that were not in the book before, marked `newSticker` by
// onCheck) come out again, and leaveRound stops the word clip and clears
// the round (words, results, current word), so no stars, stickers or
// results are kept; the theme stays, for its stage map. A sticker the
// book already had stays, and so do the gears its words earned (never
// lost, BACKLOG B-218); the round's own gears were never earned.
// Pending timers find the round gone: the dome's
// checks the screen, the idle timer ends off the play screen, and the
// robot drops his waiting steps when the screen changes (character.js).
function onPlayBack() {
    if (state.screen === 'boss') {
        leaveBoss();
        return;
    }
    if (state.screen !== 'play') return;
    for (const r of state.round.results) {
        if (r && r.correct && r.newSticker) removeSticker(state.theme, r.word);
    }
    leaveRound({ screen: 'stages' });
}

// --- The boss: the thief bot (BACKLOG B-232, PROGRESSION.md "Bosses") ---

// Whether the boss of `theme`'s `stage` waits (its stage cleared, its boss
// not beaten yet; progress.js stations), from state.progress.
function bossWaits(s, theme, stage) {
    const t = (s.themes || []).find((x) => x.name === theme);
    return !!t && stations(t.stages, (s.progress || {})[theme]).some((x) => x.stage === stage && x.boss);
}

// What the robot says reading a card (audio.js: the word's own clip, his
// voice), `at` seconds into its beat.
const sayOf = (card, at = 0) => ({ word: card.word, audio: card.audio, at });

// `fn` after `ms`, if the boss and its beat are still the ones playing
// now (a beat a newer one replaced, his escape, leaving the boss: nothing).
// Nothing is kept outside state: the run and the beat live in the timer's
// own closure, as armIdle's word does.
function bossLater(ms, fn) {
    const { run, beat } = state.boss;
    const seq = beat.seq;
    setTimeout(() => {
        const b = state.boss;
        if (state.screen === 'boss' && b && b.run === run && b.beat.seq === seq) fn();
    }, ms);
}

// The boss of `stage` in `theme` (a station of a cleared stage whose boss
// waits, the round end's thief button, play again on its end card): the
// theme's data file, the deck (boss.js dealDeck: the stage's words, its
// missed words first, its fakes; rulesOf, slower after losses, progress.js
// bossLossesOf), then the boss screen at once with its entrance; his clock
// starts once the cards are dealt (entranceMs). A round in play is
// dropped as the back arrow drops it (leaveRound). One start at a time,
// as startRound (`startingRound`); a kid who left meanwhile starts none.
async function startBoss({ name, dataUrl }, stage) {
    if (state.startingRound) return;
    const from = state.screen;
    setState({ startingRound: true });
    let data;
    try {
        data = await fetch(dataUrl).then((r) => r.json());
    } catch (e) {
        setState({ startingRound: false });
        throw e;
    }
    if (state.screen !== from || state.theme !== name) {
        setState({ startingRound: false });
        return;
    }
    const rules = rulesOf(stage, bossLossesOf(progressFor(name), stage));
    const known = (state.themes || []).flatMap((t) => (t.words || []).map((w) => w.word));
    const deck = dealDeck(data, stage, missedWords(name), known, rules);
    const run = (state.bossRuns || 0) + 1;
    leaveRound({
        screen: 'boss',
        theme: name,
        bossRuns: run,
        startingRound: false,
        boss: {
            run, theme: name, stage, rules, cards: deck.cards, pairs: deck.pairs,
            phase: 'entrance', busy: true, holds: [], clock: null,
            up: [], upAt: null, gone: [], found: 0, row: 0, misses: 0, gears: 0,
            caught: null, shown: [], fixed: [], stars: 0, card: false, fitting: false,
            beat: { kind: 'entrance', seq: 1 },
        },
    });
    bossLater(entranceMs(deck.cards.length), () => {
        const b = state.boss;
        const now = performance.now();
        const clock = startClock(now, b.rules.secs);
        setState({ boss: { ...b, phase: 'play', busy: false, clock: b.holds.length ? withEvent(clock, 'stop', now) : clock,
            beat: { kind: 'start', seq: b.beat.seq + 1 } } });
    });
}

// A card tapped: it flips (two at most; not while a beat plays), and the
// time of its flip is kept (upAt). On stages 1-2 (rules.read 'flip') the
// robot reads a word card as it flips; a fake is never read. Two up: they
// are judged BEAT.flip later. A second tap on the first card up calls it
// a fake (BACKLOG B-234, boss.js canDecline: a word card, on a stage that
// deals fakes, not a fast double-tap; anything else does nothing): a fake
// is caught (bossCatch), a real word card gives up the second flip and
// plays as a miss (bossMiss).
function onBossCard(id) {
    const b = state.boss;
    if (state.screen !== 'boss' || !b || b.phase !== 'play' || b.busy) return;
    const now = performance.now();
    if (b.up.includes(id)) {
        if (!canDecline(b, id, now)) return;
        const card = b.cards.find((c) => c.id === id);
        if (declineOf(card) === 'caught') bossCatch(b, card, b.beat.seq + 1);
        else bossMiss({ ...b, busy: true }, b.beat.seq + 1);
        return;
    }
    if (b.gone.includes(id) || b.up.length >= 2) return;
    const card = b.cards.find((c) => c.id === id);
    if (!card) return;
    const up = [...b.up, id];
    const two = up.length === 2;
    const say = card.kind === 'word' && b.rules.read === 'flip' ? sayOf(card) : null;
    setState({ boss: { ...b, up, upAt: now, busy: two, beat: { kind: 'flip', seq: b.beat.seq + 1, id, say } } });
    if (two) bossLater(BEAT.flip, judgeBoss);
}

// The two cards up (boss.js judge): a pair, a fake caught or a miss.
function judgeBoss() {
    const b = state.boss;
    const [a, c] = b.up.map((id) => b.cards.find((x) => x.id === id));
    const kind = judge(a, c);
    const seq = b.beat.seq + 1;
    if (kind === 'pair') bossPair(b, a, c, seq);
    else if (kind === 'fake') bossFake(b, a.kind === 'fake' ? a : c, a.kind === 'fake' ? c : a, seq);
    else bossMiss(b, seq);
}

// A pair: the robot says the word, the zap flies (bossfx.js) and he is
// knocked back as it lands (a 'knock' dated then; boss.js thiefAt), further
// for a second pair in a row; the pair leaves the table; its gears now
// (gears.js add: boss.js pairGears). He stops for the beat and walks on
// after it (hold, release). The last pair: he is beaten, recorded now
// (progress.js recordBoss, so leaving during the ending keeps it) with the
// win's gears and the stars by where he was (bossStars), then the ending.
function bossPair(b, a, c, seq) {
    const now = performance.now();
    const row = b.row + 1;
    const found = b.found + 1;
    const last = found >= b.pairs;
    const big = row >= 2 || last;
    const ms = zapMs(big);
    const earned = pairGears(row) + (last ? BOSS_GEARS.win : 0);
    let next = hold({ ...b, found, row, gone: [...b.gone, a.id, c.id], gears: b.gears + earned }, 'pair', now);
    next = { ...next, clock: withEvent(next.clock, 'knock', now + ms, KNOCK.by * (big ? KNOCK.big : 1)) };
    const patch = { gears: addGears(earned) };
    if (last) {
        next = hold({ ...next, stars: bossStars(thiefAt(b.clock, now).p) }, 'end', now);
        recordBoss(b.theme, b.stage, true);
        patch.progress = loadProgress();
        patch.daily = recordDay(dayOf(new Date()));   // today played (daily.js, BACKLOG B-250)
    }
    setState({ ...patch, boss: { ...next, beat: { kind: 'pair', seq, ids: [a.id, c.id], big, last, say: sayOf(a.kind === 'word' ? a : c) } } });
    if (last) bossLater(ms + KNOCK.ms, bossEnding);
    else bossLater(pairMs(big), () => setState({ boss: { ...release(state.boss, 'pair', performance.now()), up: [], busy: false } }));
}

// A fake with its own word's picture: its wrong letters red, the bubble
// with the right spelling (bossview.js), the robot says the right word,
// he laughs and jumps ahead (a 'push' as the fake's shake ends); then the
// two cards turn back, the fake stays on the table.
function bossFake(b, fake, pic, seq) {
    const f = BEAT.fake;
    const clock = withEvent(b.clock, 'push', performance.now() + f.shake, PUSH.by);
    setState({ boss: { ...b, row: 0, caught: fake.id, clock,
        beat: { kind: 'fake', seq, id: fake.id, pic: pic.id, say: sayOf(fake, f.shake / 1000) } } });
    bossLater(fakeMs(), () => {
        setState({ boss: { ...state.boss, caught: null, up: [] } });
        bossLater(f.turn, () => setState({ boss: { ...state.boss, busy: false } }));
    });
}

// A fake called out by a second tap (BACKLOG B-234): its wrong letters
// turn red (shown) and the robot cheers as for a pair; BEAT.catch.red
// later it fixes itself as at the end (fixed: the ending's fix), the
// robot says the right word (its own clip; the fake is never read), it
// glows and fires the small zap that knocks him back (a 'knock' of
// KNOCK.by dated as the zap lands), and its gear now (BOSS_GEARS.catch);
// it leaves the table (gone: not shown again at the end, never swapped)
// and the kid flips again. He stops for the beat (hold 'catch'), as for
// a pair; the pairs in a row (row) stay as they are.
function bossCatch(b, card, seq) {
    const c = BEAT.catch;
    const e = BEAT.ending;
    const next = hold({ ...b, busy: true, shown: [...b.shown, card.id] }, 'catch', performance.now());
    setState({ boss: { ...next, beat: { kind: 'catch', seq, id: card.id } } });
    bossLater(c.red, () => {
        const w = state.boss;
        const clock = withEvent(w.clock, 'knock', performance.now() + e.zap + zapMs(false), KNOCK.by);
        setState({ gears: addGears(BOSS_GEARS.catch), boss: { ...w, clock, fixed: [...w.fixed, card.id], gone: [...w.gone, card.id],
            gears: w.gears + BOSS_GEARS.catch, beat: { kind: 'catchFix', seq: w.beat.seq + 1, id: card.id, say: sayOf(card, e.swap / 1000) } } });
        bossLater(c.leave + c.off, () => setState({ boss: { ...release(state.boss, 'catch', performance.now()), up: [], busy: false } }));
    });
}

// Any other two: he laughs, they turn back; on every second miss of the
// boss (boss.js swapsOn, SWAP_EVERY; BACKLOG B-247) he then hops onto the
// table and swaps two face-down cards in plain sight (boss.js swapPick:
// none when fewer than 3 are face down), stopped meanwhile; on the others
// he only laughs. Also a real word card called a fake by a second tap
// (BACKLOG B-234): the second flip is given up, exactly as a miss.
function bossMiss(b, seq) {
    const m = BEAT.miss;
    const misses = (b.misses || 0) + 1;
    setState({ boss: { ...b, row: 0, misses, beat: { kind: 'miss', seq } } });
    bossLater(m.laugh, () => {
        setState({ boss: { ...state.boss, up: [] } });
        bossLater(m.turn, () => {
            const w = state.boss;
            const pick = swapsOn(misses) ? swapPick(w.cards, w.up, w.gone) : null;
            if (!pick) {
                setState({ boss: { ...w, busy: false } });
                return;
            }
            const next = hold({ ...w, cards: swapCards(w.cards, pick[0], pick[1]) }, 'swap', performance.now());
            setState({ boss: { ...next, beat: { kind: 'swap', seq: w.beat.seq + 1, ids: pick } } });
            bossLater(swapMs(), () => setState({ boss: { ...release(state.boss, 'swap', performance.now()), busy: false } }));
        });
    });
}

// The end (BACKLOG B-232): the fakes still on the table turn face up
// together, their wrong letters red; one by one each fixes itself (its
// letters, the robot says the word, it zaps him); then the final big zap,
// he bursts, the stage's part drops into the console's window ('won'), and
// the end card, where the part goes into its machine (bossCard, BACKLOG
// B-249). With no fakes left, straight to the final zap.
function bossEnding() {
    const b = state.boss;
    const fakes = b.cards.filter((c) => c.kind === 'fake' && !b.gone.includes(c.id)).map((c) => c.id);
    setState({ boss: { ...b, phase: 'ending', up: [], caught: null, shown: fakes, beat: { kind: 'show', seq: b.beat.seq + 1 } } });
    if (fakes.length) bossLater(BEAT.ending.show, () => bossFix(fakes, 0));
    else bossBurst();
}

function bossFix(fakes, i) {
    const b = state.boss;
    const card = b.cards.find((c) => c.id === fakes[i]);
    setState({ boss: { ...b, fixed: [...b.fixed, card.id],
        beat: { kind: 'fix', seq: b.beat.seq + 1, id: card.id, say: sayOf(card, BEAT.ending.swap / 1000) } } });
    bossLater(BEAT.ending.fix, () => (i + 1 < fakes.length ? bossFix(fakes, i + 1) : bossBurst()));
}

function bossBurst() {
    const b = state.boss;
    const e = BEAT.ending;
    setState({ boss: { ...b, phase: 'burst', beat: { kind: 'burst', seq: b.beat.seq + 1 } } });
    bossLater(e.swell + e.drop, () => {
        const w = state.boss;
        setState({ boss: { ...w, phase: 'won', beat: { kind: 'won', seq: w.beat.seq + 1 } } });
        bossLater(e.card, bossCard);
    });
}

// The win's end card (BACKLOG B-249): the theme's machine slides up into
// view and the part flies from the console's window into its own socket
// and clicks in (machinefx.js), and with the machine whole (its last part
// in; machine.js isWhole of the progress the win recorded) it powers on;
// `fitting` while it plays, over momentMs later, or at once on a tap
// (onBossSkip). The stars and the gears are on the card under the machine
// from the start.
function bossCard() {
    const b = state.boss;
    setState({ boss: { ...b, card: true, fitting: true } });
    bossLater(momentMs(isWhole((state.progress || {})[b.theme])), () => {
        if (state.boss.fitting) setState({ boss: { ...state.boss, fitting: false } });
    });
}

// A tap on the win's end card while its moment plays skips it to its end
// (the part in its socket, a whole machine lit; machinefx.js stops its
// motion and its sounds) and does nothing else: it is caught on the way
// down (capture), so the card's back and play again don't get it.
function onBossSkip(e) {
    const b = state.boss;
    if (state.screen !== 'boss' || !b || !b.fitting) return;
    e.preventDefault();
    e.stopPropagation();
    setState({ boss: { ...b, fitting: false } });
}

// He reached the vent: he dives in with the part. Lost (progress.js
// recordBoss: one more loss; the gears earned stay), the end card offers
// a retry.
function bossEscape() {
    const b = state.boss;
    const e = BEAT.escape;
    recordBoss(b.theme, b.stage, false);
    // a boss lost is a day played too (daily.js, BACKLOG B-250)
    setState({ progress: loadProgress(), daily: recordDay(dayOf(new Date())),
        boss: { ...hold(b, 'end', performance.now()), phase: 'escape', busy: true, up: [], caught: null,
        beat: { kind: 'escape', seq: b.beat.seq + 1 } } });
    bossLater(e.laugh + e.dive, () => {
        const w = state.boss;
        setState({ boss: { ...w, phase: 'lost', beat: { kind: 'lost', seq: w.beat.seq + 1 } } });
        bossLater(e.card, () => setState({ boss: { ...state.boss, card: true } }));
    });
}

// Memo (CLAUDE.md "Subscribers may keep a memo"): the boss clock this
// subscriber last heard, so only a new one arms the escape timer.
// Overwritten on every setState; never read by another module.
let clockHeard = null;

// The escape timer: on every new clock of a boss in play (he started,
// stopped, walked on, was knocked back or pushed), when he would reach
// the vent if nothing else happened (boss.js reachesAt); then, if that
// clock is still the boss's and he is there (thiefAt), his escape. A new
// clock arms its own; nothing else is kept outside state.
function armEscape(s) {
    const b = s.screen === 'boss' ? s.boss : null;
    const clock = b && b.phase === 'play' ? b.clock : null;
    if (clock === clockHeard) return;
    clockHeard = clock;
    if (!clock) return;
    const wait = () => {
        const w = state.boss;
        if (state.screen !== 'boss' || !w || w.clock !== clock || w.phase !== 'play') return;
        const now = performance.now();
        if (thiefAt(clock, now).p >= 1) {
            bossEscape();
            return;
        }
        const at = reachesAt(clock, now);
        if (at !== null) setTimeout(wait, Math.max(16, at - now));
    };
    const at = reachesAt(clock, performance.now());
    if (at !== null) setTimeout(wait, Math.max(16, at - performance.now()));
}

// The page hidden (another app, the phone locked): the thief stops until
// it shows again (hold 'away'), so a boss is never lost away from it.
function onBossAway(hidden) {
    const b = state.boss;
    if (state.screen !== 'boss' || !b || (b.phase !== 'entrance' && b.phase !== 'play')) return;
    const now = performance.now();
    setState({ boss: hidden ? hold(b, 'away', now) : release(b, 'away', now) });
}

// Back to the theme's stage map (the header's back arrow, the end card's
// back): the boss dropped, nothing recorded that was not already (a win
// or a loss is recorded as it happens; the gears earned stay).
function leaveBoss() {
    setState({ screen: 'stages', boss: null });
}

function onBossBack() {
    if (state.screen === 'boss') leaveBoss();
}

// The end card's play again: the same boss again, a new deck.
function onBossAgain() {
    const b = state.boss;
    if (state.screen !== 'boss' || !b || !b.card) return;
    const theme = state.themes.find((t) => t.name === b.theme);
    if (theme) startBoss(theme, b.stage);
}

// The round end's thief button: the boss of the stage the round just
// cleared.
function onRoundBoss() {
    if (state.screen !== 'round-end') return;
    const theme = state.themes.find((t) => t.name === state.theme);
    if (theme) startBoss(theme, state.round.stage);
}

// --- A new game opens (BACKLOG B-237, newgame.js, crate.js) ---

// The new-game moment: on a crate screen (crate.js crateScreen: the stage
// map, the round end) with no crate playing, when a game the player has
// unlocked has not had its moment yet (newgame.js newGames: it just
// unlocked, by a boss won or a round's end, or before B-237), its crate
// starts, after the render of the screen (a microtask), so the screen's
// own render and its celebrations come first and the crate plays over
// them. One game at a time, in games.js GAMES order; the next one's (if
// two unlocked at once) when this one ends. A crate whose screen is left
// (a key press under it: taps land on the crate) is over.
function armCrate(s) {
    if (s.crate && !crateScreen(s.screen)) {
        queueMicrotask(() => {
            if (state.crate && !crateScreen(state.screen)) setState({ crate: null });
        });
        return;
    }
    if (s.crate || !crateScreen(s.screen) || s.startingRound) return;
    if (!newGames(s.progress, s.themes, s.newgame).length) return;
    queueMicrotask(startCrate);
}

// The crate of the first game newGames gives: its moment is noted as had
// at once (newgame.js markMoment; a tap that skips it counts), and it ends
// CRATE.length later, if it is still the one playing. The run and the
// game live in state.crate; nothing is kept outside state.
function startCrate() {
    if (state.crate || !crateScreen(state.screen) || state.startingRound) return;
    const [game] = newGames(state.progress, state.themes, state.newgame);
    if (!game) return;
    const run = (state.crateRuns || 0) + 1;
    setState({ crate: { game, run }, crateRuns: run, newgame: markMoment(game) });
    setTimeout(() => {
        if (state.crate && state.crate.run === run) setState({ crate: null });
    }, CRATE.length);
}

// A tap anywhere while the crate plays skips it: it ends at once (crate.js
// stops its motion and its sounds; the icon is on the shelf).
function onCrateSkip() {
    if (state.crate) setState({ crate: null });
}

// What the demo mitten's tap does in each game with a demo (newgame.js
// DEMOS), by the round's game: on the screw puzzle it taps the step's
// bolt as the kid's tap would (BACKLOG B-237, B-248); the runner has none (B-241:
// its mitten only shows the kid the lane to tap, and the kid's own tap
// moves him and starts the row; coach.js never calls onTap there), nor do
// the sorting bins (B-259: its mitten only shows the card's ghost going
// into the right bin; the kid's own drop sorts the card), nor the runner's
// letters mode (B-263: as the runner's, one tap would catch the letter for
// the kid), nor merge sorting (B-267: its mitten only shows a card's ghost
// going onto the other card of its theme; the kid's own join answers them).
const DEMO_TAPS = { screw: (step) => tap('bolt', step.bolt) };

// The demo's mitten taps its step (coach.js renderCoach): the round's game
// gets it as the kid's tap (DEMO_TAPS), while it is still the demo's step
// (coach.js demoCoach).
function onDemoTap(step) {
    const now = demoCoach(state);
    const play = DEMO_TAPS[state.round.game];
    if (play && now && step && now.kind === step.kind && now.bolt === step.bolt) play(now);
}

// --- Header: the mute toggle (BACKLOG B-108, B-108b) ---

// The toggle shows the speaker glyph and the switch with its knob right,
// or the muted speaker and the knob left while muted (class is-muted; CSS
// shows one of the two icons and one of the two switch images). On every
// screen.
function renderMute(state) {
    const btn = $('mute-btn');
    btn.classList.toggle('is-muted', state.muted);
    btn.setAttribute('aria-pressed', String(state.muted));
}

// Flip the flag and remember it. Muting while the word plays ends it
// (audio.js stops every sound on mute), so the speaker goes back to off.
function onMute() {
    const muted = !state.muted;
    saveMuted(muted);
    setState(muted ? { muted, speaking: false } : { muted });
}

// --- Header: the music toggle (BACKLOG B-245) ---

// The toggle shows its two notes, or while the music is off the notes
// dimmed with a small cross (class is-off; CSS), and says it in
// aria-pressed. On every screen but the play screen and the boss (CSS,
// where the back arrow is). The mute stays the master: muted, no music
// plays whatever it shows (audio.js musicLevel).
function renderMusic(state) {
    const btn = $('music-btn');
    btn.classList.toggle('is-off', !state.music);
    btn.setAttribute('aria-pressed', String(state.music));
}

// Flip the music on or off and remember it (audio.js saveMusic); audio.js
// fades it in or out on the change.
function onMusic() {
    const music = !state.music;
    saveMusic(music);
    setState({ music });
}

// --- Gallery (sticker book) screen ---

// Opened from the theme screen only; Back returns there. Nothing else in
// state changes: the book is read by gallery.js through stickers.js.
function onStickers() {
    setState({ screen: 'gallery' });
}

function onGalleryBack() {
    setState({ screen: 'theme' });
}

// --- The lab screen, the shop (BACKLOG B-253, labview.js) ---

// Opened from the theme screen only (#lab-btn); Back returns there. The
// preview ends with the screen. The gears the kid has now are seen (lab.js
// afterSeen, BACKLOG B-255): the lab button glows again only when they
// reach a decoration dearer than these.
function onLab() {
    if (state.screen !== 'theme') return;
    setState({ screen: 'lab', labPreview: null, lab: saveLab(afterSeen(state.lab, state.gears)) });
}

function onLabBack() {
    if (state.screen !== 'lab') return;
    setState({ screen: 'theme', labPreview: null });
}

// A tap on a decoration on the bench, or up in its spot (labview.js
// benchTap): a preview (its tap's time, for RETAP_MS); a buy (gears.js
// spend takes its price, lab.js afterBuy saves it, in one setState with
// the gears after it; the store having fewer after all counts as too few);
// too few gears (labBroke one more: the dud latch and the counter's
// flicker); an owned one put up or taken down (lab.js afterPlace,
// afterTakeDown). Each but a preview ends the preview; a fast second tap
// ('none') changes nothing. While the bench's ghost mitten shows (coach.js
// labCoach, BACKLOG B-255) the tap also ends it for good (lab.js
// afterCoach), in the same setState.
function onLabTap(id) {
    if (state.screen !== 'lab') return;
    const now = performance.now();
    const { kind } = benchTap(state.lab, state.gears, state.labPreview, id, now);
    const lab = labCoach(state) ? afterCoach(state.lab) : state.lab;
    const coached = lab !== state.lab ? { lab: saveLab(lab) } : {};
    if (kind === 'preview') {
        setState({ ...coached, labPreview: { id, at: now } });
    } else if (kind === 'buy') {
        const gears = spendGears(decorOf(id).price);
        if (gears === null) setState({ ...coached, labPreview: null, labBroke: state.labBroke + 1 });
        else setState({ labPreview: null, gears, lab: saveLab(afterBuy(lab, id)) });
    } else if (kind === 'broke') {
        setState({ ...coached, labPreview: null, labBroke: state.labBroke + 1 });
    } else if (kind === 'place') {
        setState({ labPreview: null, lab: saveLab(afterPlace(lab, id)) });
    } else if (kind === 'down') {
        setState({ labPreview: null, lab: saveLab(afterTakeDown(lab, decorOf(id).spot)) });
    } else if (lab !== state.lab) {
        setState(coached);
    }
}

// A tap on the lab screen off the decorations: the preview ends.
function onLabElse() {
    if (state.screen !== 'lab' || !state.labPreview) return;
    setState({ labPreview: null });
}

// --- The day's box (BACKLOG B-254, daybox.js; daily.js) ---

// A tap on the theme screen's box (#day-box), on today's record as stored
// (daily.js load). A box not ready knocks (dayKnocks one more: daybox.js
// rattles it). A ready one gives its gift, saved here at the tap, exactly
// one: daily.js giftFor (the spares held, bulbs.js load; the decorations
// not owned, lab.js notOwned; the box's random numbers, boxRand of the
// player and its day) applied by gears.js add, bulbs.js addSpare or lab.js
// afterGive and save; then daily.js open marks it opened. Its opening
// plays (state.dayGift { gift, run }) and ends DAY_BOX.length later, if it
// is still the one playing. Nothing while one plays.
function onDayBox() {
    if (state.screen !== 'theme' || state.dayGift) return;
    const today = dayOf(new Date());
    const record = loadDaily();
    if (boxState(record, today) !== 'ready') {
        setState({ daily: record, dayKnocks: (state.dayKnocks || 0) + 1 });
        return;
    }
    const lab = loadLab();
    const gift = giftFor(record, { spares: loadSpares(), notOwned: notOwned(lab) }, boxRand(state.player, record.played));
    const patch = {};
    if (gift.kind === 'gears') patch.gears = addGears(gift.n);
    else if (gift.kind === 'bulb') addSpare();
    else if (gift.kind === 'decor') patch.lab = saveLab(afterGive(lab, gift.id));
    const run = (state.dayRuns || 0) + 1;
    setState({ ...patch, daily: openDay(today), dayGift: { gift, run }, dayRuns: run });
    setTimeout(() => {
        if (state.dayGift && state.dayGift.run === run) setState({ dayGift: null });
    }, DAY_BOX.length);
}

// A tap anywhere while the box opens (#day-gift) skips it: it ends at once
// (daybox.js settles it and stops its sounds; the gift is already saved).
function onDayGiftSkip() {
    if (state.dayGift) setState({ dayGift: null });
}

// The theme screen left while the box opens: its opening ends.
function armDayGift(s) {
    if (!s.dayGift || s.screen === 'theme') return;
    queueMicrotask(() => {
        if (state.dayGift && state.screen !== 'theme') setState({ dayGift: null });
    });
}

// --- The first time (BACKLOG B-255) ---

// The robot's point at the lab button glowing for the first time
// (character.js labNudgeDue, his labNudge moment): once per player, noted
// (lab.js afterNudge) after the render that decided it (a microtask), so
// his moment is played first and does not come again.
function armLabNudge(s) {
    if (!labNudgeDue(s)) return;
    queueMicrotask(() => {
        if (labNudgeDue(state)) setState({ lab: saveLab(afterNudge(state.lab)) });
    });
}

// --- Wiring ---

// The taps the boost tray hands back (boosttray.js), for the round's
// game (tap, BACKLOG B-233).
const BOOST_TAPS = { onPick: (kind) => tap('boostPick', kind), onSlot: (index) => tap('boostSlot', index) };
// The boss screen's card taps (bossview.js).
const BOSS_TAPS = { onCard: onBossCard };
// The screw puzzle's bolt taps (screwview.js), for the round's game.
const SCREW_TAPS = { onBolt: (id) => tap('bolt', id) };
// The runner's lane taps and swipes (runnerview.js), for the round's game
// (gates mode or the letters mode, BACKLOG B-261).
const RUNNER_TAPS = { onLane: (lane) => tap('lane', lane), onSwipe: (dir) => tap('swipe', dir) };
// The sorting bins' taps and drops (sortview.js), for the round's game.
const SORT_TAPS = { onBin: (index) => tap('bin', index) };
// Merge sorting's board's taps (mergeview.js, BACKLOG B-265): a pile let
// go over another pile's place, a tap on a card or a crate.
const MERGE_TAPS = { onJoin: (from, to) => tap('join', from, to), onCard: (place) => tap('card', place) };
// The lab screen's taps (labview.js, BACKLOG B-253): a stand on the bench,
// a decoration up in its spot (the one there, or the preview), anywhere
// else.
const LAB_TAPS = {
    onStand: onLabTap,
    onSpot: (spot) => {
        const id = spotTarget(state.lab, state.labPreview, spot);
        if (id) onLabTap(id);
    },
    onElse: onLabElse,
};

subscribe(renderScreens);
subscribe((s) => renderStart(s, START));   // after renderScreens: focuses the name field once it shows
subscribe(renderPlayerButton);
subscribe(renderThemeButtons);
subscribe(renderCard);
subscribe(renderPlayDecor);    // the lab's decorations round the TV (BACKLOG B-252), before celebrate.js (their cheer)
subscribe((s) => renderScrew(s, SCREW_TAPS));   // the screw puzzle's board and cup (BACKLOG B-248)
subscribe(renderScrewFx);     // after the card and the board: moves their bolts, plates and letters, to the slots and the tray
subscribe((s) => renderRunner(s, RUNNER_TAPS));   // the runner's track, its row of gates and the robot on it (BACKLOG B-239), after the card (its rail)
subscribe(renderRunnerFx);    // after the track: its feel, his rise, lean, bumps and passes, the letters flying to the slots (B-240)
subscribe((s) => renderSort(s, SORT_TAPS));   // the sorting bins and the card on the rail (BACKLOG B-257), after the card (its rail)
subscribe(renderSortFx);      // after the bins: their feel, a new card's slide in, the drops into a bin, a wrong bin's spring back, the reveal's flight (B-258)
subscribe((s) => renderMerge(s, MERGE_TAPS));   // merge sorting's board, its cards and crates (BACKLOG B-265), after the card (its rail)
subscribe(renderMergeFx);     // after the board: its feel, the deal, the joins, the full bin, a wrong join's bounce, the reveal's flight (B-266)
subscribe((s) => renderBoost(s, BOOST_TAPS));   // after the card render: places the boost tray and the glowing slots on it
subscribe(renderFeedback);    // after the card render: keys off its DOM (and the boost tray's)
subscribe((s) => renderTv(s, onTuned));   // after the card render: tunes in to its picture
subscribe((s) => renderPicture(s, winSound));   // after the TV: the picture's life once it has locked (BACKLOG B-221), its win (B-222; a word's own, B-228) and the win's sounds
subscribe(renderControls);
subscribe((s) => renderCoach(s, onDemoTap));   // after the card, the controls and the track: the ghost mitten finds the tiles, slots and dome (and a new game's demo: its bolts, B-237; the right gate's sign, B-241, or letter block, B-263; the card and the right bin, after the card's slide, B-259; merge sorting's piles, after the deal, B-267; the first time, the day's box and the lab's bench, found 200 ms after their screen shows, B-255)
subscribe((s) => renderRobot(s, peekLine));   // his idle peeks whisper (audio.js, B-224)
subscribe(armPress);          // his press nudge, a while after every slot is filled (B-226)
subscribe(armRun);            // the runner's rows: each one's pass and the next one (B-239; the letters mode's too, B-261)
subscribe(renderRoundEnd);
subscribe(renderLocks);       // after the theme cards and the round-end render, before celebrate.js (it pops the round's key)
subscribe(renderGears);       // before celebrate.js, which flies cogs to the console's counter
subscribe(renderDayBox);      // the day's box (BACKLOG B-254): after the header's gear counter, whose count its gift of gears holds as its cogs fly
subscribe(armDayGift);        // the theme screen left: the box's opening ends
subscribe(renderGallery);
subscribe((s) => renderLab(s, LAB_TAPS));   // the lab screen, the shop (BACKLOG B-253): after the header's gear counter, whose count a buy holds as its cogs fly
subscribe((s) => renderStageMap(s, onStation));
subscribe((s) => renderBoss(s, BOSS_TAPS));   // the boss screen (BACKLOG B-232)
subscribe(renderBossFx);      // after the boss render: its beats' motion
subscribe(renderMachineFx);   // after the boss render: a win's part going into its machine (B-249)
subscribe(armEscape);         // the thief reaching the vent
subscribe(renderCelebrate);   // after the card and round-end renders: keys off their DOM
subscribe(renderCrate);       // after the stage map and the round end: a new game's crate over them (B-237)
subscribe(armCrate);          // a game just unlocked: its crate starts
subscribe(renderMenuRobot);   // after the theme cards, the stage map, the round end and the crate: the robot on the menu screens, placed by them (B-243)
subscribe(armLabNudge);       // his point at the lab button glowing for the first time, noted once he has it (B-255)
subscribe(renderMute);
subscribe(renderMusic);
subscribe(renderSound);       // the robot's clips (character.js's table) and the mute

// Every frame, the robot shows his voice (BACKLOG B-210): audio.js's
// analyser samples of the clip he is saying, or null, to character.js.
// Render input only, never state.
gsap.ticker.add(() => renderTalk(voiceWave()));
// The same wave to the robot on the menu screens (menurobot.js, BACKLOG
// B-243): his greeting, his round-end and key lines, his theme-open line.
gsap.ticker.add(() => renderMenuTalk(voiceWave()));
// Every frame on the boss screen, the thief's place from his clock (BACKLOG
// B-232: a pure function of time, boss.js thiefAt; never a setState), the
// fuse bar he rides (BACKLOG B-247: what is left, its colour, its last
// seconds' shake) and his ticking (audio.js bossTick).
gsap.ticker.add(() => renderBossClock(state, performance.now(), bossTick));
// Every frame on a runner word, its row's place from its clock (BACKLOG
// B-239: runner.js rowAt, a pure function of time; never a setState).
gsap.ticker.add(() => renderRunClock(state, performance.now()));

// The play screen's console taps go to the round's game (tap, BACKLOG
// B-233).
$('check-btn').addEventListener('click', () => tap('dome'));
$('reset-btn').addEventListener('click', () => tap('lever'));
$('speak-btn').addEventListener('click', () => tap('speak'));
$('play-again-btn').addEventListener('click', onPlayAgain);
$('themes-btn').addEventListener('click', onThemes);
$('stickers-btn').addEventListener('click', onStickers);
$('gallery-back-btn').addEventListener('click', onGalleryBack);
$('lab-btn').addEventListener('click', onLab);
$('lab-back-btn').addEventListener('click', onLabBack);
$('stages-back-btn').addEventListener('click', onThemes);
$('mute-btn').addEventListener('click', onMute);
$('music-btn').addEventListener('click', onMusic);
$('player-btn').addEventListener('click', onSwitchPlayer);
$('picker-back-btn').addEventListener('click', onPickBack);
$('namer-ok-btn').addEventListener('click', onNameOk);
$('namer-back-btn').addEventListener('click', onNameBack);
$('player-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onNameOk(); } });
$('play-back-btn').addEventListener('click', onPlayBack);
$('console-gears').addEventListener('click', () => tap('boost'));
$('boss-btn').addEventListener('click', onRoundBoss);
$('boss-back-btn').addEventListener('click', onBossBack);
$('boss-again-btn').addEventListener('click', onBossAgain);
$('boss-end').addEventListener('click', onBossSkip, true);
$('boost-scrim').addEventListener('click', () => tap('boostClose'));
$('newgame').addEventListener('click', onCrateSkip);
$('day-box').addEventListener('click', onDayBox);
$('day-gift').addEventListener('click', onDayGiftSkip);
// Any touch, click or key counts as input for the idle timer (capture:
// seen before a block or a control handles it).
document.addEventListener('pointerdown', onInput, true);
document.addEventListener('keydown', onInput, true);
// On a desktop the arrow keys steer the runner a lane up or down (BACKLOG
// B-239; in both its modes, B-261: a game with a swipe), for the round's
// game.
document.addEventListener('keydown', (e) => {
    if (state.screen !== 'play' || !playOf(state.round.game).swipe) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    tap('swipe', e.key === 'ArrowUp' ? -1 : 1);
});

// The first render: the start screen comes up out of the dark (screens.js's
// veil fades away, BACKLOG B-242).
renderScreens(state);
// The players on this device, for the start screen's cards (players.js),
// first: the start screen's first render already shows them, so a
// returning player's start does not fetch the new-player picker's
// pictures (BACKLOG B-229).
setState({ players: loadPlayers().list });
// The sounds (audio.js; nothing plays until the first gesture, and since
// BACKLOG B-229 nothing downloads until the page is idle), then the
// remembered mute flag and music toggle (BACKLOG B-245; the music starts
// with the first gesture). No level is read any more (BACKLOG B-215): a
// `flip.level` left in the browser by an earlier version is ignored.
initAudio();
setState({ muted: loadMuted() });
setState({ music: loadMusic() });
// The kid's progress per theme (progress.js, BACKLOG B-217), for the
// theme cards' bulbs and the stage map.
setState({ progress: loadProgress() });
// The player's theme keys (keys.js; human, 2026-10-24), for the locked
// theme cards and the key holder.
setState({ keys: loadKeys() });
// The kid's gears (gears.js, BACKLOG B-218), for the gear counters.
setState({ gears: loadGears() });
// The player's new-game moments and demos had (newgame.js, BACKLOG B-237).
setState({ newgame: loadNewgame() });
// The player's days played, streak and day's box (daily.js, BACKLOG B-250).
setState({ daily: loadDaily() });
// The player's lab decorations (lab.js), shown round the TV on the play
// screen (decorview.js, BACKLOG B-252) and sold on the lab screen
// (labview.js, BACKLOG B-253).
setState({ lab: loadLab() });
loadThemes();

// Box sizing depends on the row width (layout.js); re-render on rotate,
// and the boost tray or its glowing slots follow (boosttray.js).
window.addEventListener('resize', () => {
    renderCard(state);
    renderScrew(state, SCREW_TAPS);
    renderRunner(state, RUNNER_TAPS);
    renderSort(state, SORT_TAPS);
    renderMerge(state, MERGE_TAPS);
    resetCoach();
    renderCoach(state, onDemoTap);
    renderBoost(state, BOOST_TAPS);
    renderMenuRobot(state);
});
// The robot on the menu screens stands in a fixed layer (menurobot.js,
// BACKLOG B-243): on a phone short enough that a menu screen scrolls, he
// moves with what he stands by.
window.addEventListener('scroll', () => renderMenuRobot(state), { passive: true, capture: true });
// So does the first time's ghost mitten on the day's box or the lab's
// bench (coach.js followCoach, BACKLOG B-255), its tap loop running on, and
// the sorting bins' demo mitten and its ghost card with the card on the
// play screen, which pans on a short phone (B-259), and merge sorting's
// with its board (B-267).
window.addEventListener('scroll', followCoach, { passive: true, capture: true });

// The picture's life (picture.js, BACKLOG B-221) and its win (B-222,
// B-228) stop while the page is hidden; the life starts again when it
// shows. The thief (B-232) and the runner's row (B-239) stand still.
document.addEventListener('visibilitychange', () => {
    renderPicture(state, winSound);
    onBossAway(document.hidden);
    onRunAway(document.hidden);
});

// Dev hook for tools/shot.mjs --eval only: lets a screenshot script drive
// screens through setState. Nothing in the game reads window.flip.
window.flip = { state, setState };
