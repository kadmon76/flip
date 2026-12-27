// state.js — single source of truth for game state.
// Only this module mutates state; everything else calls setState().

export const state = {
    screen: 'start',            // 'start' | 'theme' | 'stages' | 'play' | 'round-end' | 'gallery' | 'boss' (BACKLOG B-232: the play scene, screens.js) | 'lab' (BACKLOG B-253: the lab screen, the shop)
    // The players on this device (players.js load(): [{ id, pic }]), for
    // the start screen's cards (start.js), and the one playing in this
    // session, set when the kid taps their card or picks a new picture
    // (main.js); null until then. players.js stays the only reader and
    // writer of the stored list. `picking`: the start screen shows the
    // picture picker for a new player instead of the players' cards.
    players: [],
    player: null,
    picking: false,
    // The picture picked for a new player while the kid types their name
    // (the name step, human 2026-10-24), else null.
    naming: null,
    // The word showing is the player's first word ever: coach.js shows the
    // tutorial on it (its step is coach.js coachStep, from the word's
    // state) and the robot says his tutorial lines (character.js). Set by
    // main.js startRound for a player who has not seen it and has solved
    // no word, cleared with the next word.
    tutorial: false,
    // The word showing is a new game's first-time demo (BACKLOG B-237,
    // B-241, B-259, B-263, B-267): the first word of the player's first round of a game with a
    // demo (newgame.js needsDemo; its step coach.js demoCoach: the screw
    // puzzle's, screwCoach, BACKLOG B-248, the ghost mitten taps a plain
    // bolt, the word's first letter, a later letter, which goes to the
    // tray, and the next letter, which snaps it in (no step fills the
    // word's last slot, screw.js demoTaps; the demo round serves a 4+
    // letter word first, screw.js demoFirst); the runner's,
    // runnerCoach, the word's first row waits at the track's right edge
    // while the mitten taps the right gate's lane, until the kid taps
    // one; the sorting bins', sortCoach, BACKLOG B-259, the mitten carries
    // a ghost of the card on the rail into the right bin, until the kid's
    // first drop or bin tap; the runner's letters mode's, lettersCoach,
    // BACKLOG B-263, each of the word's first two rows waits at the right
    // edge while the mitten taps the right letter's block, until the kid
    // taps a lane; merge sorting's, mergeCoach, BACKLOG B-267, the mitten
    // carries a ghost of a card onto the other card of its theme, until
    // the kid's first join, which ends it, main.js mergeDemoOver), its
    // first wrong pass, drop or join, or its first
    // letter to the screw puzzle's tray, free (newgame.js freeMiss). Set by main.js
    // startRound, cleared with the next word and when the round is left.
    demo: false,
    themes: [],                 // [{ name, dataUrl, image, words: [{ word, image }], stages }] from themes.json and the data files; image is the first word's; stages: stage.js stagesOf(data), the stages the data has words in (BACKLOG B-217)
    // The theme being played: set when its card is tapped (its stage
    // screen, BACKLOG B-217) and kept through its rounds, their round end
    // and the play screen's back arrow to its stage screen; null on the
    // theme screen.
    theme: null,
    // The kid's progress per theme as progress.js load() reads it from
    // the browser ({ "<theme>": { solved, cleared, bosses, bossLosses } },
    // the bosses since BACKLOG B-232): main.js sets it at start-up, again
    // after each round's record and after a boss is won or lost, so the
    // theme cards' bulbs and the stage map (BACKLOG B-217) are a render of
    // state.
    // progress.js stays the only reader and writer of the stored copy.
    progress: {},
    // The kid's gears (BACKLOG B-218, PROGRESSION.md "Gears"), as gears.js
    // reads them from the browser: main.js sets it at start-up (load())
    // and to gears.js add()'s return when a word is checked correct and
    // when a round reaches its end, so the gear counters (cogs.js) are a
    // render of state. gears.js stays the only reader and writer of the
    // stored count. A boost (BACKLOG B-219) and a decoration bought on the
    // lab screen (BACKLOG B-253) set it to gears.js spend()'s return when
    // they happen.
    gears: 0,
    // The player's theme keys as keys.js load() reads them ({ opened,
    // bonus, dry }; human, 2026-10-24): main.js sets it at start-up, when
    // a player starts (startAs), when a key opens a theme (onTheme) and
    // after each round's record. Which themes are locked and how many keys
    // are held are keys.js keysView of it and state.progress.
    keys: { opened: [], bonus: 0, dry: 0 },
    // The player's days as daily.js load() reads them ({ played, streak,
    // opened, openedOn, boxes }; BACKLOG B-250, PROGRESSION.md "Coming
    // back"): main.js sets it at start-up, when a player starts (startAs),
    // and to daily.js played()'s return when a round reaches its end and
    // when a boss ends (won or lost), and to daily.js open()'s return when
    // the kid opens the day's box (main.js onDayBox, BACKLOG B-254). The
    // streak and the day's box are daily.js streakOf and boxState of it;
    // the box on the theme screen (#day-box, daybox.js) is a render of it.
    // daily.js stays the only reader and writer of the stored record.
    daily: { played: null, streak: 0, opened: null, openedOn: null, boxes: 0 },
    // The day's box opening now (BACKLOG B-254, daybox.js; main.js
    // onDayBox): { gift, run }, `gift` daily.js giftFor's (already saved at
    // the tap), `run` one more than the run before (dayRuns); or null.
    // Cleared when its moment ends (daybox.js DAY_BOX.length), on a tap
    // that skips it (onDayGiftSkip) and when the theme screen is left.
    dayGift: null,
    // Openings of the day's box this session; a new one's `run` is one more.
    dayRuns: 0,
    // Taps on a day's box that is not ready yet (BACKLOG B-254): each one
    // more rattles it once with two knocks (daybox.js), so only the change
    // matters; counted over the session.
    dayKnocks: 0,
    // The player's lab decorations as lab.js load() reads them ({ owned,
    // placed }, and once set its first-time notes seenGears, nudged and
    // coached, BACKLOG B-255; BACKLOG B-251, B-252): main.js sets it at
    // start-up and when
    // a player starts (startAs); decorview.js draws the ones `placed` shows
    // round the TV on the play screen (#play-decor) and on the lab screen
    // (#lab-decor, BACKLOG B-253), and to lab.js save()'s return after a
    // buy, a placing or a taking down on the lab screen (main.js
    // onLabTap), and after the lab screen shows (onLab), the robot's point
    // at the lab button (armLabNudge) and the kid's first tap under the
    // bench's mitten (onLabTap; B-255). lab.js stays the only reader and
    // writer of the stored record.
    lab: { owned: [], placed: {} },
    // The lab screen's preview (BACKLOG B-253, labview.js benchTap): null,
    // or { id, at } after a first tap on a decoration not owned: it lifts
    // on the bench and shows in its spot at 0.6; `at` is the tap's
    // performance.now(), so a second tap within labview.js RETAP_MS of it
    // never buys. main.js onLabTap sets and ends it; leaving the lab
    // screen and a player starting end it.
    labPreview: null,
    // Times the kid tried to buy a decoration with too few gears (BACKLOG
    // B-253): each one more plays the dud latch and the header counter's
    // flicker once (labview.js), so only the change matters; counted over
    // the session. Apart from lockedTaps: the robot is not on the lab
    // screen and shakes no head.
    labBroke: 0,
    // The data file of the round's theme ({ "cat": { image, audio, stage,
    // break }, ... }), set by startRound with the round and kept to its
    // round-end screen (the round's stage's words, progress.js afterRound;
    // the theme's stages, stage.js stagesOf); null with no round in play
    // (the theme and stage screens). In a sorting round (BACKLOG B-257) it
    // holds every card's entry, the bin themes' data merged (sort.js
    // mergeData); the round's theme's own is round.themeData. So in a merge
    // round (BACKLOG B-265), the two themes' data.
    data: null,
    // The round's theme's wins file (BACKLOG B-228: each word's own win on
    // a correct word, static/data/wins/<theme>.json, read by wins.js
    // wordWin; picture.js plays it, audio.js its sounds), fetched with the
    // data file by startRound and kept with it; null for a theme with none
    // and with no round in play. In a sorting round (BACKLOG B-257) the
    // bin themes' wins files merged (sort.js mergeWins).
    wins: null,
    // [{ word, image, audio, break }] for the current round (main.js
    // startRound); onNext may swap the next two for solved words of the
    // theme's earlier stages after three not clean in a row (BACKLOG
    // B-220, round.js swapForStruggle). A sorting round's (BACKLOG B-257)
    // also have their `theme`, their bin.
    words: [],
    // results[i] = { word, correct, clean, boosted?, newSticker?, counts?, theme? }:
    // written by main.js settle for every game (BACKLOG B-233); counts:
    // false on a word of a recognition game (games.js resultOf: not
    // solved, no sticker, kept on the missed list); clean
    // (BACKLOG B-218, gears.js isClean) when checked correct on the first
    // check with no boost; boosted (BACKLOG B-219, every checked word) when
    // the word took a boost (boost.js isBoosted); theme on a sorting word
    // (BACKLOG B-257: its card's theme, missed.js records it there);
    // newSticker on a correct word, true when it was clean
    // and new in the sticker book (stickers.js add). stage is the stage the round is
    // played at (BACKLOG B-215: 1-5 or 'long', stage.js STAGES), set when
    // a station on the theme's stage map is tapped (its stage, BACKLOG
    // B-217) or play again is (startRound: the theme's current stage,
    // progress.js currentStage, BACKLOG B-216) and fixed for the
    // round (null while no round is in play); the round's rules are
    // stage.js stageRules(round.stage), for every word of the round.
    // cleared and justCleared are set when the round is recorded, at its
    // end (main.js onNext, progress.js record; BACKLOG B-216): the theme's
    // cleared stages after the round, and whether this round cleared its
    // stage (the round-end's stage bulbs; celebrate.js flares that bulb,
    // BACKLOG B-244).
    // keyEarned (keys.js record, at the round end): the round brought a
    // theme key the kid can use now (locks.js shows it, celebrate.js pops
    // it, the robot says his key line).
    // bulbs (BACKLOG B-231, bulbs.js startBulbs): the bulbs the round
    // started with, 3 and the player's spare bulbs (up to 5), as many as
    // the TV shows; spareEarned (bulbs.js record, at the round end): a
    // perfect round brought a new spare bulb (main.js shows it beside the
    // stars, celebrate.js pops it in). game (BACKLOG B-233): the game the
    // round plays, a games.js GAMES id picked by main.js startRound
    // (games.js pickGame; the tutorial word's round is classic) and fixed
    // for the round; main.js PLAYS and character.js GAME_MOMENTS play it
    // ('classic', 'runner', the runner's gates mode, BACKLOG B-239,
    // 'screw', the screw puzzle, BACKLOG B-236, B-248, 'sort', the sorting
    // bins, B-257, 'letters', the runner's letters mode, B-261, or 'merge',
    // merge sorting, B-265); null while no
    // round is in play. board (BACKLOG B-248; a screw puzzle's round and a
    // merge round only, absent on the others): the round's one board (screw.js makeBoard:
    // its plates, bolts, cup, fallen plates and tray, whose slots are the
    // round's bulbs; main.js replaces it on every tap, screw.js tapBolt and
    // startWord); a screw puzzle's round has as many words as fit on it
    // (`size`, 5 down to 2, screw.js fitRound) and `bulbs` tray slots. A
    // merge round's (BACKLOG B-265): merge.js makeBoard's (its piles, each
    // card's misses, the hint, the words answered, `over`), with the joins
    // made so far (`joins`) and the last one (`last`: { kind: 'right' |
    // 'wrong' | 'reveal', from, to, missed }, for its lamps and the robot;
    // a reveal's also `wrong`, the wrong join's { from, to }, for
    // mergefx.js's bounce before the card flies, BACKLOG B-266);
    // main.js replaces it on every join. There `index` counts the words
    // answered so far, and `results` are theirs, in the order they were
    // answered (each with its card's theme).
    // bins and themeData (BACKLOG B-257; a sorting round's only, absent on
    // the others): the round's bins (sort.js sortRound: theme names, in the
    // theme screen's order) and the round's theme's own data file (state.data
    // holds every card's; progress.js record and the stage bulbs read this);
    // a merge round has themeData too (BACKLOG B-265), its bins null.
    round: { index: 0, size: 5, stage: null, bulbs: 3, results: [], cleared: [], justCleared: false, keyEarned: false, spareEarned: false, game: null },
    // A round is being set up: true from a tap that starts one (a station
    // on the stage map, play again) until main.js startRound has the theme's data file
    // and shows the round, or finds the kid has left the screen the tap came
    // from (BACKLOG B-217) and starts none. A second tap meanwhile starts nothing.
    startingRound: false,
    current: {
        word: null,
        image: null,
        audio: null,            // the word's audio file from the content JSON, or none
        // the letters on the first slot row of a 9-10 letter word (its
        // `break` in the content JSON; round.js makeWord, layout.js
        // slotLayout, BACKLOG B-213), or null
        break: null,
        // placed[i] is null or { letter, tileId, locked?, hint?, boost? }; one slot per letter of word. locked: true (stage 1's given first letter, round.js makeWord; a letter the last wrong check found right that the lever kept, drag.js leverResult; the robot's letter on the second miss, drag.js giveHint, which is also hint: true; a boost's letter, boost.js giveLetter, BACKLOG B-219, which is also boost: true) stays put: no drag, tap out or drop on it (drag.js isLocked). The lever always leaves the given letter, the hint letter and a boost's letter; a start-over pull sends a lever-locked one back
        placed: [],
        // tray is [{ id, letter, used, given?, extra?, gone? }] in tray display order (given: stage 1's first letter's block, which has no bench spot; extra: on a stage with extras, a block whose letter is not in the word, round.js makeWord, never used by the hint or the reveal; gone: an extra block the clean-up boost took away, boost.js cleanUp, BACKLOG B-219: it is in no slot, keeps its bench spot empty and never comes back); used: it is in a slot; id is stable
        // for the life of the word so the DOM tile can be keyed to it
        tray: [],
        // 'playing' | 'wrong' (checked, not revealed; the next block move
        // makes it 'playing' again, as does the robot's letter when it
        // finishes the word, drag.js afterHint) | 'correct' | 'revealed'
        // | 'stuck' (a screw puzzle's word whose letter found the tray full,
        // BACKLOG B-248: the round ends after it)
        status: 'playing',
        // The reset lever's facts (BACKLOG B-215b, PROGRESSION.md "Lever
        // rule", drag.js leverResult). rightAtCheck: per slot, the tile id
        // the word's last wrong check found right there, else null (drag.js
        // checkedWrong); null before any wrong check and after a start-over
        // pull. A pull keeps those blocks still in their own slot, locked,
        // and sends every other letter back.
        rightAtCheck: null,
        // true after a lever pull (drag.js returnAll), false after any
        // block move (a drag, a tap, the robot's letter landing: placeIn,
        // takeOut, giveHint; a boost, boost.js) and after a wrong check; a
        // pull while it is true starts the word over.
        justPulled: false,
        // Boosts (BACKLOG B-219, boost.js). filledOnce: per slot, whether a
        // block has been in it yet (round.js makeWord, drag.js placeIn);
        // the boost button stays off until every slot has been filled once
        // (boost.js tried). boosts: the boosts the word has taken (one per
        // word, boost.js PER_WORD).
        filledOnce: [],
        boosts: 0,
        // The boost the word took last ('remember', 'first' or 'cleanup';
        // main.js pay), for the robot's line on it (BACKLOG B-224); null
        // (or absent) before any.
        boostKind: null,
        // The word's own wrong checks (BACKLOG B-231; main.js onCheck), 0
        // (or absent) on a new word: its second brings the robot's letter
        // (B-206), its third reveals it (bulbs.js missKind), and a word
        // with one is not clean (gears.js isClean). Counted apart from the
        // round's bulbs (`lives`).
        misses: 0,
        // A screw puzzle's word (BACKLOG B-248, screw.js boardWord; absent
        // on classic's) is marked screw: true (its bolts are on the round's
        // board, round.board; a letter bolt's id is its block's tile id, and
        // its tray holds only the blocks in slots, all locked) and also has:
        // trays (the letters sent to the board's tray while it is the word
        // on the TV), its misses those that count against it (all but a
        // first-time demo's first, newgame.js freeMiss; a word with none is
        // clean) and stuck (the bolt whose letter found the tray full,
        // status 'stuck', else null).
        // A runner word (BACKLOG B-238, B-239, runner.js runnerWord; absent
        // on the others) also has: lane (his lane on the track, 0 the top,
        // carried from word to word), row (the row of gates on the track:
        // its words, the right lane, its number, its clock), hint (the
        // right sign glows, from its second miss), steered (a tap on the
        // track since the row appeared), tileIds (its letters' blocks' ids
        // when its slots fill), lastPass (the last row that passed him, {
        // seq, lane, kind: 'right' | 'wrong' | 'idle' }, for runnerview.js's
        // signs; main.js runPass) and seed (main.js runnerPlayWord). Its
        // slots stay empty until it is answered.
        // A letters word (the runner's letters mode, BACKLOG B-260, B-261,
        // letterrun.js lettersWord; absent on the others) is marked
        // letters: true and has a runner word's lane, row (its gates' letters,
        // one per lane, its own trip `ms` and the slot it asks for, `slot`),
        // hint (the right letter's block glows, from its second miss, until
        // it is caught), steered, tileIds, lastPass (main.js letterPass: a
        // catch is 'right') and seed (main.js lettersPlayWord). Its slots
        // show from the start; each caught letter is a locked block in its
        // slot (on stage 1 its first letter is given), and its tray holds
        // only the blocks in slots.
        // A sorting word (BACKLOG B-256, B-257, sort.js sortWord; absent on
        // the others) is marked sort: true and also has: theme (its bin),
        // bins (the round's), bin (null while its card is on the rail, the
        // bin it is in once answered), held (the TV holds its picture back
        // until it is answered: card.js turns the TV off, tv.js tunes in
        // when it turns false), hint (the right bin's label glows, from its
        // second miss), tried (the bins it went into wrong) and card (its
        // card's id). Its slots never fill.
        // A merge turn (BACKLOG B-264, B-265, merge.js mergeWord; absent on
        // the others) is the word on the TV in a merge round, one per join's
        // answer: marked merge: true, with theme (its card's), held (false;
        // true on the waiting turn before the first answer, merge.js
        // mergeWait, which has no word: the TV off), pair (the other word a
        // two-card join answered, said after it, or null) and turn (its id).
        // Its slots never fill; the board is round.board.
    },
    // The round's bulbs still lit (BACKLOG B-231, bulbs.js): set to
    // round.bulbs when a round starts (3 and the player's spare bulbs), one
    // off per wrong check on any word (none on the tutorial word, nor on a
    // new game's demo word's first wrong tap, pass, drop or join, BACKLOG B-237, B-241, B-259, B-263, B-267), never
    // refilled on a new word; the round ends after the word its last went
    // off on (revealed). The TV's bulbs are a render of it (card.js). In
    // the screw puzzle (BACKLOG B-248) the bulbs are the board's tray: its
    // free slots (screw.js trayLeft), one off for each letter in it and on
    // again when it snaps out; its round ends when a letter finds no slot.
    lives: 3,
    // Console control held down (DESIGN "Controls and states"): 'dome' for
    // 120ms after a press on the check dome, 'lever' for 250ms after a pull
    // on the reset lever; null otherwise.
    pressed: null,
    speaking: false,            // the word's audio is playing (speaker-on)
    // Times the robot shakes his head (his `speakerLocked` moment in
    // character.js, with his `no-gears` line, BACKLOG B-224, and the dud
    // latch's click in audio.js, B-246): each one more plays it
    // once, so only the change matters; counted over the session. Since
    // BACKLOG B-215 the speaker always plays the word; main.js adds one
    // when the kid picks a boost he can't afford (BACKLOG B-219), and the
    // console's gear counter flickers with it (feedback.js).
    lockedTaps: 0,
    // The boost tray (BACKLOG B-219, boosttray.js): null when closed;
    // 'tray' while it is open over the bench (a tap on the boost button,
    // main.js onBoost); 'pick' after "Remember this one" was picked there,
    // while the slots that aren't locked glow for the kid to tap one. Any
    // other tap closes it (null); so do a boost, a new word and leaving
    // the round. Shown only while the boost button is on (boost.js
    // boostOn).
    boostMenu: null,
    // Sound off (the header's mute toggle, B-108): no sound plays at all.
    // Remembered in localStorage `flip.muted` (audio.js loadMuted /
    // saveMuted); main.js sets it from there at start-up.
    muted: false,
    // The music on (the header's music toggle, BACKLOG B-245; audio.js
    // plays the lab radio while it is on and the mute is off). On by
    // default; remembered in localStorage `flip.music` (audio.js loadMusic
    // / saveMusic); main.js sets it from there at start-up.
    music: true,
    // The robot (character.js, CHARACTER.md "Moment map"):
    roundsStarted: 0,           // rounds started this session (he points at the dome in the first two)
    // performance.now() of the kid's last input on the current word, or of
    // its start; monotonic, so a wall-clock change cannot fire or delay
    // the idle beat.
    lastInput: 0,
    // The kid-idle beat of the current word, once per word: null until
    // IDLE_MS pass without input, 'sunk' from then (he has sunk) until the
    // kid's next input, 'over' after it (he popped back up).
    idleBeat: null,
    // Times the robot has nudged toward the dome on the current word
    // (BACKLOG B-212): once the word is answered (correct or revealed, the
    // dome means "next") and the dome is not pressed, main.js's nudge
    // timer adds one after character.js NUDGE_MS.first and then every
    // NUDGE_MS.every; each one more is his domeNudge moment (only the
    // first may say his press line, BACKLOG B-226). 0 on a new word.
    nudges: 0,
    // His press nudge has come on the current word (BACKLOG B-226): every
    // slot filled on a word he points at the dome on (character.js
    // filledEarly) and the kid has neither pressed the dome nor moved a
    // block for a random 4-7s (character.js pressWait, pressDue); main.js's
    // press timer sets it, and the change is his filledNudge moment (a rare
    // press line). At most once per word: false on a new word.
    filledNudged: false,
    // The TV has tuned in to the current word's picture (BACKLOG B-214):
    // false on a new word, while tv.js's tune-in runs; true once its
    // picture has locked (main.js onTuned, told by tv.js). The robot's
    // "Picture shown" moment plays on the change (character.js).
    tuned: false,
    // The boss at the end of a stage (BACKLOG B-232, PROGRESSION.md
    // "Bosses"; boss.js the rules, main.js the beats, bossview.js and
    // bossfx.js the screen): null with no boss in play, else
    //   run: this boss's number (bossRuns), theme, stage, rules (boss.js
    //     rulesOf: pairs, fakes, secs to the vent, read 'flip' or 'match',
    //     slower after losses);
    //   cards: the table in its order (boss.js dealDeck: { id, kind 'pic',
    //     'word' or 'fake', word, text, image, audio, brk }; his swap
    //     changes the order), pairs: how many pairs;
    //   phase: 'entrance' (lights, alarm, he drops in, the deal), 'play',
    //     'ending' (the last pair found: the fakes shown and fixed),
    //     'burst' (the final zap), 'won' (the part in the console's
    //     window), 'escape' (he reached the vent), 'lost';
    //   busy: a beat plays, taps do nothing; up: the cards face up (two at
    //     most); upAt: when the last card up was flipped (performance.now()
    //     ms; null before any), so a second tap on the first card up that
    //     comes within boss.js RETAP_MS of its flip is ignored (BACKLOG
    //     B-234, boss.js canDecline); gone: the pairs off the table, and
    //     the fakes called out by a second tap; found, row (pairs in a
    //     row), misses (the misses so far: he swaps two cards on every
    //     second one, boss.js swapsOn, BACKLOG B-247), gears (earned this
    //     boss, added to state.gears as earned);
    //   holds: what stops him ('pair', 'swap', 'away', 'end', 'catch' (a
    //     fake called out, BACKLOG B-234); boss.js hold,
    //     release) and clock: his walk (boss.js startClock: { start, secs,
    //     events }; his place is boss.js thiefAt of it and the time, never
    //     a per-frame setState); null until the cards are dealt;
    //   caught: the fake caught now with its own picture (its red letters,
    //     the bubble), shown: the fakes whose wrong letters show red (turned
    //     up at the end, or one called out by a second tap, BACKLOG B-234),
    //     fixed: the ones fixed so far (at the end, or called out);
    //   beat: the last beat ({ kind, seq, ... }: 'entrance', 'start',
    //     'flip', 'pair', 'miss', 'swap', 'fake', 'catch' and 'catchFix' (a
    //     fake called out by a second tap: its red letters, then its fix,
    //     BACKLOG B-234), 'show', 'fix', 'burst', 'won', 'escape', 'lost';
    //     `say`: the word the robot reads, audio.js);
    //     bossfx.js, audio.js and character.js play each one once;
    //   stars (a win's, boss.js bossStars), card: the end card shows;
    //   fitting: on a win's end card, the stage's part going into the
    //     theme's machine plays now (BACKLOG B-249: machinefx.js; main.js
    //     bossCard sets it with the card and clears it machine.js momentMs
    //     later, or at once on a tap, onBossSkip).
    boss: null,
    // Bosses started this session; a new boss's `run` is one more.
    bossRuns: 0,
    // The player's new-game moments and first-time demos had (BACKLOG
    // B-237): newgame.js load(), { moments: [id], demos: [id] }, set at
    // start-up, when a player starts and after each mark.
    newgame: { moments: [], demos: [] },
    // A new game's moment playing now (crate.js; main.js startCrate):
    // { game, run }, or null. Cleared when it ends or a tap skips it.
    crate: null,
    // Crates started this session; a new crate's `run` is one more.
    crateRuns: 0,
};

const subscribers = [];

export function subscribe(fn) {
    subscribers.push(fn);
}

export function setState(patch) {
    Object.assign(state, patch);
    subscribers.forEach((fn) => fn(state));
}
