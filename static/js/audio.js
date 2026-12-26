// audio.js — the only place sounds play (CLAUDE.md, DESIGN "Sound",
// BACKLOG B-108, B-114). Its sounds:
//   - the target word: the per-word `audio` file from the content JSON,
//     played when the kid taps the speaker on the console (speakWord);
//   - the robot's voice (BACKLOG M4b): the clips tools/voices.py makes
//     into static/voice/ (read-only content, never written here), listed
//     in static/voice/manifest.json, downloaded a few at a time once the
//     page is idle (see "Fetching" below), decoded into Web Audio buffers
//     on the first gesture and played by renderSound, a state subscriber,
//     for the moments character.js's table gives a state change. There is
//     no second trigger list here. On each moment he says a line of the
//     pool the table names (MOMENTS[moment].lines, B-224; the picture's:
//     the word's Hebrew guess, else his look's pool), else nothing of his
//     voice (BACKLOG B-246: the prototype character's clips under
//     static/sounds/correct/, error/ and swipe/ stay on disk, unused, as
//     celebration/tada.mp3 since B-230); after his letter lands, its name
//     (`letters/`). On a correct check (the moments with
//     MOMENTS[moment].word, B-223) he says the word himself first, from
//     the word's `audio` decoded when the word started (sayPlan, speak),
//     once the TV's win has played (B-227: character.js waitFor); the
//     word's gag only after it (B-225: with the word not ready, a shared
//     line plays alone).
//     His idle peeks whisper too (peekLine, told by character.js).
//     How often (BACKLOG B-226): per moment character.js saysLine, from
//     its CHATTER table: always, or sometimes / rare at a chance and never
//     within its TALK_GAP after his voice went quiet (`hushedAt`); a line
//     dropped drops only his voice, the effects play;
//   - the lab's own sounds (BACKLOG B-246): effects made in code
//     (LAB_SFX), through one gain of LAB_GAIN, quieter than his voice: the
//     clack of a block into a slot (the moments' MOMENTS[moment].sound,
//     its pitch a little different each time), the dud latch of a boost
//     the kid can't afford (the same), the fizzle of a bulb going off
//     (bulbOut, in time with feedback.js's flicker) and the clink of each
//     cog landing in the gear counter (celebrate.js calls cogSound); and
//     the lab screen's shop (BACKLOG B-253, labview.js calls shopSound):
//     a cash register's bell on a buy, the clack as a decoration lands in
//     its spot, a soft whoosh as one comes down, the dud latch when the
//     kid can't afford one (stopShopSound when the lab is left);
//   - the TV's tune-in hiss and channel click (BACKLOG B-214): made in
//     code, no sound file (hiss), played when tv.js starts a tune-in;
//   - the win's chime (BACKLOG B-227): two bright notes made in code, no
//     sound file (chime), played with the TV's win on a correct check;
//   - the round end's fanfare (BACKLOG B-230): three bright notes made in
//     code, no sound file (fanfare), played as the round-end screen shows;
//     his end line (his `stage` line on a round that cleared its stage,
//     B-244), and the key line after it, start when it ends
//     (fanfareWait), so only one voice is heard there. The tada
//     (static/sounds/celebration/tada.mp3, a clip of the prototype
//     character's voice that played under his end line, B-224) is no
//     longer played;
//   - each word's own win's sounds (BACKLOG B-228): its `sfx` (the theme's
//     wins file, wins.js), effects made in code as the reference
//     design/reference/word-wins.html makes them (SFX), each at its time,
//     and the chime at the win's `peak`. picture.js tells winSound which
//     win it starts (main.js hands it over), the shared one (null: the
//     chime at once) or the word's own;
//   - the boss's sounds (BACKLOG B-232, the thief bot): effects made in
//     code as the mock design/reference/boss-thief.html makes them
//     (BOSS_SFX: flip, unflip, alarm, drumroll, whoosh, clank, cackle,
//     tick, zap, hit, buzz, swap slide, gear, boom, swell, fanfare,
//     escape; and the fuse's louder tick, fuseTick, BACKLOG B-247), each
//     beat's at its times (bossSounds, boss.js's numbers;
//     also a fake called out by a second tap, BACKLOG B-234),
//     his ticking as bossview.js calls bossTick (in the fuse bar's last
//     seconds the fuse's tick, BACKLOG B-247); and the robot's voice in
//     a boss is only the words he reads (a beat's `say`: the word's own
//     clip as his voice, fetched as the boss starts, bossFetches; no
//     lines);
//   - the screw puzzle's sounds (BACKLOG B-236, B-248): effects made in
//     code (SCREW_SFX: the ratchet while a bolt turns, the clink as it
//     lands in its slot or the cup, the clang as a plate falls, the clink
//     into the tray as its bulb goes off, the bright click as a tray letter
//     snaps out and its bulb comes back on, the soft thunk of a letter
//     that finds the tray full), through one gain of SCREW_GAIN, quieter
//     than his voice; screwfx.js plays each transition's at the times its
//     motion has (screwSound, its schedule: fxPlan's `sounds`); its bulbs
//     are its tray, so they never fizzle (bulbOut);
//   - a new game's crate (BACKLOG B-237): effects made in code (CRATE_SFX:
//     the thud as it lands, the creak of its lid, the burst as it opens),
//     through one gain of CRATE_GAIN; crate.js plays them as its moment
//     starts (crateSound, its schedule: crateSounds) and stops them when a
//     tap skips it (stopCrateSound);
//   - the runner's sounds (BACKLOG B-240): effects made in code
//     (RUNNER_SFX: a short whoosh on a lane change, a bright click as a
//     right sign flips up, a hollow clang on a wrong bump (its bulb's
//     fizzle is the lab's, B-246), a dull thud on a bump nobody steered, a
//     rising whirr as the reveal steers him; in the letters mode, B-262,
//     the click a major-scale step higher for each letter caught on the
//     word, up to an octave, catchSteps, and the lab's clack as each
//     caught letter lands in its slot), through one gain of RUNNER_GAIN,
//     quieter than his voice; runnerfx.js plays each
//     transition's at the times its motion has (runnerSound, its schedule:
//     fxPlan's `sounds`). The win's chime still comes with the TV's win
//     (winSound);
//   - the sorting bins' sounds (BACKLOG B-258): effects made in code
//     (SORT_SFX: a soft paper slide as a card comes onto the rail, a
//     hollow wooden thunk as it drops into a bin with the lamp's tick, a
//     spring's boing as it springs out of a wrong bin (the bulb it costs
//     fizzles, LAB_SFX), the runner's whirr as the reveal flies it),
//     through one gain of SORT_GAIN, quieter than his voice; sortfx.js
//     plays each transition's at the times its motion has (sortSound, its
//     schedule: fxPlan's `sounds`) and stops them when the word or the
//     round is left (stopSortSound). The win's chime still comes with the
//     TV's win (winSound). Merge sorting's (BACKLOG B-266) are the same
//     ones, from mergefx.js's plan (a paper slide per card dealt; the
//     thunk and the tick as a join lands; a wrong join's softer thunk,
//     tick and boing; the whirr as the reveal flies the card), with one
//     of its own, SORT_SFX.fill, a bright ding as a bin fills; mergefx.js
//     stops them on a new round or when the round is left;
//   - a stage cleared (BACKLOG B-244): effects made in code (STAGE_SFX: a
//     rising power-up, a triangle sweeping up an octave over 0.3 s into a
//     bright ding, as the cleared stage's bulb flares on the round end, and
//     the boss's cackle as the thief pops up behind the score panel),
//     through one gain of SFX_GAIN; celebrate.js plays them as the round
//     end shows (stageSound, its schedule: stageSounds) and stops them when
//     the kid leaves the round end before they played (stopStageSound).
//     His `stage` line, in place of his end line, is his voice as ever
//     (the stageCleared moment's lines, after the fanfare);
//   - the part going into its machine (BACKLOG B-249): effects made in
//     code (MACHINE_SFX: a clunk as the part clicks into its socket, with
//     a puff; and, as a whole machine powers on, its motor humming up, a
//     tick per lamp and a parade organ's chord), through one gain of
//     MACHINE_GAIN; machinefx.js plays them as the boss's win card shows
//     (machineSound, its schedule: machine.js machineSounds) and stops
//     them when a tap skips the moment or the boss is left
//     (stopMachineSound). A machine with an empty socket makes no sound;
//   - the music (BACKLOG B-245): "the lab radio", a lounge loop made in
//     code (MUSIC_SCORE: 8 bars at 92 bpm in F major, vibraphone chords,
//     a walking plucked bass, brushes, a theremin's tune on bars 5-8),
//     queued a little ahead on the context's clock (musicEvents, the
//     scheduler) so it never drifts or gaps, every source through its one
//     gain. Its level by screen (MUSIC, musicLevel: the menu screens' and
//     the lab screen's (B-253), a third of it under play, off on the boss
//     screen), fading between
//     them; it ducks under his voice and the word (duckLevel); it starts
//     with the first gesture, fading in, and holds while the page is
//     hidden. Its own toggle is state.music (localStorage `flip.music`,
//     read and written only here: loadMusic / saveMusic); the mute stays
//     the master. Nothing is fetched for it.
// On iPhone the silent switch would mute all of the Web Audio sound: at
// the first gesture the page asks to play like a media app
// (navigator.audioSession, where there is one) and a silent clip made in
// code loops in an <audio> element (keepAlive), so the page counts as
// playing media (B-227).
// `state.muted` (localStorage `flip.muted`, read and written only here
// through loadMuted / saveMuted) means no sound plays at all (the silent
// loop pauses too).
// Fetching (BACKLOG B-229: the game opens and plays without waiting for
// its sounds): nothing of his voice is fetched before the page has loaded
// and gone idle (afterIdle); the game's own sounds are all made in code
// (B-246: no prototype clip is fetched). Then the manifest, and one clip
// of each pool his moments use (firstFetches); a pool gets one more clip,
// not fetched yet, each time
// one of its clips plays (newClip), so variety builds up while the kid
// plays. A word's own clips (its clip, Hebrew guess, gags, letters'
// names; wordFetches) are fetched as the word starts, before any pool
// clip. Clips download two at a time, in that order (nextDownload), and
// no pool clip starts while a round is starting or a new word's picture
// is still tuning in (holdsPools; a word's own one at a time; the pools'
// clips on their way stop as a round starts, toStop), so the round's
// data, the word's picture, its layers, its win drawings and the next
// word's (fetched as its picture locks, tv.js and picture.js) come first.
// A clip not decoded yet is skipped when its moment comes, never waited
// for.
//
// Everything above "Playback" is pure (no DOM, no Audio) and a Django
// test runs it through node; the AudioContext is only created on the
// first gesture and Audio elements only inside speakWord().

import { state } from './state.js';
import { snapshot, momentsFor, NONE, MOMENTS, PEEK, linesOf, letterGiven, picksFor, waitFor, startsOf, chatterOf, saysLine } from './character.js';
import { BEAT, ENTRANCE, zapMs, fakeMs } from './boss.js';
import { MOTION } from './motion.js';

export const MUTED_KEY = 'flip.muted';
// His new voice (BACKLOG B-223): the folder tools/voices.py writes and the
// manifest listing every clip in it, { voice_id, model_id, output_format,
// clips: { "<file relative to static/voice/>": { id, text, made } } }.
export const VOICE_BASE = '/static/voice/';
export const MANIFEST_URL = `${VOICE_BASE}manifest.json`;

// The robot's voice (on a correct check, B-223, the word he says, `word`;
// and his new voice's lines, `line`, B-223, B-224: his shared lines, the
// gags, the Hebrew guess, the letter names): one clip at a time, a new one
// cuts the one playing (but a moment that comes on its own never cuts it,
// MOMENTS[moment].ifQuiet, and since B-226 a sometimes or rare line is
// dropped while he talks and for the quiet gap after, so only an always
// moment cuts him), and none starts over the target word, the speaker's or
// the one he says (DESIGN "Sound", CHARACTER "Rules"). Every other sound
// is an effect, made in code, and may overlap anything: the TV's hiss
// (B-214), the win's chime (B-227), a word's own win's sounds (B-228,
// `sfx`), the round end's fanfare (B-230; before his end line, not under
// it), the boss's (B-232), the screw puzzle's (B-236), a new game's crate
// (B-237), the runner's (B-240), the sorting bins' (B-258), a stage
// cleared's power-up and the thief's cackle (B-244), and the lab's (B-246,
// `lab`: the clack of a block into a slot, the dud latch, a bulb's fizzle;
// `cogs`: the clinks of the cogs landing in the gear counter; `shop`: the
// lab screen's bell, clack, whoosh and latch, B-253), and the day's box's
// (B-254, `day`: its knocks, its lamps' pings, its lid's burst, its gift's
// clinks, power-up or sparkle). `clack`, `latch` and `fanfare` are also
// the moments' sounds (MOMENTS[moment].sound), all of them
// effects since B-246 (the prototype clips are gone). The music (B-245;
// made in code) is no voice either: it plays under everything, ducking
// under his voice and the word.
export const CHANNEL = { hiss: 'fx', chime: 'fx', sfx: 'fx', fanfare: 'fx', boss: 'fx', screw: 'fx', crate: 'fx', runner: 'fx', sort: 'fx', stage: 'fx', music: 'fx', lab: 'fx', cogs: 'fx', shop: 'fx', day: 'fx', clack: 'fx', latch: 'fx', word: 'voice', line: 'voice' };

// The TV's tune-in hiss (BACKLOG B-214, design/reference/tv-motion.html
// hiss()): white noise `tail` s longer than the hiss, its first samples
// the channel-change `click`, through a `highpass` and a `lowpass` filter
// (Hz); its gain rises from `floor` to `gain` in `attack` s, holds to
// `hold` of the hiss and falls back to `floor` at its end; the source
// stops `stop` s after that.
export const HISS = { gain: 0.09, floor: 0.0001, attack: 0.02, hold: 0.45, highpass: 1400, lowpass: 7000, tail: 0.1, stop: 0.05, click: [1, -1, 0.8] };

// The hiss's gain over a hiss `ms` long: [how, value, at s from its
// start], how 'set' (setValueAtTime) or 'ramp' (exponentialRampToValueAtTime).
export function hissEnvelope(ms) {
    const end = ms / 1000;
    return [
        ['set', HISS.floor, 0],
        ['ramp', HISS.gain, HISS.attack],
        ['set', HISS.gain, end * HISS.hold],
        ['ramp', HISS.floor, end],
    ];
}

// The win's chime (BACKLOG B-227, design/reference/word-wins.html
// SFX.chime): two bright `type` notes, about C6 then G6 (`f`, Hz), the
// second `at` 0.09 s after the first. Each one's gain rises from `floor`
// to its `peak` in `attack` s and falls back to `floor` by its `dur`; its
// oscillator stops `stop` s after that. The peaks are the reference's
// (0.28, 0.26) through its master gain (0.55), straight out.
export const CHIME = {
    type: 'triangle',
    floor: 0.0001,
    attack: 0.008,
    stop: 0.05,
    notes: [
        { f: 1046, at: 0, dur: 0.35, peak: 0.154 },
        { f: 1568, at: 0.09, dur: 0.5, peak: 0.143 },
    ],
};

// A chime note's gain: [how, value, at s from the chime's start], how
// 'set' (setValueAtTime) or 'ramp' (exponentialRampToValueAtTime).
export function chimeEnvelope(note) {
    return [
        ['set', CHIME.floor, note.at],
        ['ramp', note.peak, note.at + CHIME.attack],
        ['ramp', CHIME.floor, note.at + note.dur],
    ];
}

// The round end's fanfare (BACKLOG B-230): three bright `type` notes
// rising, about C5, E5 and G5 (`f`, Hz), each `at` 0.12 s after the one
// before, the last one held. Each one's gain rises from `floor` to its
// `peak` in `attack` s, stays there until `hold` and falls back to `floor`
// by its `dur` (both from its `at`); its oscillator stops `stop` s after
// that. Straight out, at about the chime's level (CHIME).
export const FANFARE = {
    type: 'triangle',
    floor: 0.0001,
    attack: 0.01,
    stop: 0.05,
    notes: [
        { f: 523, at: 0, hold: 0.06, dur: 0.16, peak: 0.15 },
        { f: 659, at: 0.12, hold: 0.06, dur: 0.16, peak: 0.15 },
        { f: 784, at: 0.24, hold: 0.3, dur: 0.4, peak: 0.15 },
    ],
};

// A fanfare note's gain: [how, value, at s from the fanfare's start], how
// 'set' (setValueAtTime) or 'ramp' (exponentialRampToValueAtTime).
export function fanfareEnvelope(note) {
    return [
        ['set', FANFARE.floor, note.at],
        ['ramp', note.peak, note.at + FANFARE.attack],
        ['set', note.peak, note.at + note.hold],
        ['ramp', FANFARE.floor, note.at + note.dur],
    ];
}

// Seconds from the fanfare's start until its last note has faded out.
export function fanfareLength(fanfare = FANFARE) {
    return Math.round(Math.max(...fanfare.notes.map((n) => n.at + n.dur)) * 1000) / 1000;
}

// Seconds his voice waits on a state change for the fanfare (BACKLOG
// B-230): when one of `moments` has it for its sound (MOMENTS[m].sound:
// the round end's, also a stage cleared's, B-244), his line and the key
// line after it start when it has ended (fanfareLength), never under it;
// 0 for any other moments.
export function fanfareWait(moments) {
    return moments.some((m) => !!MOMENTS[m] && MOMENTS[m].sound === 'fanfare') ? fanfareLength() : 0;
}

// --- Each word's own win's sounds (BACKLOG B-228) ---

// They go out through one gain of SFX_GAIN (the reference's master gain,
// 0.55), and start SFX_LEAD s after the check (the reference's t0), each at
// its time in the word's `sfx`, the chime at its `peak`.
export const SFX_GAIN = 0.55;
export const SFX_LEAD = 0.03;

const hasOwn = (o, k) => !!o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

// A gain's envelope, the reference's env(): from silence up to `peak` in
// `a` s, back down to silence by `dur`.
function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

// What SFX's recipes make their sounds with, on AudioContext `c`: `ctx`;
// `out`, where every recipe's sound goes; `keep(...sources)`, told every
// source a recipe starts (audio.js keeps them in `live`, so the mute stops
// them); and the reference's two building blocks: `tone`, an oscillator
// through an envelope (a pitch glide from f0 to f1), and `noise`, white
// noise (one second, made once for the kit, as the reference's noiseBuf)
// through a filter (its frequency gliding from f to f1) and an envelope.
export function sfxKit(c, out, keep = () => {}) {
    let buf = null;
    const noiseBuf = () => {
        if (buf) return buf;
        const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return (buf = b);
    };
    return {
        ctx: c,
        out,
        keep,
        tone(t, { type = 'sine', f0, f1 = f0, dur, peak = 0.5, a = 0.008 }) {
            const o = c.createOscillator(), g = c.createGain();
            o.type = type; o.frequency.setValueAtTime(f0, t);
            if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
            env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
            keep(o);
        },
        noise(t, { dur, peak = 0.4, type = 'bandpass', f = 1200, q = 1, f1 = f }) {
            const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
            s.buffer = noiseBuf(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
            if (f1 !== f) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
            env(g, t, 0.005, peak, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
            keep(s);
        },
    };
}

// Every sound a word's win can call, made in code: name -> (kit, t, ...the
// data's args), started at context time `t`. The reference's SFX, its
// recipes and numbers as they are (its chime is B-227's, chime() below).
export const SFX = {
    motor(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(120, t + dur);
        lfo.frequency.setValueAtTime(18, t); lfo.frequency.linearRampToValueAtTime(34, t + dur); lg.gain.value = 0.5; am.gain.value = 0.5;
        fl.type = 'lowpass'; fl.frequency.value = 700;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.04); g.gain.setValueAtTime(0.35, t + dur - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        lfo.connect(lg); lg.connect(am.gain); o.connect(fl); fl.connect(am); am.connect(g); g.connect(k.out);
        o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    sputter(k, t, n = 2, gap = 0.08) { for (let i = 0; i < n; i++) { k.noise(t + i * gap, { dur: 0.07, peak: 0.5, type: 'lowpass', f: 900 }); k.tone(t + i * gap, { type: 'square', f0: 90, f1: 60, dur: 0.06, peak: 0.12 }); } },
    puff(k, t) { k.noise(t, { dur: 0.25, peak: 0.25, type: 'bandpass', f: 500, f1: 1800, q: 0.7 }); },
    boing(k, t, dur = 0.25) { k.tone(t, { type: 'sine', f0: 180, f1: 720, dur, peak: 0.4 }); },
    bawk(k, t) { k.tone(t, { type: 'square', f0: 520, f1: 760, dur: 0.06, peak: 0.16 }); k.tone(t + 0.07, { type: 'sawtooth', f0: 980, f1: 560, dur: 0.17, peak: 0.18 }); },
    flutter(k, t, dur) { for (let i = 0; i < Math.round(dur / 0.05); i++) k.noise(t + i * 0.05, { dur: 0.04, peak: 0.12, type: 'highpass', f: 2500 }); },
    thump(k, t) { k.tone(t, { type: 'sine', f0: 140, f1: 50, dur: 0.16, peak: 0.6 }); k.noise(t, { dur: 0.06, peak: 0.2, type: 'lowpass', f: 400 }); },
    softthud(k, t) { k.tone(t, { type: 'sine', f0: 110, f1: 55, dur: 0.14, peak: 0.45 }); },
    whirr(k, t, dur) { k.tone(t, { type: 'sawtooth', f0: 120, f1: 520, dur, peak: 0.12 }); k.tone(t, { type: 'sine', f0: 240, f1: 1040, dur, peak: 0.1 }); },
    twinkle(k, t, dur) { const n = [1568, 1760, 2093, 2349, 2637, 3136]; for (let i = 0; i < 6; i++) k.tone(t + i * dur / 6, { type: 'triangle', f0: n[i], dur: 0.18, peak: 0.13 }); },
    plink(k, t, f = 1300) { k.tone(t, { type: 'sine', f0: f, dur: 0.09, peak: 0.22 }); },
    clang(k, t) { for (const [f, p] of [[523, 0.3], [1187, 0.2], [1820, 0.14], [2640, 0.1]]) k.tone(t, { type: 'sine', f0: f, f1: f * 0.98, dur: 0.6, peak: p, a: 0.002 }); k.noise(t, { dur: 0.05, peak: 0.3, type: 'highpass', f: 3000 }); },
    taps(k, t, dur, gap = 0.045) { for (let i = 0; i * gap < dur; i++) k.noise(t + i * gap, { dur: 0.02, peak: 0.18, type: 'bandpass', f: 3500, q: 4 }); },
    skid(k, t) { k.tone(t, { type: 'sawtooth', f0: 1800, f1: 700, dur: 0.16, peak: 0.08 }); k.noise(t, { dur: 0.16, peak: 0.12, type: 'bandpass', f: 2500, f1: 900, q: 2 }); },
    buzz(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t);
        for (let i = 1; i <= 6; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 260 : 170, t + dur * i / 6);
        fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 0.8;
        env(g, t, 0.03, 0.22, dur); o.connect(fl); fl.connect(g); g.connect(k.out); o.start(t); o.stop(t + dur + 0.05);
        k.keep(o);
    },
    bonk(k, t) { k.tone(t, { type: 'sine', f0: 420, f1: 300, dur: 0.12, peak: 0.5, a: 0.002 }); k.noise(t, { dur: 0.03, peak: 0.25, type: 'lowpass', f: 1500 }); },
    inflate(k, t, dur) { k.tone(t, { type: 'square', f0: 260, f1: 900, dur, peak: 0.07 }); },
    ribbit(k, t) { for (const d of [0, 0.11]) { k.tone(t + d, { type: 'square', f0: 170, f1: 140, dur: 0.08, peak: 0.16 }); k.noise(t + d, { dur: 0.08, peak: 0.12, type: 'bandpass', f: 600, q: 3 }); } },
    splat(k, t) { k.noise(t, { dur: 0.14, peak: 0.45, type: 'lowpass', f: 1200, f1: 300 }); k.tone(t, { type: 'sine', f0: 160, f1: 60, dur: 0.12, peak: 0.4 }); },
    clicks(k, t, dur, gap = 0.05) { for (let i = 0; i * gap < dur; i++) k.noise(t + i * gap, { dur: 0.015, peak: 0.22, type: 'highpass', f: 4000 }); },
    snap(k, t) { k.noise(t, { dur: 0.03, peak: 0.45, type: 'highpass', f: 2500 }); k.tone(t, { type: 'square', f0: 900, f1: 500, dur: 0.03, peak: 0.08 }); },
    pop(k, t) { k.tone(t, { type: 'sine', f0: 900, f1: 1600, dur: 0.05, peak: 0.3, a: 0.002 }); k.noise(t, { dur: 0.03, peak: 0.15, type: 'highpass', f: 3000 }); },
    pfff(k, t, dur) { k.noise(t, { dur, peak: 0.3, type: 'bandpass', f: 2500, f1: 700, q: 1.5 }); k.tone(t, { type: 'sawtooth', f0: 600, f1: 180, dur, peak: 0.06 }); },
    tweet(k, t) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(2200, t); o.frequency.linearRampToValueAtTime(3200, t + 0.25);
        lfo.frequency.value = 28; lg.gain.value = 220; lfo.connect(lg); lg.connect(o.frequency);
        env(g, t, 0.01, 0.45, 0.3); o.connect(g); g.connect(k.out); o.start(t); lfo.start(t); o.stop(t + 0.35); lfo.stop(t + 0.35);
        k.keep(o, lfo);
    },
    roar(k, t, dur) { k.noise(t, { dur, peak: 0.35, type: 'lowpass', f: 300, f1: 900 }); k.tone(t, { type: 'sawtooth', f0: 55, f1: 95, dur, peak: 0.16 }); },
    squeak(k, t) { k.tone(t, { type: 'sine', f0: 1500, f1: 2400, dur: 0.09, peak: 0.3 }); },
    hiss(k, t, dur) { k.noise(t, { dur, peak: 0.28, type: 'highpass', f: 4500 }); },
    clipclop(k, t, dur, gap = 0.1) { for (let i = 0; i * gap < dur; i++) k.tone(t + i * gap, { type: 'sine', f0: i % 2 ? 620 : 820, f1: i % 2 ? 500 : 650, dur: 0.05, peak: 0.3, a: 0.002 }); },
    ping(k, t) { k.tone(t, { type: 'sine', f0: 2637, dur: 0.3, peak: 0.25, a: 0.002 }); k.tone(t + 0.04, { type: 'sine', f0: 3520, dur: 0.25, peak: 0.15, a: 0.002 }); },
    splash(k, t) { k.noise(t, { dur: 0.3, peak: 0.35, type: 'bandpass', f: 1800, f1: 600, q: 0.8 }); },
    dizzy(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(400, t + dur);
        lfo.frequency.value = 9; lg.gain.value = 80; lfo.connect(lg); lg.connect(o.frequency);
        env(g, t, 0.02, 0.18, dur); o.connect(g); g.connect(k.out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    yawn(k, t, dur) { k.tone(t, { type: 'sawtooth', f0: 260, f1: 130, dur, peak: 0.1, a: 0.06 }); k.noise(t, { dur, peak: 0.12, type: 'lowpass', f: 700, f1: 300 }); },
    howl(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(760, t + dur * 0.4); o.frequency.linearRampToValueAtTime(560, t + dur);
        lfo.frequency.value = 6; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
        env(g, t, 0.08, 0.3, dur); o.connect(g); g.connect(k.out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    slide(k, t, dur, f0 = 400, f1 = 1400) { k.tone(t, { type: 'sine', f0, f1, dur, peak: 0.22, a: 0.02 }); },
    trumpet(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(520, t + 0.08); o.frequency.linearRampToValueAtTime(480, t + dur);
        lfo.frequency.value = 7; lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
        fl.type = 'bandpass'; fl.frequency.value = 1100; fl.Q.value = 1.2;
        env(g, t, 0.03, 0.4, dur); o.connect(fl); fl.connect(g); g.connect(k.out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    sprinkle(k, t, dur) { for (let i = 0; i * 0.035 < dur; i++) k.noise(t + i * 0.035 + Math.random() * 0.02, { dur: 0.03, peak: 0.12, type: 'highpass', f: 5000 }); },
    neigh(k, t, dur) {
        const ctx = k.ctx;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(1100, t + dur * 0.25); o.frequency.linearRampToValueAtTime(450, t + dur);
        lfo.frequency.value = 14; lg.gain.value = 90; lfo.connect(lg); lg.connect(o.frequency);
        fl.type = 'bandpass'; fl.frequency.value = 1400; fl.Q.value = 1.5;
        env(g, t, 0.02, 0.3, dur); o.connect(fl); fl.connect(g); g.connect(k.out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    chomp(k, t) { k.tone(t, { type: 'sine', f0: 220, f1: 90, dur: 0.1, peak: 0.6, a: 0.002 }); k.noise(t, { dur: 0.05, peak: 0.4, type: 'bandpass', f: 2200, q: 2 }); },
    zip(k, t) { k.noise(t, { dur: 0.14, peak: 0.3, type: 'bandpass', f: 1200, f1: 5000, q: 3 }); k.tone(t, { type: 'sine', f0: 700, f1: 2200, dur: 0.12, peak: 0.12 }); },
    whoosh(k, t, dur = 0.2) { k.noise(t, { dur, peak: 0.2, type: 'bandpass', f: 600, f1: 2400, q: 1.2 }); },
};

// A win's sound schedule: [[name, at (s from the win's start), ...args]]:
// a word's own win (wins.js wordWin) its `sfx` that SFX has, in its order,
// then the chime at its `peak`; the shared win (null) the chime at once
// (B-227).
export function winSounds(win) {
    if (!win) return [['chime', 0]];
    const sfx = (Array.isArray(win.sfx) ? win.sfx : [])
        .filter((s) => Array.isArray(s) && hasOwn(SFX, s[0]) && typeof s[1] === 'number');
    return [...sfx, ['chime', win.peak]];
}

// --- The boss's sounds (BACKLOG B-232) ---

// Every sound of the boss, made in code: name -> (kit, t, ...args), started
// at context time `t` with sfxKit's tone and noise (one gain of SFX_GAIN,
// the mock's master); the mock's recipes (design/reference/boss-thief.html
// SFX) and numbers as they are.
export const BOSS_SFX = {
    flip(k, t) { k.noise(t, { dur: 0.08, peak: 0.18, f: 2500, q: 0.8 }); k.tone(t, { type: 'triangle', f0: 600, f1: 900, dur: 0.06, peak: 0.06 }); },
    unflip(k, t) { k.noise(t, { dur: 0.07, peak: 0.12, f: 1500, q: 0.8 }); },
    alarm(k, t) {
        for (let i = 0; i < 4; i++) {
            k.tone(t + i * 0.5, { type: 'square', f0: 660, dur: 0.24, peak: 0.05 });
            k.tone(t + i * 0.5 + 0.25, { type: 'square', f0: 880, dur: 0.24, peak: 0.05 });
        }
    },
    drumroll(k, t) {
        for (let i = 0; i < 30; i++) k.noise(t + i * 0.045, { dur: 0.05, peak: 0.05 + i * 0.006, type: 'lowpass', f: 300 });
        k.tone(t + 1.4, { f0: 70, f1: 40, dur: 0.5, peak: 0.6 });
    },
    whoosh(k, t) { k.noise(t, { dur: 0.5, peak: 0.25, f: 400, f1: 3000, q: 2 }); },
    clank(k, t) { k.tone(t, { type: 'square', f0: 220, f1: 90, dur: 0.25, peak: 0.12 }); k.noise(t, { dur: 0.15, peak: 0.3, f: 2500, q: 3 }); },
    cackle(k, t) {
        [620, 700, 620, 700, 560].forEach((f, i) => k.tone(t + i * 0.09, { type: 'square', f0: f, f1: f * 0.7, dur: 0.07, peak: 0.06 }));
        k.noise(t, { dur: 0.4, peak: 0.05, f: 3000, q: 4 });
    },
    tick(k, t) { k.tone(t, { type: 'square', f0: 1800, dur: 0.02, peak: 0.025 }); },
    // the fuse bar's tick in its last seconds (BACKLOG B-247; not the
    // mock's, a starting value): a clock's tick, louder and lower than his
    // walking tick, a woody knock under a short bright click
    fuseTick(k, t) {
        k.noise(t, { dur: 0.03, peak: 0.16, f: 3200, q: 4 });
        k.tone(t, { type: 'triangle', f0: 1250, f1: 1000, dur: 0.05, peak: 0.1 });
    },
    zap(k, t, big = false) {
        k.tone(t, { type: 'sawtooth', f0: 2200, f1: 160, dur: big ? 0.6 : 0.35, peak: big ? 0.22 : 0.15 });
        k.noise(t, { dur: big ? 0.5 : 0.25, peak: 0.18, type: 'highpass', f: 4000 });
    },
    hit(k, t) {
        k.tone(t, { f0: 170, f1: 50, dur: 0.3, peak: 0.5 });
        k.noise(t, { dur: 0.2, peak: 0.3, type: 'lowpass', f: 900 });
        k.tone(t, { type: 'square', f0: 900, f1: 300, dur: 0.2, peak: 0.05 });
    },
    buzz(k, t) { k.tone(t, { type: 'sawtooth', f0: 140, dur: 0.35, peak: 0.12 }); k.tone(t, { type: 'sawtooth', f0: 147, dur: 0.35, peak: 0.1 }); },
    slide(k, t) { k.noise(t, { dur: 0.35, peak: 0.12, f: 900, f1: 400, q: 1.5 }); },
    gear(k, t) { k.tone(t, { type: 'triangle', f0: 1320, dur: 0.08, peak: 0.12 }); k.tone(t + 0.07, { type: 'triangle', f0: 1760, dur: 0.12, peak: 0.12 }); },
    boom(k, t) {
        k.noise(t, { dur: 0.5, peak: 0.6, type: 'lowpass', f: 800 });
        k.tone(t, { f0: 120, f1: 30, dur: 0.6, peak: 0.5 });
        [900, 1300, 700].forEach((f, i) => k.tone(t + 0.05 * i, { type: 'square', f0: f, f1: f / 3, dur: 0.3, peak: 0.05 }));
    },
    swell(k, t) { k.tone(t, { f0: 90, f1: 45, dur: 1.3, peak: 0.35, a: 0.4 }); k.noise(t, { dur: 1.3, peak: 0.12, f: 200, f1: 2500, q: 3 }); },
    fanfare(k, t) {
        [523, 659, 784].forEach((f, i) => k.tone(t + i * 0.12, { type: 'triangle', f0: f, dur: 0.2, peak: 0.2 }));
        k.tone(t + 0.36, { type: 'triangle', f0: 1047, dur: 0.6, peak: 0.22 });
    },
    escape(k, t) { k.tone(t, { type: 'square', f0: 600, f1: 1600, dur: 0.5, peak: 0.06 }); k.noise(t, { dur: 0.6, peak: 0.2, f: 500, f1: 4000, q: 2 }); },
};

// A boss beat's sounds (pure): [[name, at (s from the beat), ...args]],
// in time order, at the moments bossfx.js moves (boss.js BEAT, ENTRANCE):
// the entrance's alarm and drumroll, his drop and clank and cackle, a flip
// per card dealt (`cards`: how many); a card flipped; a pair's chime, zap,
// hit and gear; a miss's cackle and the cards turning back; his swap's
// whoosh, clank and slide; a fake's buzz, then the chime and his cackle,
// then the cards turning back; the ending's flip and each fix's zap and
// hit; a fake called out by a second tap (BACKLOG B-234): the chime as
// its letters turn red (as a pair's), then the fix's zap and hit, with
// the gear's ding as its gear comes (as a pair's); the burst's swell,
// zap, boom and the part's clank; the win's fanfare; his escape's cackle
// and dive. 'chime' is the win's (CHIME).
export function bossSounds(beat, cards = 0) {
    const sec = (ms) => Math.round(ms) / 1000;
    const kind = beat && beat.kind;
    const e = ENTRANCE;
    if (kind === 'entrance') {
        return [['alarm', e.alarm], ['drumroll', e.alarm], ['whoosh', e.drop], ['clank', e.land], ['cackle', e.point],
            ...Array.from({ length: Math.max(0, cards) }, (_, i) => ['flip', Math.round((e.deal + i * e.every) * 1000) / 1000])];
    }
    if (kind === 'flip' || kind === 'show') return [['flip', 0]];
    if (kind === 'pair') {
        const z = sec(zapMs(!!beat.big));
        return [['chime', 0], ['zap', 0, !!beat.big], ['hit', z], ['gear', z]];
    }
    if (kind === 'miss') return [['cackle', 0], ['unflip', sec(BEAT.miss.laugh)]];
    if (kind === 'swap') return [['whoosh', 0], ['clank', sec(BEAT.miss.hop)], ['slide', sec(BEAT.miss.hop + BEAT.miss.lift)]];
    if (kind === 'fake') return [['buzz', 0], ['chime', sec(BEAT.fake.shake)], ['cackle', sec(BEAT.fake.shake)], ['unflip', sec(fakeMs())]];
    if (kind === 'fix') return [['zap', sec(BEAT.ending.zap), false], ['hit', sec(BEAT.ending.zap + 260)]];
    if (kind === 'catch') return [['chime', 0]];
    if (kind === 'catchFix') {
        const hit = sec(BEAT.ending.zap + zapMs(false));
        return [['zap', sec(BEAT.ending.zap), false], ['hit', hit], ['gear', hit]];
    }
    if (kind === 'burst') {
        const x = BEAT.ending;
        return [['swell', 0], ['zap', 0, true], ['boom', sec(x.swell)], ['clank', sec(x.swell + x.drop)]];
    }
    if (kind === 'won') return [['fanfare', 0]];
    if (kind === 'escape') return [['cackle', 0], ['escape', sec(BEAT.escape.laugh)]];
    return [];
}

// --- The screw puzzle's sounds (BACKLOG B-236, B-248) ---

// Every sound of the screw puzzle, made in code: name -> (kit, t, ...args),
// started at context time `t` with sfxKit's tone and noise, through one
// gain of SCREW_GAIN (starting values, DECISIONS 2026-12-12, 2026-12-18):
//   ratchet  a bolt turning out: `dur` s of quick metal clicks, a little
//            faster at the end, over a faint low whirr
//   clink    a bolt landing (in its slot or the cup): two bright short
//            pings and a tick
//   clang    a plate falling off: a low metal ring and a knock
//   tray     a letter landing in the tray (BACKLOG B-248): the clink, a
//            little lower (it lands in a bulb's socket), and the bulb
//            going off, a short soft low click under it
//   snap     a tray letter snapping out to its slot (BACKLOG B-248): a
//            bright click (a high noise tick and a quick rising ping) as
//            its bulb comes back on
//   thunk    a letter that finds the tray full: a soft low knock, a bolt
//            that won't turn
// SCREW_GAIN is under SFX_GAIN (0.55), so the puzzle stays quiet next to
// his voice.
export const SCREW_GAIN = 0.35;
export const SCREW_SFX = {
    ratchet(k, t, dur = 0.35) {
        const n = Math.max(3, Math.round(dur / 0.04));
        for (let i = 0; i < n; i++) {
            const at = t + dur * (1 - (1 - i / n) ** 1.3);
            k.noise(at, { dur: 0.016, peak: 0.22, type: 'bandpass', f: i % 2 ? 3400 : 2700, q: 5 });
        }
        k.tone(t, { type: 'square', f0: 140, f1: 220, dur, peak: 0.025, a: 0.02 });
    },
    clink(k, t) {
        k.tone(t, { type: 'sine', f0: 2350, f1: 2300, dur: 0.12, peak: 0.16, a: 0.002 });
        k.tone(t + 0.012, { type: 'sine', f0: 3520, dur: 0.08, peak: 0.08, a: 0.002 });
        k.noise(t, { dur: 0.02, peak: 0.12, type: 'highpass', f: 5000 });
    },
    clang(k, t) {
        for (const [f, p] of [[294, 0.2], [698, 0.12], [1175, 0.08], [1760, 0.05]]) k.tone(t, { type: 'sine', f0: f, f1: f * 0.97, dur: 0.5, peak: p, a: 0.003 });
        k.noise(t, { dur: 0.06, peak: 0.25, type: 'lowpass', f: 900 });
    },
    tray(k, t) {
        k.tone(t, { type: 'sine', f0: 1880, f1: 1840, dur: 0.12, peak: 0.16, a: 0.002 });
        k.tone(t + 0.012, { type: 'sine', f0: 2820, dur: 0.08, peak: 0.07, a: 0.002 });
        k.noise(t, { dur: 0.02, peak: 0.1, type: 'highpass', f: 4200 });
        k.tone(t + 0.03, { type: 'sine', f0: 320, f1: 180, dur: 0.06, peak: 0.18, a: 0.003 });
    },
    snap(k, t) {
        k.noise(t, { dur: 0.012, peak: 0.22, type: 'highpass', f: 6000 });
        k.tone(t, { type: 'sine', f0: 2600, f1: 3400, dur: 0.07, peak: 0.14, a: 0.002 });
        k.tone(t + 0.02, { type: 'triangle', f0: 1320, dur: 0.09, peak: 0.08, a: 0.003 });
    },
    thunk(k, t) {
        k.tone(t, { type: 'sine', f0: 160, f1: 90, dur: 0.13, peak: 0.4, a: 0.004 });
        k.noise(t, { dur: 0.04, peak: 0.12, type: 'lowpass', f: 600 });
    },
};

// --- A new game's crate (BACKLOG B-237) ---

// The crate's sounds, made in code: name -> (kit, t), started at context
// time `t` with sfxKit's tone and noise, through one gain of CRATE_GAIN
// (starting values, DECISIONS 2026-12-13):
//   thud   the crate landing: a low wooden boom falling in pitch, a
//          muffled knock and a puff of low noise
//   creak  its lid straining: two short creaks of a nail giving, a narrow
//          band of noise sweeping up under them
//   burst  the lid popping open: a bright crack, a soft low boom and a
//          sparkle of three quick rising notes
// CRATE_GAIN is under SFX_GAIN (0.55) and over the screw puzzle's.
export const CRATE_GAIN = 0.45;
export const CRATE_SFX = {
    thud(k, t) {
        k.tone(t, { type: 'sine', f0: 120, f1: 46, dur: 0.32, peak: 0.6, a: 0.004 });
        k.tone(t, { type: 'triangle', f0: 240, f1: 150, dur: 0.08, peak: 0.22, a: 0.002 });
        k.noise(t, { dur: 0.18, peak: 0.35, type: 'lowpass', f: 700, f1: 200 });
    },
    creak(k, t) {
        k.tone(t, { type: 'sawtooth', f0: 210, f1: 290, dur: 0.16, peak: 0.07, a: 0.02 });
        k.tone(t + 0.2, { type: 'sawtooth', f0: 250, f1: 360, dur: 0.14, peak: 0.06, a: 0.02 });
        k.noise(t, { dur: 0.34, peak: 0.12, type: 'bandpass', f: 900, f1: 1500, q: 9 });
    },
    burst(k, t) {
        k.noise(t, { dur: 0.09, peak: 0.45, type: 'highpass', f: 2400 });
        k.tone(t, { type: 'sine', f0: 160, f1: 70, dur: 0.24, peak: 0.35, a: 0.003 });
        [1046, 1318, 1760].forEach((f, i) => k.tone(t + 0.05 + i * 0.06, { type: 'triangle', f0: f, f1: f * 1.02, dur: 0.18, peak: 0.12, a: 0.004 }));
    },
};

// --- The runner's sounds (BACKLOG B-240) ---

// The runner's sounds, made in code: name -> (kit, t, ...args), started at
// context time `t` with sfxKit's tone and noise, through one gain of
// RUNNER_GAIN (starting values, DECISIONS 2026-12-14; the boss's recipes,
// B-232, where they fit):
//   whoosh  a lane change: the boss's whoosh (a band of noise sweeping up)
//           cut to the slide's length, `dur` s
//   click   a right sign flipping up: a tick of bright noise and a short
//           triangle ping gliding up; `steps` semitones higher (the letters
//           mode's catches, BACKLOG B-262: catchSteps)
//   clang   a wrong bump: a hollow ring of three low metal partials and a
//           knock (its low buzz, the boss's, is gone since B-246: the bulb
//           it costs fizzles, LAB_SFX)
//   thud    a bump nobody steered: a dull low knock, no ring
//   whirr   the reveal steering him: the word wins' whirr (a sawtooth and a
//           sine gliding up), `dur` s
//   clack   a caught letter landing in its slot (the letters mode, BACKLOG
//           B-262): the lab's clack of a block into a slot (LAB_SFX, B-246),
//           at `pitch` (labPitch, at random, unless given)
// RUNNER_GAIN is under SFX_GAIN (0.55), as the screw puzzle's, so the
// runner stays quiet next to his voice (and as LAB_GAIN, so the clack is
// as loud as a placed block's).
export const RUNNER_GAIN = 0.35;
export const RUNNER_SFX = {
    whoosh(k, t, dur = 0.18) { k.noise(t, { dur, peak: 0.22, f: 500, f1: 2600, q: 1.6 }); },
    click(k, t, steps = 0) {
        const up = 2 ** ((Number.isFinite(steps) ? steps : 0) / 12);
        k.noise(t, { dur: 0.018, peak: 0.2, type: 'highpass', f: 3800 });
        k.tone(t, { type: 'triangle', f0: 1900 * up, f1: 2500 * up, dur: 0.06, peak: 0.14, a: 0.002 });
    },
    clang(k, t) {
        for (const [f, p] of [[196, 0.22], [415, 0.12], [740, 0.06]]) k.tone(t, { type: 'sine', f0: f, f1: f * 0.96, dur: 0.42, peak: p, a: 0.003 });
        k.noise(t, { dur: 0.05, peak: 0.25, type: 'lowpass', f: 1200 });
    },
    thud(k, t) {
        k.tone(t, { type: 'sine', f0: 110, f1: 55, dur: 0.15, peak: 0.4, a: 0.004 });
        k.noise(t, { dur: 0.05, peak: 0.12, type: 'lowpass', f: 500 });
    },
    whirr(k, t, dur = 0.3) { SFX.whirr(k, t, dur); },
    clack(k, t, pitch = labPitch()) { LAB_SFX.clack(k, t, pitch); },
};

// The click's steps for the letters mode's catches (BACKLOG B-262; pure):
// the semitones over the first catch's click for the `caught`-th letter
// caught on the word (the first is 1), one step of the major scale per
// letter (CATCH_SCALE: 0, 2, 4, 5, 7, 9, 11, 12), up to an octave, then
// held there; anything that is not a count of 1 or more reads as the
// first. The run's pitch rises as the kid spells; each word starts low.
export const CATCH_SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
export function catchSteps(caught) {
    const n = Number.isFinite(caught) && caught >= 1 ? Math.floor(caught) : 1;
    return CATCH_SCALE[Math.min(n, CATCH_SCALE.length) - 1];
}

// --- The sorting bins' sounds (BACKLOG B-258) ---

// The sorting bins' sounds, made in code: name -> (kit, t, ...args),
// started at context time `t` with sfxKit's tone and noise, through one
// gain of SORT_GAIN (starting values, DECISIONS 2026-12-23):
//   slide  a card sliding onto the rail, `dur` s: soft paper, a train of
//          short grains of band-passed noise (about 3 kHz falling to
//          1.5 kHz) swelling and fading, and a soft tap as it stops
//   thunk  the card dropping into a bin: a hollow wooden thunk, a sine
//          falling from 210 to 120 Hz, the box's hollow ring (a narrow band
//          of noise about 520 Hz and a short triangle 420 to 300 Hz) and a
//          knock of low-passed noise; `soft` scales it (a wrong drop's
//          dip, 0.6)
//   tick   the bin's lamp coming on: a tick of bright noise and a short
//          high triangle
//   boing  the card springing out of a wrong bin: a spring's boing, a
//          triangle gliding up from 220 to 400 Hz, wobbling at 16 Hz, the
//          wobble dying away, `dur` s
//   whirr  the reveal flying it: the runner's whirr (the word wins'),
//          `dur` s
//   fill   merge sorting's full bin (BACKLOG B-266, mergefx.js; the rest
//          of its sounds are these too): a bright ding, three quick sine
//          pings rising, G5, C6 and E6, 60 ms apart, each with a soft
//          triangle an octave over it, about 300 ms
// SORT_GAIN is under SFX_GAIN (0.55), as the runner's, so the bins stay
// quiet next to his voice.
export const SORT_GAIN = 0.35;
export const SORT_SFX = {
    slide(k, t, dur = 0.3) {
        const n = 6;
        const peaks = [0.05, 0.09, 0.12, 0.12, 0.09, 0.05];
        for (let i = 0; i < n; i++) {
            const at = t + (i * dur) / (n + 1);
            const f = 3000 - (1500 * i) / (n - 1);
            k.noise(at, { dur: (dur / (n + 1)) * 1.8, peak: peaks[i], type: 'bandpass', f, f1: f * 0.85, q: 0.7 });
        }
        k.noise(t + dur, { dur: 0.03, peak: 0.08, type: 'lowpass', f: 1200 });
    },
    thunk(k, t, soft = 1) {
        const g = Math.max(0.1, Math.min(1, soft));
        k.tone(t, { type: 'sine', f0: 210, f1: 120, dur: 0.14, peak: 0.5 * g, a: 0.003 });
        k.tone(t, { type: 'triangle', f0: 420, f1: 300, dur: 0.09, peak: 0.14 * g, a: 0.002 });
        k.noise(t, { dur: 0.12, peak: 0.12 * g, type: 'bandpass', f: 520, q: 6 });
        k.noise(t, { dur: 0.04, peak: 0.3 * g, type: 'lowpass', f: 900 });
    },
    tick(k, t) {
        k.noise(t, { dur: 0.012, peak: 0.18, type: 'highpass', f: 4200 });
        k.tone(t, { type: 'triangle', f0: 2600, dur: 0.03, peak: 0.06, a: 0.002 });
    },
    boing(k, t, dur = 0.32) {
        const c = k.ctx;
        const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(220, t);
        o.frequency.exponentialRampToValueAtTime(400, t + dur);
        lfo.frequency.setValueAtTime(16, t);
        lg.gain.setValueAtTime(60, t);
        lg.gain.exponentialRampToValueAtTime(4, t + dur);
        env(g, t, 0.006, 0.3, dur);
        lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(k.out);
        o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
        k.keep(o, lfo);
    },
    whirr(k, t, dur = 0.6) { RUNNER_SFX.whirr(k, t, dur); },
    fill(k, t) {
        [784, 1046.5, 1318.5].forEach((f, i) => {
            k.tone(t + i * 0.06, { type: 'sine', f0: f, dur: 0.18, peak: 0.28, a: 0.003 });
            k.tone(t + i * 0.06, { type: 'triangle', f0: f * 2, dur: 0.1, peak: 0.05, a: 0.003 });
        });
    },
};

// --- A stage cleared (BACKLOG B-244) ---

// The stage-cleared moment's sounds on the round end, made in code:
// name -> (kit, t), started at context time `t` with sfxKit's tone and
// noise, through one gain of SFX_GAIN (starting values, DECISIONS
// 2026-12-15):
//   powerup  as the cleared stage's bulb flares: a triangle sweeping up an
//            octave, C5 to C6, over 0.3 s, swelling as it climbs, into a
//            bright ding at its top (C6 with its octave over it, a quick
//            attack and a 0.6 s ring)
//   cackle   as the thief pops up behind the score panel: the boss's
//            cackle (B-232), his laugh, as it is
export const STAGE_SFX = {
    powerup(k, t) {
        k.tone(t, { type: 'triangle', f0: 523, f1: 1047, dur: 0.3, peak: 0.22, a: 0.26 });
        k.tone(t + 0.3, { type: 'triangle', f0: 1047, dur: 0.6, peak: 0.24, a: 0.004 });
        k.tone(t + 0.3, { type: 'sine', f0: 2093, dur: 0.4, peak: 0.08, a: 0.004 });
    },
    cackle(k, t) { BOSS_SFX.cackle(k, t); },
};

// --- The part going into its machine (BACKLOG B-249) ---

// The machine's sounds on the boss's win card, made in code: name ->
// (kit, t, ...args), started at context time `t` with sfxKit's tone and
// noise, through one gain of MACHINE_GAIN (starting values, DECISIONS
// 2026-12-19):
//   clunk    the part clicking into its socket: a low metal thump falling
//            from 150 to 65 Hz, a brass knock (band-passed noise about
//            1.6 kHz), a latch's tick just after, and a soft puff (noise
//            sweeping up from 500 Hz) for its dust
//   powerOn  a whole machine powering on (`lamps` lamps, `gap` s apart):
//            its motor humming up (a low-passed sawtooth from 55 to 165 Hz
//            and a sine an octave over it, swelling over 1.4 s), a small
//            tick as each lamp comes on, and a parade organ's chord as its
//            parts move, F major (F4, A4, C5, the music's key, and F5 over
//            them), triangle waves, 0.8 s
// MACHINE_GAIN is under SFX_GAIN (0.55), as the crate's.
export const MACHINE_GAIN = 0.45;
export const MACHINE_SFX = {
    clunk(k, t) {
        k.tone(t, { type: 'sine', f0: 150, f1: 65, dur: 0.18, peak: 0.55, a: 0.003 });
        k.noise(t, { dur: 0.06, peak: 0.32, type: 'bandpass', f: 1600, q: 3 });
        k.noise(t + 0.035, { dur: 0.014, peak: 0.2, type: 'highpass', f: 5200 });
        k.noise(t + 0.02, { dur: 0.28, peak: 0.1, type: 'bandpass', f: 500, f1: 1500, q: 0.7 });
    },
    powerOn(k, t, lamps = 10, gap = 0.07) {
        k.tone(t, { type: 'sawtooth', f0: 55, f1: 165, dur: 1.4, peak: 0.07, a: 0.5 });
        k.tone(t, { type: 'sine', f0: 110, f1: 330, dur: 1.4, peak: 0.08, a: 0.5 });
        for (let i = 0; i < lamps; i++) k.tone(t + i * gap, { type: 'triangle', f0: 2200 + i * 40, dur: 0.035, peak: 0.05, a: 0.002 });
        for (const f of [349.2, 440, 523.3, 698.5]) k.tone(t + 0.42, { type: 'triangle', f0: f, dur: 0.8, peak: 0.1, a: 0.02 });
    },
};

// --- The lab's own sounds (BACKLOG B-246) ---

// The game's sounds that were the prototype's clips or silent, made in
// code so they belong to the lab: name -> (kit, t, ...args), started at
// context time `t` with sfxKit's tone and noise, through one gain of
// LAB_GAIN (starting values, DECISIONS 2026-12-17):
//   clack   a block into a slot (the swipe's moments: blockPlaced,
//           filledEarly, filled, tutorialPress; not a block back to the
//           bench, nor the lever): a clay block dropping into a brass slot,
//           a short low-passed noise knock (25 ms) over a sine thump falling
//           from 170 to 110 Hz (60 ms), with a quiet brass tick (a 2.4 kHz
//           sine, 40 ms); every frequency times `pitch` (labCue: 1 ± LAB_PITCH
//           at random), so a run of blocks never sounds the same
//   fizzle  a bulb going off (bulbOut; in every game but the screw
//           puzzle, whose bulbs are its tray, B-248, as feedback.js
//           flickers it; nothing when no bulb goes off): a low buzz (two
//           sawtooths a few Hz apart), band-passed, stuttering in time with
//           the bulb's three flickers (fizzleBursts, from motion.js's
//           `flicker`: it sounds while the bulb is lit), a crackle as each
//           flicker catches, 300 ms in all, each burst weaker than the one
//           before
//   latch   a boost the kid can't afford (speakerLocked, with the gear
//           counter's flicker): a dud latch, two low clicks 60 ms apart (a
//           knock of band-passed noise over a short falling sine), the
//           second lower
//   clink   a cog landing in the gear counter (celebrate.js cogSounds, as
//           its digit flips): two sine pings, about 1.9 and 2.9 kHz, 80 ms
//   bell    a decoration bought on the lab screen (BACKLOG B-253,
//           labview.js planOf, as the tap buys it): a 1960s cash
//           register's bell, a short bright noise click (its drawer's
//           catch, 15 ms) under two sine pings, 2.1 and 3.2 kHz, ringing
//           out over about 250 ms (the higher one shorter and quieter)
//   whoosh  a decoration coming down from its spot to the bench (the same):
//           soft band-passed noise sweeping down from 1.6 kHz to 450 Hz,
//           220 ms
// LAB_GAIN is under SFX_GAIN (0.55), as the screw puzzle's and the
// runner's, so they stay quiet next to his voice.
export const LAB_GAIN = 0.35;
export const LAB_PITCH = 0.04;

// The fizzle's bursts (pure), in seconds from the bulb's first flicker:
// one per flash of motion.js's `flicker` (feedback.js flickerBulb: lit at
// the start of each 2 * step, dark `step` later; step = duration / (2 *
// flashes)), each `step` long while the bulb is lit, the last one fading
// out to the flicker's end, when the bulb stays dark.
export function fizzleBursts(flicker = MOTION.flicker) {
    const step = flicker.duration / (flicker.flashes * 2);
    const r = (x) => Math.round(x * 1e6) / 1e6;
    return Array.from({ length: flicker.flashes }, (_, i) => {
        const at = r(2 * i * step);
        return { at, dur: r(i < flicker.flashes - 1 ? step : flicker.duration - at) };
    });
}

export const LAB_SFX = {
    clack(k, t, pitch = 1) {
        k.noise(t, { dur: 0.025, peak: 0.5, type: 'lowpass', f: 1600 * pitch, q: 0.7 });
        k.tone(t, { type: 'sine', f0: 170 * pitch, f1: 110 * pitch, dur: 0.06, peak: 0.7, a: 0.002 });
        k.tone(t, { type: 'sine', f0: 2400 * pitch, dur: 0.04, peak: 0.05, a: 0.001 });
    },
    fizzle(k, t) {
        const c = k.ctx;
        const bursts = fizzleBursts();
        const end = bursts[bursts.length - 1];
        const length = end.at + end.dur;
        const hum = c.createOscillator(), rough = c.createOscillator(), band = c.createBiquadFilter(), g = c.createGain();
        hum.type = 'sawtooth'; hum.frequency.setValueAtTime(100, t);
        rough.type = 'sawtooth'; rough.frequency.setValueAtTime(106, t);
        band.type = 'bandpass'; band.frequency.value = 620; band.Q.value = 1.2;
        g.gain.setValueAtTime(0.0001, t);
        bursts.forEach((b, i) => {
            const peak = 0.5 * (1 - 0.2 * i);
            g.gain.setValueAtTime(0.0001, t + b.at);
            g.gain.exponentialRampToValueAtTime(peak, t + b.at + 0.004);
            g.gain.setValueAtTime(peak, t + b.at + b.dur * 0.6);
            g.gain.exponentialRampToValueAtTime(0.0001, t + b.at + b.dur);
            k.noise(t + b.at, { dur: 0.02, peak: 0.12, type: 'bandpass', f: 3200, q: 1.5 });
        });
        hum.connect(band); rough.connect(band); band.connect(g); g.connect(k.out);
        hum.start(t); rough.start(t); hum.stop(t + length + 0.05); rough.stop(t + length + 0.05);
        k.keep(hum, rough);
    },
    latch(k, t) {
        for (const [d, f] of [[0, 1], [0.06, 0.8]]) {
            k.noise(t + d, { dur: 0.018, peak: 0.45, type: 'bandpass', f: 1100 * f, q: 2.5 });
            k.tone(t + d, { type: 'sine', f0: 240 * f, f1: 150 * f, dur: 0.035, peak: 0.35, a: 0.001 });
        }
    },
    clink(k, t) {
        k.tone(t, { type: 'sine', f0: 1900, dur: 0.08, peak: 0.22, a: 0.002 });
        k.tone(t, { type: 'sine', f0: 2900, dur: 0.08, peak: 0.12, a: 0.002 });
    },
    bell(k, t) {
        k.noise(t, { dur: 0.015, peak: 0.3, type: 'highpass', f: 3500 });
        k.tone(t + 0.004, { type: 'sine', f0: 2100, dur: 0.25, peak: 0.3, a: 0.002 });
        k.tone(t + 0.004, { type: 'sine', f0: 3200, dur: 0.18, peak: 0.15, a: 0.002 });
    },
    whoosh(k, t) {
        k.noise(t, { dur: 0.22, peak: 0.24, type: 'bandpass', f: 1600, f1: 450, q: 0.9 });
    },
};

// A pitch for the clack (pure): 1 ± LAB_PITCH, at random (`rand` is
// Math.random unless a test passes its own).
export function labPitch(rand = Math.random) {
    return 1 + (rand() * 2 - 1) * LAB_PITCH;
}

// A moment's lab sound as a schedule entry from now (pure): [name, 0] and,
// for the clack, its pitch (labPitch); null for a name LAB_SFX does not
// have (the fanfare is fanfare()'s).
export function labCue(name, rand = Math.random) {
    if (!hasOwn(LAB_SFX, name)) return null;
    return name === 'clack' ? [name, 0, labPitch(rand)] : [name, 0];
}

// Whether a bulb went off between two robot snapshots (pure; character.js
// snapshot): the same word on the play screen (`key`) with fewer of the
// round's bulbs lit (`lives`), feedback.js's flicker (BACKLOG B-231: any
// wrong check but the tutorial word's and a new game's demo word's first,
// in classic, the runner and the sorting bins). Never on a new word or round, nor off the
// play screen, nor in the screw puzzle (BACKLOG B-248: its bulbs are its
// tray, a letter landing in one clinks, screwfx.js's). In merge sorting
// (BACKLOG B-265) a wrong join that reveals a card brings a new word to
// the TV with the bulb: the same round is enough there.
export function bulbOut(prev, now) {
    const same = !!(prev && now && now.key) && (prev.key === now.key
        || (now.game === 'merge' && prev.game === 'merge' && !!prev.key && prev.round === now.round));
    return !!(same && now.game !== 'screw'
        && typeof prev.lives === 'number' && typeof now.lives === 'number' && now.lives < prev.lives);
}

// --- The day's box (BACKLOG B-254) ---

// The day's box's sounds on the theme screen, made in code: name -> (kit,
// t, ...args), started at context time `t` with sfxKit's tone and noise,
// through one gain of SFX_GAIN, but the clink, through LAB_GAIN as B-246's
// (DAY_LAB; starting values, DECISIONS 2026-12-22):
//   knock    a tap on a box that is not ready yet (twice, with its rattle,
//            daybox.js knockSounds): a dull wooden knock, a low-passed
//            noise thump (900 Hz) over a sine falling 180 to 110 Hz, 90 ms
//   ping     a lamp of the strip lighting (`i`, 0 the first): a sine ping
//            a step higher each lamp, up F major from F5 (PING_NOTES),
//            with a quiet triangle an octave over it, 180 ms
//   chord    the seventh lamp: a bright two-note chord, F6 and A6, triangle
//            waves, ringing 0.5 s
//   burst    the lid bursting off: the crate's burst (B-237), as it is
//   clink    a cog of a gift of gears landing in the header's counter:
//            B-246's clink (LAB_SFX), as its digit flips
//   powerup  a spare bulb landing on the player's picture: B-244's power-up
//            shortened, the sweep C5 to C6 in 0.15 s, the ding 0.35 s
//   sparkle  a decoration landing on the lab button: a quick rising
//            arpeggio, C6 E6 G6 C7, triangle waves, 50 ms apart
export const PING_NOTES = [698.5, 784, 880, 932.3, 1046.5, 1174.7];
export const DAY_LAB = ['clink'];
export const DAY_SFX = {
    knock(k, t) {
        k.noise(t, { dur: 0.05, peak: 0.45, type: 'lowpass', f: 900, q: 0.7 });
        k.tone(t, { type: 'sine', f0: 180, f1: 110, dur: 0.09, peak: 0.6, a: 0.002 });
    },
    ping(k, t, i = 0) {
        const f = PING_NOTES[Math.max(0, Math.min(PING_NOTES.length - 1, i | 0))];
        k.tone(t, { type: 'sine', f0: f, dur: 0.18, peak: 0.2, a: 0.003 });
        k.tone(t, { type: 'triangle', f0: f * 2, dur: 0.1, peak: 0.04, a: 0.003 });
    },
    chord(k, t) {
        k.tone(t, { type: 'triangle', f0: 1396.9, dur: 0.5, peak: 0.16, a: 0.004 });
        k.tone(t, { type: 'triangle', f0: 1760, dur: 0.5, peak: 0.13, a: 0.004 });
    },
    burst(k, t) { CRATE_SFX.burst(k, t); },
    clink(k, t) { LAB_SFX.clink(k, t); },
    powerup(k, t) {
        k.tone(t, { type: 'triangle', f0: 523, f1: 1047, dur: 0.15, peak: 0.22, a: 0.13 });
        k.tone(t + 0.15, { type: 'triangle', f0: 1047, dur: 0.35, peak: 0.24, a: 0.004 });
        k.tone(t + 0.15, { type: 'sine', f0: 2093, dur: 0.25, peak: 0.08, a: 0.004 });
    },
    sparkle(k, t) {
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => k.tone(t + i * 0.05, { type: 'triangle', f0: f, dur: 0.16, peak: 0.12, a: 0.003 }));
    },
};

// The clips a boss fetches as it starts (pure): its words' own clips (the
// cards' `audio`, each once), which the robot reads; nothing else of his
// voice is said in a boss.
export function bossFetches(boss) {
    const cards = boss && Array.isArray(boss.cards) ? boss.cards : [];
    return [...new Set(cards.map((c) => c && c.audio).filter((a) => typeof a === 'string' && a !== ''))];
}

// The silent clip that loops while the sound is on (BACKLOG B-227, the
// iPhone's silent switch): `seconds` of zeros, 16-bit mono PCM at `rate`.
export const SILENT = { rate: 8000, seconds: 1 };

// The bytes of a WAV file of `seconds` of silence at `rate` samples a
// second (16-bit mono PCM: the 44-byte header, then the zeros).
export function silentWav(seconds = SILENT.seconds, rate = SILENT.rate) {
    const n = Math.round(seconds * rate);
    const bytes = new Uint8Array(44 + n * 2);
    const view = new DataView(bytes.buffer);
    const text = (at, t) => { for (let i = 0; i < t.length; i++) bytes[at + i] = t.charCodeAt(i); };
    text(0, 'RIFF');
    view.setUint32(4, 36 + n * 2, true);
    text(8, 'WAVE');
    text(12, 'fmt ');
    view.setUint32(16, 16, true);       // the fmt chunk's size
    view.setUint16(20, 1, true);        // PCM
    view.setUint16(22, 1, true);        // mono
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); // bytes a second
    view.setUint16(32, 2, true);        // bytes a sample
    view.setUint16(34, 16, true);       // bits a sample
    text(36, 'data');
    view.setUint32(40, n * 2, true);
    return bytes;
}

// The analyser on the robot's voice (design/reference/robot-puppet.html):
// its FFT size and the samples of the waveform read each frame.
export const ANALYSER = { fftSize: 1024, samples: 512 };

// A user gesture unlocks playback (see unlock): events that count
// as a user activation in Chrome and as a user gesture in Safari.
export const UNLOCK_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];

// A random index into a pool of `size` clips (-1 for an empty pool).
// `rand` is Math.random unless a test passes its own.
export function pickIndex(size, rand = Math.random) {
    if (size <= 0) return -1;
    return Math.min(size - 1, Math.floor(rand() * size));
}

// --- His new voice: the manifest (BACKLOG B-223) ---

// The files a manifest lists (the keys of its `clips`, relative to
// static/voice/). A missing or broken manifest (null, not an object, no
// `clips` map) lists none.
export function listedClips(manifest) {
    const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    if (!isMap(manifest) || !isMap(manifest.clips)) return [];
    return Object.keys(manifest.clips);
}

// URL of listed file `file`, each part of its path URL-encoded.
export function voiceUrl(file, base = VOICE_BASE) {
    return base + file.split('/').map(encodeURIComponent).join('/');
}

// The pool of one of his shared lines' files: `robot/<line id>.mp3`, the
// pool being the id without its `-NN` (robot/correct-02.mp3 -> 'correct',
// robot/end-low-01.mp3 -> 'end-low'); null for any other file.
export function poolOf(file) {
    const m = /^robot\/(.+)-\d+\.mp3$/.exec(file);
    return m ? m[1] : null;
}

// The files of pool `pool` that `files` lists, in their order.
export function poolClips(files, pool) {
    return files.filter((file) => poolOf(file) === pool);
}

// A word's gag clips that `files` lists: `gags/<theme>/<word>.mp3`, and
// its second gag `gags/<theme>/<word>-2.mp3` when it exists.
export function gagClips(files, theme, word) {
    if (!theme || !word) return [];
    return [`gags/${theme}/${word}.mp3`, `gags/${theme}/${word}-2.mp3`].filter((file) => files.includes(file));
}

// A word's Hebrew guess that `files` lists (BACKLOG B-224):
// `hebrew/<theme>/<word>.mp3`, or none.
export function hebrewClips(files, theme, word) {
    if (!theme || !word) return [];
    return [`hebrew/${theme}/${word}.mp3`].filter((file) => files.includes(file));
}

// The clip of a letter's name that `files` lists (BACKLOG B-224):
// `letters/<letter>.mp3` ("Eigh!" ... "Zee!"), or null.
export function letterClip(files, letter) {
    if (typeof letter !== 'string' || !/^[a-z]$/i.test(letter)) return null;
    const file = `letters/${letter.toLowerCase()}.mp3`;
    return files.includes(file) ? file : null;
}

// Names in a moment's lines that are the word's own clips, not a pool of
// his shared lines: its gags (B-223) and its Hebrew guess (B-224), and
// where `clips` keeps them.
export const WORD_LINES = { gag: 'gags', hebrew: 'hebrew' };

// Every line of `lines` (array, or { by, ... }) and of a moment's variants.
function allLines(spec) {
    const out = [];
    const add = (lines) => {
        if (Array.isArray(lines)) out.push(...lines);
        else if (lines) for (const [k, v] of Object.entries(lines)) if (k !== 'by') out.push(...v);
    };
    add(spec.lines);
    for (const v of Object.values(spec.variants || {})) add(v.lines);
    return out;
}

// The pools of his shared lines the moment table names (MOMENTS[m].lines,
// with its variants' and every pick of a fact, and PEEK.lines; the word's
// own clips aside), each fetched a clip at a time once the manifest is in
// (BACKLOG B-229: firstFetches, newClip).
export function linePools(moments = MOMENTS, peek = PEEK) {
    const pools = new Set();
    for (const spec of [...Object.values(moments), peek]) {
        for (const name of allLines(spec || {})) if (!(name in WORD_LINES)) pools.add(name);
    }
    return [...pools];
}

// A random ready clip of the first of `lines` that has one ('gag': the
// word's gags, `clips.gags`; 'hebrew': its Hebrew guess, `clips.hebrew`;
// any other name: that pool, `clips.pools[name]`), or null. `ready(url)`
// tells whether a clip is decoded now: one that is not is skipped, never
// waited for.
export function pickLine(lines, clips = {}, ready = () => true, rand = Math.random) {
    for (const name of lines) {
        const from = name in WORD_LINES ? clips[WORD_LINES[name]] : (clips.pools || {})[name];
        const group = (from || []).filter((url) => ready(url));
        if (group.length) return group[pickIndex(group.length, rand)];
    }
    return null;
}

// What he says on `moment`, from the clips decoded now (`ready`): `clips`
// is { word: the word's audio URL, gags, hebrew: the word's gag and Hebrew
// guess URLs, pools: { pool: its clips' URLs }, letter: the URL of the
// name of the letter he just placed, or null }; `how` picks the moment's
// lines (character.js linesOf: { variant, stars, boostKind, gift }). Returns
// { fx, word, line, letter }:
//   - fx: the moment's sound (MOMENTS[moment].sound), an effect (the round
//     end's fanfare, B-230; the clack of a block into a slot and the dud
//     latch, B-246), which plays whatever he says;
//   - word: on a moment that says the word (MOMENTS[moment].word, B-223),
//     the word's clip when it is ready;
//   - line: a ready clip of the first of its lines with one (pickLine);
//     the word's gag only when the plan says the word: with the word's
//     clip not ready (or none), the gag is skipped too and the next of
//     its lines plays alone (B-225, CHARACTER "Rules": a gag never plays
//     without the word); with none ready, null: nothing of his voice
//     plays in its place (B-246: no prototype clip any more);
//   - letter: on a moment with MOMENTS[moment].letter, the letter's name
//     when it is ready;
//   - pair (BACKLOG B-265, only with `clips.pair`: a merge join that
//     answered two cards): on a moment that says the word, the other
//     word's clip when it is ready, said after the word; and then no line
//     (the plan has `pair` only then).
// He says them in that order: the word, the pair's word, his line, the
// letter's name.
// `say` false (BACKLOG B-226: character.js saysLine dropped the moment's
// line, by its chance or the quiet gap): only the lines the moment says
// every time (CHATTER's `always`: the picture's Hebrew guess) may play;
// its effect, the word and the letter's name are as ever (the moments
// that have them always speak).
export function sayPlan(moment, clips = {}, ready = () => true, rand = Math.random, how = {}, say = true) {
    const spec = MOMENTS[moment] || {};
    const fx = spec.sound && CHANNEL[spec.sound] === 'fx' ? spec.sound : null;
    const word = spec.word && clips.word && ready(clips.word) ? clips.word : null;
    const always = chatterOf(moment).always;
    const lines = linesOf(moment, how).filter((name) => (word || name !== 'gag') && (say || always.includes(name)));
    const two = !!spec.word && !!clips.pair;
    const line = two ? null : pickLine(lines, clips, ready, rand);
    const letter = spec.letter && clips.letter && ready(clips.letter) ? clips.letter : null;
    if (!clips.pair) return { fx, word, line, letter };
    return { fx, word, pair: two && ready(clips.pair) ? clips.pair : null, line, letter };
}

// The clips of his voice the plans of one state change say, one after the
// other: per plan the word, his line, the letter's name; [{ url, kind:
// 'word' | 'line' }]. A plan's first clip starts no sooner than
// `starts[i]` seconds from the change (its moment's start, character.js
// startsOf, plus waitFor): `at`.
export function voiceChain(plans, starts = []) {
    const out = [];
    plans.forEach((p, i) => {
        const items = [];
        if (p.word) items.push({ url: p.word, kind: 'word' });
        if (p.pair) items.push({ url: p.pair, kind: 'word' });
        if (p.line) items.push({ url: p.line, kind: 'line' });
        if (p.letter) items.push({ url: p.letter, kind: 'line' });
        if (items.length && starts[i]) items[0].at = starts[i];
        out.push(...items);
    });
    return out;
}

// --- Fetching (BACKLOG B-229) ---

// When the clips start to download: in the first idle period after the
// page's `load` event (requestIdleCallback, `timeout` ms at most), or
// `wait` ms after it where the browser has no requestIdleCallback
// (Safari).
export const IDLE = { timeout: 1000, wait: 250 };

// Run `fn` once window `win` has loaded and gone idle (IDLE); a page that
// has loaded already only waits for the idle.
export function afterIdle(fn, win = globalThis) {
    const idle = () => {
        if (typeof win.requestIdleCallback === 'function') win.requestIdleCallback(() => fn(), { timeout: IDLE.timeout });
        else win.setTimeout(fn, IDLE.wait);
    };
    const doc = win.document;
    if (doc && doc.readyState !== 'complete' && typeof win.addEventListener === 'function') {
        win.addEventListener('load', idle, { once: true });
    } else {
        idle();
    }
}

// How many clips download at once: `free`, and `held` while the pools'
// clips wait (holdsPools: a round starting, a new word's picture tuning
// in), so a word's own clips leave the picture most of the network.
export const FETCH_AT_ONCE = { free: 2, held: 1 };

// A download's place in the queue, the lowest first: a word's own clips,
// then the first clip of each pool, then a pool's next clips.
export const RANK = { word: 0, first: 1, more: 2 };

// A random one of `urls` (a pool's clips) that `have` (the URLs already
// asked for) does not hold, or null when it holds every one: a pool's
// first clip, and its next one each time one of its clips plays. `rand`
// is Math.random unless a test passes its own.
export function newClip(urls, have = new Set(), rand = Math.random) {
    const left = urls.filter((url) => !have.has(url));
    return left.length ? left[pickIndex(left.length, rand)] : null;
}

// The clips fetched first, in order, one random clip a pool (newClip):
// { url, pool } for a pool of his shared lines (from `files`, the
// manifest's list). First the pools of a moment that waits for its clip
// (MOMENTS[m].waitReady: the greeting, which comes with the first tap),
// then his other pools in the moment table's order (linePools). Nothing
// under static/sounds/ (BACKLOG B-246: the prototype pools are gone; the
// game's own sounds are made in code). A file two pools name is fetched
// once; a pool with no clip has none.
export function firstFetches(files, rand = Math.random, moments = MOMENTS, peek = PEEK) {
    const early = linePools(Object.fromEntries(Object.entries(moments).filter(([, m]) => m && m.waitReady)), {});
    const later = linePools(moments, peek).filter((pool) => !early.includes(pool));
    const have = new Set();
    const out = [];
    const line = (pool) => {
        const url = newClip(poolClips(files, pool).map((file) => voiceUrl(file)), have, rand);
        if (!url) return;
        have.add(url);
        out.push({ url, pool });
    };
    early.forEach(line);
    later.forEach(line);
    return out;
}

// A word's own clips (B-223, B-224) as URLs, in the order they are fetched
// as it starts: its Hebrew guess (said at the TV's lock), its clip
// `audio` (said at its correct check), its gags (after the word) and the
// names of its letters (after his letter lands), the ones `files` lists.
// Without `hebrew` (a sorting word, BACKLOG B-257: its picture shows only
// once it is answered, with no Picture shown moment) no Hebrew guess;
// without `letters` (a merge card, BACKLOG B-265: he places no letter) no
// letter's name.
export function wordFetches(files, theme, word, audio, { hebrew = true, letters: named = true } = {}) {
    const urls = (list) => list.map((file) => voiceUrl(file));
    const letters = named && typeof word === 'string' ? [...new Set(word)].map((letter) => letterClip(files, letter)).filter(Boolean) : [];
    const guess = hebrew ? urls(hebrewClips(files, theme, word)) : [];
    return [...guess, audio, ...urls(gagClips(files, theme, word)), ...urls(letters)].filter(Boolean);
}

// The theme of the word now showing (state `s`), for its own clips' paths:
// a sorting word's own theme (BACKLOG B-257: a round's cards come from more
// than one theme; a merge word's too, B-265), else the round's.
export function wordTheme(s) {
    if (!s) return null;
    const { current } = s;
    return (current && (current.sort || current.merge) && typeof current.theme === 'string' && current.theme) || s.theme || null;
}

// A merge round's clips (BACKLOG B-265; pure), asked for as its board is
// dealt and kept while it plays, whichever word is on the TV: each card's
// own (`cards`, state.words: { word, theme, audio }) under its own theme,
// wordFetches with no Hebrew guess and no letters' names, their clips
// first, then their gags; each once.
export function mergeFetches(files, cards) {
    const list = (Array.isArray(cards) ? cards : []).filter((c) => c && typeof c.word === 'string');
    const all = [
        ...list.map((c) => c.audio),
        ...list.flatMap((c) => wordFetches(files, c.theme, c.word, c.audio, { hebrew: false, letters: false })),
    ];
    return all.filter((u, i) => !!u && all.indexOf(u) === i);
}

// Whether the pools' clips wait (state `s`): while a round is starting
// (its data on its way) and while a new word's picture tunes in (not
// locked yet), so its picture, its life layers and win drawings and the
// next word's are fetched first. A word's own clips never wait (they go
// one at a time then, FETCH_AT_ONCE.held). Not while a word's picture is
// held back (a sorting word's card waiting, BACKLOG B-257, `held`): no
// tune-in runs then, and the kid may take a while to sort it.
export function holdsPools(s) {
    if (!s) return false;
    if (s.startingRound) return true;
    return s.screen === 'play' && !!(s.current && s.current.word) && !s.tuned && !s.current.held;
}

// The download to start next from `waiting` ([{ rank, seq }]: the queue,
// `seq` the order they were asked for in): the lowest rank, then the
// first asked for; while `held` (holdsPools), only a word's own. Its
// index, or -1 for none.
export function nextDownload(waiting, held = false) {
    let best = -1;
    waiting.forEach((job, i) => {
        if (held && job.rank > RANK.word) return;
        const top = waiting[best];
        if (best < 0 || job.rank < top.rank || (job.rank === top.rank && job.seq < top.seq)) best = i;
    });
    return best;
}

// The downloads on their way (`going`, [{ rank }]) that stop when a round
// starts (state `s`, its data on its way): the pools' clips, which go back
// to wait their turn, so the round's data and its first word's picture
// have the network (its picture was not fetched ahead). A word's own clips
// go on, and nothing stops while no round is starting.
export function toStop(going, s) {
    return s && s.startingRound ? going.filter((job) => job.rank > RANK.word) : [];
}

// The remembered mute flag: true only when the key holds 'true'; missing,
// anything else, or storage that cannot be read (private mode, no
// localStorage) is sound on, the DESIGN default.
export function loadMuted(storage = globalThis.localStorage) {
    try {
        return storage.getItem(MUTED_KEY) === 'true';
    } catch (e) {
        return false;
    }
}

// Remember the flag as 'true' / 'false'. Storage that cannot be written
// is ignored: the toggle still works for this visit.
export function saveMuted(muted, storage = globalThis.localStorage) {
    try {
        storage.setItem(MUTED_KEY, muted ? 'true' : 'false');
    } catch (e) {
        // nothing to do
    }
}

// --- The music: the lab radio (BACKLOG B-245) ---

// "The lab radio": a lounge loop made here with Web Audio, no file and no
// dependency, so nothing is fetched for it (B-229's start budget is
// unchanged). 8 bars at 92 bpm in F major (about 20.9 s), looping on the
// bar: vibraphone chords, a walking plucked bass, brushes on 2 and 4 and,
// on bars 5-8, a theremin's tune. It plays on the menu screens, quieter
// under play, not at all on the boss screen; it ducks under his voice and
// the word; it has its own toggle (#music-btn, state.music, localStorage
// `flip.music`, read and written only here); the mute stays the master.

export const MUSIC_KEY = 'flip.music';

// Where and how loud (starting values, DECISIONS 2026-12-17): the level of
// its one gain on the menu screens (`menu`; his voice plays at 1 and the
// effects through SFX_GAIN, 0.55), under play (`play`, a third of it) and
// on the boss screen (`boss`: off, the thief's ticking clock is the music
// there); the fade between levels (`fade` s: a screen change, the toggle,
// unmuting, the page shown again) and its first start's (`fadeIn` s, after
// the first gesture); the duck under his voice and the word (to `duck` of
// its level, `duckDown` s down, `duckUp` s back up); the scheduler (it
// queues notes `ahead` s ahead every `tickMs` ms, and skips the ones more
// than `late` s behind, a page that stalled, rather than bunch them up).
export const MUSIC = {
    menu: 0.12,
    play: 0.04,
    boss: 0,
    fade: 0.6,
    fadeIn: 1.5,
    duck: 0.35,
    duckDown: 0.12,
    duckUp: 0.6,
    ahead: 0.1,
    tickMs: 25,
    late: 0.2,
};

// Which of MUSIC's levels each screen plays at (state.screen); the lab
// screen (BACKLOG B-253, the shop) is a menu screen's.
export const MUSIC_SCREENS = {
    start: 'menu',
    theme: 'menu',
    stages: 'menu',
    'round-end': 'menu',
    gallery: 'menu',
    lab: 'menu',
    play: 'play',
    boss: 'boss',
};

// The score, one table (starting values, DECISIONS 2026-12-17). Beats are
// quarter notes counted from 0 in their bar; notes are MIDI numbers (69 =
// A4, 440 Hz).
//   chart     the chords, a bar a row; a bar of two changes at beat `split`
//             (beat 3): | Fmaj7 | Dm7 | Gm7 | C7 | Fmaj7 | Dm7 | Gm7 C7 | F6 |
//   voicings  the vibraphone's four notes of each chord, close and led by
//             step from one to the next (F3 to G4)
//   vibes     its hits in every bar, beat 1 and the "and" of 2; each plays
//             the chord of the half beat after it, so bar 7's second hit is
//             C7's, ahead of its beat 3, as a comping player does
//   bass      the walking bass, a note a beat, each bar's last leading by
//             step (or V to I) into the next bar's root
//   brushes   beats 2 and 4
//   theremin  its tune on bars 5-8: [bar (1-8), beat, note, beats long];
//             chord tones of each bar, a long-short-long figure climbing a
//             chord a bar and coming home to F
export const MUSIC_SCORE = {
    bpm: 92,
    beats: 4,
    bars: 8,
    chart: [['Fmaj7'], ['Dm7'], ['Gm7'], ['C7'], ['Fmaj7'], ['Dm7'], ['Gm7', 'C7'], ['F6']],
    split: 2,
    voicings: {
        Fmaj7: [53, 57, 60, 64],
        Dm7: [53, 57, 60, 62],
        Gm7: [55, 58, 62, 65],
        C7: [55, 58, 60, 64],
        F6: [53, 57, 60, 62],
    },
    vibes: [0, 1.5],
    bass: [
        [41, 45, 48, 52],
        [50, 48, 45, 44],
        [43, 46, 50, 49],
        [48, 46, 43, 40],
        [41, 43, 45, 48],
        [50, 45, 41, 42],
        [43, 50, 48, 40],
        [41, 45, 50, 48],
    ],
    brushes: [1, 3],
    theremin: [
        [5, 0, 69, 1.5], [5, 1.5, 72, 0.5], [5, 2, 76, 2],
        [6, 0, 74, 1.5], [6, 1.5, 77, 0.5], [6, 2, 81, 2],
        [7, 0, 79, 1.5], [7, 1.5, 77, 0.5], [7, 2, 76, 2],
        [8, 0, 77, 3],
    ],
};

// How each part sounds (starting values, DECISIONS 2026-12-17); `peak` is
// a note's gain before the music's one gain (MUSIC's level):
//   vibes     a sine and its quiet 4th partial (`partial` times the note,
//             at `partialGain` of it), `attack` s up, `decay` s down; the
//             whole part through a tremolo of `tremolo` Hz swinging its
//             gain between 1 - 2 * `depth` and 1
//   bass      a `type` wave low-passed at `lowpass` Hz, `attack` s up and
//             `decay` s down: plucked
//   brush     band-passed noise (`band` Hz, `q`), swelling up over `swell`
//             s and away over `fall` s
//   theremin  a sine, its pitch swung `cents` either way at `vibrato` Hz,
//             `attack` s up, gliding `glide` s from note to note, `release`
//             s down after its last
export const MUSIC_PARTS = {
    vibes: { peak: 0.16, partial: 4, partialGain: 0.15, attack: 0.005, decay: 1.6, tremolo: 4.5, depth: 0.25 },
    bass: { type: 'triangle', peak: 0.55, lowpass: 700, attack: 0.008, decay: 0.35 },
    brush: { peak: 0.18, band: 2800, q: 0.7, swell: 0.12, fall: 0.16 },
    theremin: { peak: 0.26, attack: 0.08, glide: 0.06, vibrato: 5.5, cents: 22, release: 0.25 },
};

// The frequency of MIDI note `m` (Hz).
export function midiHz(m) {
    return 440 * 2 ** ((m - 69) / 12);
}

// Seconds a bar, and the loop's length (seconds).
export function barLength(score = MUSIC_SCORE) {
    return score.beats * 60 / score.bpm;
}

export function loopLength(score = MUSIC_SCORE) {
    return score.bars * barLength(score);
}

// The chord sounding at `beat` of bar `bar` (from 0).
function chordAt(score, bar, beat) {
    const names = score.chart[bar];
    return names[names.length > 1 && beat >= score.split ? 1 : 0];
}

// One loop's notes in time order, `at` in seconds from its start:
// { part: 'vibes' | 'bass' | 'brush' | 'theremin', at, f (Hz; null for a
// brush), bar (1-8), beat }; a vibes note has its `chord`; a theremin note
// its `dur` (s), `glide` (it follows the note before with no rest: its
// voice glides on from that note's `from`, Hz) and `end` (a rest or the
// loop's end comes after it: its voice is let go).
export function musicLoop(score = MUSIC_SCORE) {
    const beat = 60 / score.bpm;
    const at = (bar, b) => (bar * score.beats + b) * beat;
    const out = [];
    for (let bar = 0; bar < score.bars; bar++) {
        for (const b of score.vibes) {
            const chord = chordAt(score, bar, b + 0.5);
            for (const m of score.voicings[chord]) out.push({ part: 'vibes', at: at(bar, b), f: midiHz(m), bar: bar + 1, beat: b, chord });
        }
        score.bass[bar].forEach((m, b) => out.push({ part: 'bass', at: at(bar, b), f: midiHz(m), bar: bar + 1, beat: b }));
        for (const b of score.brushes) out.push({ part: 'brush', at: at(bar, b), f: null, bar: bar + 1, beat: b });
    }
    const pos = (n) => (n[0] - 1) * score.beats + n[1];
    score.theremin.forEach((n, i) => {
        const prev = score.theremin[i - 1];
        const next = score.theremin[i + 1];
        const glide = !!prev && pos(prev) + prev[3] === pos(n);
        out.push({
            part: 'theremin', at: at(n[0] - 1, n[1]), f: midiHz(n[2]), bar: n[0], beat: n[1], dur: n[3] * beat,
            glide, from: glide ? midiHz(prev[2]) : null, end: !next || pos(n) + n[3] !== pos(next),
        });
    });
    return out.sort((a, b) => a.at - b.at);
}

// A memo of musicLoop per score table, so the scheduler's tick (every
// MUSIC.tickMs) does not build and sort the loop's 122 notes again: the
// loop is a pure function of its score, and a score is never changed once
// made. Not state: nothing reads it but loopOf, and dropping it changes
// nothing but the time taken.
const loops = new WeakMap();

function loopOf(score) {
    let loop = loops.get(score);
    if (!loop) {
        loop = musicLoop(score);
        loops.set(score, loop);
    }
    return loop;
}

// The notes that start in the window [from, to) of the music's own time
// (seconds from its start, the loop running on and on): every note once,
// also across the loop's end, `at` moved into that time and `loop` the
// round of the loop it is in (from 0); each a new object (the memo's
// notes are never handed out).
export function musicEvents(from, to, score = MUSIC_SCORE) {
    const out = [];
    if (!(to > from)) return out;
    const len = loopLength(score);
    const loop = loopOf(score);
    for (let k = Math.floor(from / len); k * len < to; k++) {
        for (const e of loop) {
            const at = k * len + e.at;
            if (at >= from && at < to) out.push({ ...e, at, loop: k });
        }
    }
    return out;
}

// Where the music starts again after it stopped at `pos` (its own time,
// seconds): the start of the bar it was in, inside the loop.
export function musicResume(pos, score = MUSIC_SCORE) {
    const len = loopLength(score);
    const inLoop = ((pos % len) + len) % len;
    const bar = barLength(score);
    return Math.min(len - bar, Math.floor(inLoop / bar + 1e-9) * bar);
}

// The music's level on `screen` (MUSIC_SCREENS, MUSIC), with its toggle
// `on` (state.music) and the mute (state.muted): the mute is the master,
// so muted or toggled off it is 0 whatever the screen; a screen it does
// not know is 0.
export function musicLevel(screen, on = true, muted = false) {
    if (muted || !on) return 0;
    const where = MUSIC_SCREENS[screen];
    return where ? MUSIC[where] : 0;
}

// How long a start fades in: its first start since the page loaded, after
// the first gesture, `fadeIn`; any later one (the toggle, unmuting, back
// from the boss, the page shown again) `fade`.
export function musicFadeIn(first) {
    return first ? MUSIC.fadeIn : MUSIC.fade;
}

// The duck at context time `now` (a factor of the music's level): `duck`
// while the speaker's word plays (`speaking`) or one of `voices` ({ at,
// end }: his voice's clips, also the word he says, with the context times
// they start and end) sounds or is due within `duckDown` (so it is down
// when he starts), else 1.
export function duckLevel(voices = [], now = 0, speaking = false) {
    const on = !!speaking || voices.some((v) => now >= v.at - MUSIC.duckDown && now < v.end);
    return on ? MUSIC.duck : 1;
}

// Seconds the duck takes from `from` to `to`: down fast, back up slowly.
export function duckSecs(from, to) {
    return to < from ? MUSIC.duckDown : MUSIC.duckUp;
}

// The remembered toggle: on unless the key holds 'false' (on by default);
// storage that cannot be read is on.
export function loadMusic(storage = globalThis.localStorage) {
    try {
        return storage.getItem(MUSIC_KEY) !== 'false';
    } catch (e) {
        return true;
    }
}

// Remember the toggle as 'true' / 'false'; storage that cannot be written
// is ignored (the toggle still works for this visit).
export function saveMusic(on, storage = globalThis.localStorage) {
    try {
        storage.setItem(MUSIC_KEY, on ? 'true' : 'false');
    } catch (e) {
        // nothing to do
    }
}

// --- Playback ---

// The robot's clips play through the Web Audio API, not
// <audio> elements. On a phone (every iOS browser is Safari underneath)
// an <audio> element takes a few hundred ms from play() to sound, iOS
// ignores `preload` so a clip's first play waits for its download, and
// iOS refuses some of the per-element unlocks, leaving those clips silent
// until a reload. So: the clips are downloaded (BACKLOG B-229: once the
// page is idle, a clip a pool at first, more as they play; "Fetching"
// above); the first user
// gesture creates one AudioContext, opens its output and decodes the
// clips into memory; start() then plays a decoded buffer at once.
// The target word the speaker plays stays an <audio> element (speakWord):
// one file per word, started by the kid's own tap on the speaker. It is
// not routed through the AudioContext (no MediaElementSource), so it
// plays however the context is (suspended, interrupted, iOS 16's silent
// switch) and the robot's analyser never hears it (BACKLOG B-210). On a
// correct check he says the word himself (B-223): the same file, fetched
// and decoded as the word starts (loadWord), played as his voice (speak).
//
// Audio engine handles, not game state (CLAUDE.md "audio.js"): no other
// module reads them and nothing decides game logic from them.
let ctx = null;             // the AudioContext, made on the first gesture
const live = new Set();     // sources now playing (or due, B-224): his voice's clips (B-223, B-224), the TV's hiss (B-214), the win's chime (B-227), a word's own win's sounds (B-228), the round end's fanfare (B-230), the boss's sounds (B-232), the screw puzzle's (B-236), a new game's crate (B-237), the runner's (B-240), a stage cleared's (B-244), the music's (B-245) and the lab's (B-246), { src, kind }; his voice's also with `at` and `end`, the context times it starts and ends (the music's duck)
// When his voice last went quiet (BACKLOG B-226): the performance.now() ms
// at which a clip of his voice last ended or was cut (-Infinity before he
// ever spoke), for the quiet gap (character.js CHATTER.TALK_GAP, saysLine).
let hushedAt = -Infinity;
// His new voice (BACKLOG B-223, B-224): the files static/voice/manifest.json
// lists (none until it is in, and none for a missing or broken one), and
// per clip URL { bytes: Promise of its bytes or null, buffer: its decoded
// AudioBuffer or null, decoding }: the clips of his line pools asked for
// so far (kept; each with its `pool`, B-229), and
// the current word's own clips: its clip, its gags, its Hebrew guess and
// the names of its letters (let go on a new word).
let listed = [];
const lineClips = new Map();
const wordClips = new Map();
// The downloads (BACKLOG B-229): `waiting`, the clips asked for that have
// not started ({ url, rank, seq, fill, failed }: `fill` hands its bytes,
// or null, to the clip's record; `failed` asks its pool for another),
// `going`, the ones on their way (FETCH_AT_ONCE; each with the
// AbortController that can stop it, `stop`), `seq`, the count asked for
// so far, and `open`, set once the page is idle (afterIdle): nothing
// downloads before.
const net = { open: false, going: [], waiting: [], seq: 0 };
// The robot's voice (the voice channel) plays through an AnalyserNode on
// its way out, so he can show it (BACKLOG B-210: character.js
// renderTalk, which main.js hands voiceWave() every frame). The effects
// go straight out. `wave` is the scratch array the analyser's samples
// are copied into.
let analyser = null;
const wave = new Uint8Array(ANALYSER.samples);

// Handle to the word clip now playing (an HTMLAudioElement), or null. It
// is not game state and not a DOM cache: audio.js keeps it so a new tap or
// a word change can stop the clip, and reads it only to tell whether an
// ended clip is still the current one (a stopped or replaced clip must not
// call its `onEnd`). No other module reads it; whether the word is playing
// is `state.speaking`, set by main.js, and that is the truth.
let wordClip = null;

// The looping silent clip (BACKLOG B-227): an HTMLAudioElement playing
// silentWav, made on the first gesture, playing while the sound is on and
// paused while muted, so iOS counts the page as playing media and its
// silent switch does not mute the Web Audio sound (his voice, the
// effects, the hiss, the chime). An engine handle, not game state: no
// other module reads it and nothing decides game logic from it.
let keepAlive = null;

function download(url, signal = null) {
    try {
        return fetch(url, signal ? { signal } : undefined)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .catch(() => null);
    } catch (e) {
        return Promise.resolve(null);
    }
}

// Clip `url`'s bytes, asked for at `rank` (RANK): a Promise of them (null
// when the download fails), filled when its turn in the queue comes
// (pump). `failed` runs when the download fails.
function ask(url, rank, failed = null) {
    return new Promise((fill) => {
        net.waiting.push({ url, rank, seq: ++net.seq, fill, failed });
        pump();
    });
}

// The next downloads start (nextDownload), FETCH_AT_ONCE at most at once:
// none before the page is idle (`net.open`), and no pool clip (and a
// word's own one at a time) while a round starts or a new word's picture
// tunes in (holdsPools). As a round starts the pools' clips on their way
// stop and wait their turn again (toStop).
function pump() {
    if (!net.open) return;
    for (const job of toStop(net.going, state)) {
        if (job.stop) job.stop.abort();
    }
    const held = holdsPools(state);
    while (net.going.length < (held ? FETCH_AT_ONCE.held : FETCH_AT_ONCE.free)) {
        const i = nextDownload(net.waiting, held);
        if (i < 0) return;
        const [job] = net.waiting.splice(i, 1);
        net.going.push(job);
        job.stop = typeof AbortController === 'function' ? new AbortController() : null;
        download(job.url, job.stop && job.stop.signal).then((data) => {
            net.going = net.going.filter((j) => j !== job);
            if (job.stop && job.stop.signal.aborted) {
                net.waiting.push(job);
            } else {
                job.fill(data);
                if (!data && job.failed) job.failed();
            }
            pump();
        });
    }
}

// A clip let go before its download started (the word changed) leaves
// the queue, with no bytes.
function drop(url) {
    net.waiting = net.waiting.filter((job) => {
        if (job.url !== url) return true;
        job.fill(null);
        return false;
    });
}

// A clip (a record, with `extra`): its download asked for at `rank` (ask),
// and its decode once its bytes are in and the context exists (else on
// the first gesture, decodeAll).
function fetchClip(url, rank, failed = null, extra = {}) {
    const clip = { bytes: ask(url, rank, failed), buffer: null, decoding: false, ...extra };
    decodeClip(clip);
    return clip;
}

// One clip more of his line pool `pool`, at `rank`: a random one of its
// clips not asked for yet (newClip), if it has one; one whose download
// fails asks for another.
function moreLine(pool, rank = RANK.more) {
    const url = newClip(poolClips(listed, pool).map((file) => voiceUrl(file)), new Set(lineClips.keys()));
    if (url) lineClips.set(url, fetchClip(url, rank, () => moreLine(pool, rank), { pool }));
}

// Decode a clip of his voice once; one that fails to download or decode
// stays without a buffer (never ready: skipped).
function decodeClip(clip) {
    if (!ctx || clip.decoding) return;
    clip.decoding = true;
    clip.done = clip.bytes
        .then((data) => (data ? ctx.decodeAudioData(data) : null))
        .then((buf) => { if (buf) clip.buffer = buf; return !!buf; })
        .catch(() => false);
}

// Resolves true as soon as one clip of his shared-line pool `pool` is
// decoded, false when none can be (none listed or asked for yet, none
// decodes). For a
// moment the table marks `waitReady` (the greeting, human 2026-10-24).
function poolDecoded(pool) {
    const clips = poolClips(listed, pool).map((file) => lineClips.get(voiceUrl(file))).filter(Boolean);
    return new Promise((resolve) => {
        let left = clips.length;
        if (!left) resolve(false);
        for (const clip of clips) {
            const done = clip.buffer ? Promise.resolve(true) : (clip.done || Promise.resolve(false));
            done.then((ok) => {
                if (ok) resolve(true);
                else if (--left === 0) resolve(false);
            });
        }
    });
}

// The decoded buffer of a clip of his new voice, or null while not ready.
function bufferOf(url) {
    const clip = wordClips.get(url) || lineClips.get(url);
    return (clip && clip.buffer) || null;
}

// The manifest, fetched once, as the page goes idle (open; BACKLOG B-223,
// B-229): then the word showing, if any, gets its own clips, and one clip
// of each of his line pools is asked for (firstFetches). A missing or
// broken manifest counts as an empty one, with no console error (nothing
// more is fetched).
function loadManifest() {
    let got;
    try {
        got = fetch(MANIFEST_URL).then((r) => (r.ok ? r.json() : null));
    } catch (e) {
        got = Promise.resolve(null);
    }
    return got.catch(() => null).then((manifest) => {
        listed = listedClips(manifest);
        loadWord(state);
        for (const item of firstFetches(listed)) {
            if (!lineClips.has(item.url)) lineClips.set(item.url, fetchClip(item.url, RANK.first, () => moreLine(item.pool, RANK.first), { pool: item.pool }));
        }
    }).catch(() => {});
}

// The word now showing (BACKLOG B-223, B-224): its own clip (its `audio`),
// its Hebrew guess, its gags and the names of its letters are asked for
// now, as it starts, ahead of any pool clip (wordFetches, RANK.word), so
// they are ready at the TV's lock, at its check and when his letter
// lands; the clips of the word before are let go (and leave the queue if
// they have not started). On the boss screen (BACKLOG B-232), the boss's
// words' clips (bossFetches), which the robot reads. In a merge round
// (BACKLOG B-265) every card's, from its waiting turn on (mergeFetches).
// Elsewhere, none.
function loadWord(s) {
    const { current } = s;
    const merge = s.screen === 'play' && current && current.merge;
    const onWord = s.screen === 'play' && current && current.word;
    const onBoss = s.screen === 'boss' && s.boss;
    const want = merge ? mergeFetches(listed, s.words)
        : onWord ? wordFetches(listed, wordTheme(s), current.word, current.audio, { hebrew: !current.sort }) : onBoss ? bossFetches(s.boss) : [];
    for (const url of [...wordClips.keys()]) {
        if (want.includes(url)) continue;
        wordClips.delete(url);
        drop(url);
    }
    for (const url of want) {
        if (!wordClips.has(url)) wordClips.set(url, fetchClip(url, RANK.word));
    }
}

// Wait for the first gesture, and for the page to go idle before any clip
// downloads (BACKLOG B-229: afterIdle, open). Nothing plays and no
// AudioContext exists yet, so loading the page raises no autoplay-policy
// warning.
export function init() {
    for (const type of UNLOCK_EVENTS) document.addEventListener(type, unlock, true);
    // the music holds while the page is hidden (BACKLOG B-245)
    document.addEventListener('visibilitychange', () => tuneMusic(state));
    afterIdle(open);
}

// The page is idle (BACKLOG B-229): the downloads may start, his new
// voice's manifest first (loadManifest).
function open() {
    if (net.open) return;
    net.open = true;
    loadManifest();
    pump();
}

// The silent loop's element (keepAlive), or null where it cannot be made.
function silentLoop() {
    try {
        const el = new Audio(URL.createObjectURL(new Blob([silentWav()], { type: 'audio/wav' })));
        el.loop = true;
        return el;
    } catch (e) {
        return null;
    }
}

// The silent loop plays, unless muted or already playing; a play the
// browser refuses is tried again on the next gesture.
function keepAwake() {
    if (!keepAlive || !keepAlive.paused || state.muted) return;
    try {
        const p = keepAlive.play();
        if (p && p.catch) p.catch(() => {});
    } catch (e) {
        // the next gesture tries again
    }
}

// Every gesture (capture phase, so a drop's own pointerup comes first):
// the first one makes the context and decodes the clips, asks to play like
// a media app and makes the silent loop (B-227: the iPhone's silent switch
// then mutes none of it); any one finds the silent loop playing (unless
// muted); any one finding the context not running (not yet started, or
// suspended / interrupted after the phone switched apps) resumes it and
// plays one silent sample, which is what really opens the output on iOS.
function unlock() {
    if (!ctx) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) return;            // no Web Audio: the game stays silent, no error
        try {
            ctx = new AC();
        } catch (e) {
            return;
        }
        try {
            analyser = ctx.createAnalyser();
            analyser.fftSize = ANALYSER.fftSize;
            analyser.connect(ctx.destination);
        } catch (e) {
            analyser = null;        // no analyser: his voice goes straight out, he just does not show it
        }
        decodeAll();
        // iOS 17+: play like a media app, heard with the silent switch on.
        // Older iOS and other browsers lack it; the silent loop covers them.
        try {
            if (globalThis.navigator && navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch (e) {
            // nothing to do
        }
        keepAlive = silentLoop();
        // the music starts with the first gesture, fading in (BACKLOG B-245)
        tuneMusic(state);
    }
    keepAwake();
    if (ctx.state === 'running') return;
    try {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
    } catch (e) {
        // the next gesture tries again
    }
}

// The clips asked for before the context existed decode now, each record
// once (decodeAudioData takes over the bytes it is given; a file two
// pools name has one record). An undecodable clip is left out of its pool.
function decodeAll() {
    for (const clip of [...lineClips.values(), ...wordClips.values()]) decodeClip(clip);
}

// A source leaves `live`: one of his voice notes when he went quiet
// (`hushedAt`, B-226), whether it ended or was cut.
function gone(entry) {
    if (!live.delete(entry)) return false;
    if (CHANNEL[entry.kind] === 'voice') hushedAt = performance.now();
    return true;
}

function stopSource(entry) {
    gone(entry);
    try {
        entry.src.stop();
    } catch (e) {
        // already ended
    }
}

// Cut the robot's voice (every playing clip of the voice pools).
function stopVoice() {
    for (const entry of [...live]) {
        if (CHANNEL[entry.kind] === 'voice') stopSource(entry);
    }
}

// Whether he is saying the word now (BACKLOG B-223, speak).
function saying() {
    return [...live].some((entry) => entry.kind === 'word');
}

// Whether a clip of his voice is playing, or due (BACKLOG B-224).
function talking() {
    return [...live].some((entry) => CHANNEL[entry.kind] === 'voice');
}

// Seconds his voice has been quiet (BACKLOG B-226, character.js saysLine):
// 0 while a clip of his plays or is due; Infinity before he ever spoke.
function quietFor() {
    return talking() ? 0 : (performance.now() - hushedAt) / 1000;
}

// Start `buffer` as a clip of `kind`, `wait` s from now (0: now): his
// voice (CHANNEL) through the analyser, an effect straight out. `then`
// runs when the clip has played to its end, never when it was stopped
// (stopSource takes it out of `live` first; a clip still due is stopped
// before it starts).
function start(buffer, kind, then = null, wait = 0) {
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(CHANNEL[kind] === 'voice' && analyser ? analyser : ctx.destination);
        const entry = { src, kind };
        // when it sounds, for the music's duck (BACKLOG B-245)
        entry.at = (ctx.currentTime || 0) + Math.max(0, wait);
        entry.end = entry.at + (buffer.duration || 0);
        live.add(entry);
        src.onended = () => {
            if (gone(entry) && then) then();
        };
        src.start(wait > 0 ? ctx.currentTime + wait : 0);
        if (CHANNEL[kind] === 'voice') musicDuck();
    } catch (e) {
        // stay silent, no console error
    }
}

// Say `items` (voiceChain: his new voice's clips) one after the other,
// each when the one before has played to its end, and one with `at` no
// sooner than `at` s after `t0` (the context's time at the state change).
// A clip no longer decoded is skipped. Nothing more once muted or while
// the speaker's word plays: the rest is dropped. A clip of his line pools
// that starts has its pool ask for one more (BACKLOG B-229).
function chain(items, t0) {
    if (!items.length || state.muted || state.speaking || !ctx) return;
    const [item, ...rest] = items;
    const wait = item.at ? Math.max(0, t0 + item.at - (ctx.currentTime || 0)) : 0;
    const next = () => chain(rest, t0);
    const then = rest.length ? next : null;
    const buf = bufferOf(item.url);
    if (!buf) {
        next();
        return;
    }
    start(buf, item.kind, then, wait);
    const clip = lineClips.get(item.url);
    if (clip && clip.pool) moreLine(clip.pool);
}

// His voice on a state change (BACKLOG B-223, B-224): `items` said one
// after the other (chain), cutting the clip of his voice playing; but
// `ifQuiet` (a moment that comes on its own, MOMENTS[moment].ifQuiet) never
// cuts one: while a clip of his plays or is due, they are dropped. Nothing
// over the speaker's word (`state.speaking`) or the word he says; muted or
// before the first gesture, nothing. A line that cannot play now is
// dropped, never queued.
function voice(items, ifQuiet = false) {
    if (!items.length || state.muted || !ctx || state.speaking || saying()) return;
    if (ifQuiet && talking()) return;
    stopVoice();
    chain(items, ctx.currentTime || 0);
}

// The clips of his new voice for the word in state `s`, as URLs (sayPlan's
// `clips`), with the name of `letter` when there is one.
function clipsFor(s, letter = null) {
    const { current } = s;
    const urls = (files) => files.map((file) => voiceUrl(file));
    const name = letter && letterClip(listed, letter);
    // (a merge turn's `pair`, BACKLOG B-265: the other word its join
    // answered, said after the TV's word)
    const pair = current && current.merge && current.pair ? ((s.data && s.data[current.pair]) || {}).audio || null : null;
    return {
        word: (current && current.audio) || null,
        ...(pair ? { pair } : {}),
        gags: urls(gagClips(listed, wordTheme(s), current && current.word)),
        hebrew: urls(hebrewClips(listed, wordTheme(s), current && current.word)),
        pools: Object.fromEntries(linePools().map((pool) => [pool, urls(poolClips(listed, pool))])),
        letter: name ? voiceUrl(name) : null,
    };
}

// Prefers-reduced-motion, for when a boost's moment starts (waitFor).
function reducedMotion() {
    try {
        return !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
        return false;
    }
}

// What he says on the moments of one state change (`moments`, from
// snapshot `prev` to `now`, read from state `s`): per moment its plan
// (sayPlan, from the clips decoded now: a clip not ready is skipped, never
// waited for): its effect at once (the round end's fanfare, B-230; the
// lab's clack and dud latch, B-246, labCue; the win's chime and a word's
// own win's sounds are not here: picture.js starts them with the TV's win,
// winSound, B-228); his voice, the word (B-223), his line, and the name of
// the letter he placed (B-224), one after the other, each moment's no sooner
// than the moment starts in his script (waitFor: a boost's when its letter
// lands, a correct check's when the TV's win ends, B-227; fanfareWait: the
// round end's when its fanfare ends, B-230; startsOf: the second miss's
// letter when his peek is over, the key line after the end line). The
// picture's line is the one of his look (picksFor), the round end's by its
// stars, a boost's by its kind. Whether each moment says its line
// (BACKLOG B-226): character.js saysLine, its tier and chance, and the
// quiet gap, from how long his voice has been quiet as the change comes
// (quietFor); one it drops plays only its effect (and the lines it always
// says).
function speak(moments, s, prev, now) {
    const picks = picksFor(moments, now, prev);
    const ready = (url) => !!bufferOf(url);
    const word = s.current && s.current.word;
    const quiet = quietFor();
    const plans = moments.map((m) => sayPlan(m, clipsFor(s, letterGiven(m, prev, now, word)), ready, Math.random,
        { variant: picks[m], stars: now.stars, boostKind: now.boostKind, gift: now.gift }, saysLine(m, now, quiet, Math.random)));
    for (const p of plans) {
        if (p.fx === 'fanfare') fanfare();
        else if (p.fx) labSound([labCue(p.fx)].filter(Boolean));
    }
    const wait = waitFor(moments, prev, now, reducedMotion()) + fanfareWait(moments);
    const starts = startsOf(moments, picks).map((t) => wait + t);
    voice(voiceChain(plans, starts), moments.every((m) => MOMENTS[m].ifQuiet));
}

// His whisper as he peeks over the edge while sunk (BACKLOG B-224):
// character.js tells main.js, which calls this. A random ready clip of
// PEEK.lines, only while he is quiet (PEEK.ifQuiet), and rarely (B-226:
// saysLine for CHATTER's `peek`, its chance and the quiet gap); none:
// nothing.
export function peekLine() {
    if (state.screen !== 'play') return;
    if (!saysLine('peek', snapshot(state), quietFor(), Math.random)) return;
    const line = pickLine(PEEK.lines, clipsFor(state), (url) => !!bufferOf(url));
    if (line) voice([{ url: line, kind: 'line' }], !!PEEK.ifQuiet);
}

// The TV's hiss with its channel click, `ms` long (BACKLOG B-214): tv.js
// calls it as a tune-in starts. Noise made here, filtered and shaped
// (HISS, hissEnvelope); an effect, so it may overlap anything. Muted or
// before the first gesture: nothing. Kept with the playing sources, so
// the mute stops it.
export function hiss(ms) {
    if (state.muted || !ctx) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const len = Math.ceil(ctx.sampleRate * (ms / 1000 + HISS.tail));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        HISS.click.forEach((v, i) => { data[i] = v; });
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = HISS.highpass;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = HISS.lowpass;
        const gain = ctx.createGain();
        const t = ctx.currentTime;
        for (const [how, value, at] of hissEnvelope(ms)) {
            if (how === 'set') gain.gain.setValueAtTime(value, t + at);
            else gain.gain.exponentialRampToValueAtTime(value, t + at);
        }
        src.connect(hp);
        hp.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);
        const entry = { src, kind: 'hiss' };
        live.add(entry);
        src.onended = () => live.delete(entry);
        src.start(t);
        src.stop(t + ms / 1000 + HISS.stop);
    } catch (e) {
        // no hiss here; the picture still tunes in
    }
}

// The win's chime (BACKLOG B-227): two notes made here (CHIME,
// chimeEnvelope), straight out, from context time `when` (now unless
// given: a word's own win's peak, B-228); an effect, so it may overlap
// anything. Muted or before the first gesture: nothing. Kept with the
// playing sources, so the mute stops it.
function chime(when = null) {
    if (state.muted || !ctx) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t = when === null ? ctx.currentTime : when;
        for (const note of CHIME.notes) {
            const osc = ctx.createOscillator();
            osc.type = CHIME.type;
            osc.frequency.setValueAtTime(note.f, t + note.at);
            const gain = ctx.createGain();
            for (const [how, value, at] of chimeEnvelope(note)) {
                if (how === 'set') gain.gain.setValueAtTime(value, t + at);
                else gain.gain.exponentialRampToValueAtTime(value, t + at);
            }
            osc.connect(gain);
            gain.connect(ctx.destination);
            const entry = { src: osc, kind: 'chime' };
            live.add(entry);
            osc.onended = () => live.delete(entry);
            osc.start(t + note.at);
            osc.stop(t + note.at + note.dur + CHIME.stop);
        }
    } catch (e) {
        // no chime here; the win still plays
    }
}

// The round end's fanfare (BACKLOG B-230): three notes made here
// (FANFARE, fanfareEnvelope), straight out, from now; an effect, played as
// the round-end screen shows, his end line due when it ends (speak,
// fanfareWait). Muted or before the first gesture: nothing. Kept with the
// playing sources, so the mute stops it.
function fanfare() {
    if (state.muted || !ctx) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t = ctx.currentTime || 0;
        for (const note of FANFARE.notes) {
            const osc = ctx.createOscillator();
            osc.type = FANFARE.type;
            osc.frequency.setValueAtTime(note.f, t + note.at);
            const gain = ctx.createGain();
            for (const [how, value, at] of fanfareEnvelope(note)) {
                if (how === 'set') gain.gain.setValueAtTime(value, t + at);
                else gain.gain.exponentialRampToValueAtTime(value, t + at);
            }
            osc.connect(gain);
            gain.connect(ctx.destination);
            const entry = { src: osc, kind: 'fanfare' };
            live.add(entry);
            osc.onended = () => live.delete(entry);
            osc.start(t + note.at);
            osc.stop(t + note.at + note.dur + FANFARE.stop);
        }
    } catch (e) {
        // no fanfare here; the round end still shows, his line still waits for its length
    }
}

// The sounds of the TV's win as it starts (BACKLOG B-228): picture.js
// calls it (main.js hands it over) with the win it plays, a word's own
// (wins.js wordWin) or null for the shared one. Its schedule (winSounds)
// from SFX_LEAD s on for a word's own win (the reference's t0), at once
// for the shared one: each of the word's `sfx` made in code (SFX, through
// one gain of SFX_GAIN), the chime (B-227) at the win's peak. Effects:
// they may overlap anything, each source is kept with the playing ones so
// the mute stops them. Muted or before the first gesture: nothing. They
// play under reduced motion too.
export function winSound(win) {
    if (state.muted || !ctx) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = (ctx.currentTime || 0) + (win ? SFX_LEAD : 0);
        let kit = null;
        for (const [name, at, ...args] of winSounds(win)) {
            if (name === 'chime') {
                chime(t0 + at);
                continue;
            }
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = SFX_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepSfx);
            }
            SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sounds here; the win still plays
    }
}

// Each source of a word's own win's sounds joins the playing ones (`live`)
// until it ends, so the mute stops it.
function keepSfx(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'sfx' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// --- The boss (BACKLOG B-232) ---

// Each source of the boss's sounds joins the playing ones as 'boss', so
// the mute stops it, and so does leaving the boss or a new one (stopBoss).
function keepBoss(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'boss' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// Play `schedule` ([[name, at s, ...args]], bossSounds) from now: each of
// BOSS_SFX at its time through one gain of SFX_GAIN, the chime (CHIME) at
// its. Effects: they may overlap anything. Muted or before the first
// gesture: nothing.
function bossPlay(schedule) {
    if (state.muted || !ctx || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (name === 'chime') {
                chime(t0 + at);
                continue;
            }
            if (!BOSS_SFX[name]) continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = SFX_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepBoss);
            }
            BOSS_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the boss still plays
    }
}

// His ticking as he walks (bossview.js calls it at his pace), on the boss
// screen only; in the fuse bar's last seconds (`hurry`, boss.js isHurry;
// BACKLOG B-247) faster, and the fuse's louder tick.
export function bossTick(hurry = false) {
    if (state.screen !== 'boss') return;
    bossPlay([[hurry ? 'fuseTick' : 'tick', 0]]);
}

// --- The screw puzzle (BACKLOG B-236, B-248) ---

// Each source of the screw puzzle's sounds joins the playing ones as
// 'screw' until it ends, so the mute stops it.
function keepScrew(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'screw' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The screw puzzle's sounds of one transition (screwfx.js calls it as its
// motion starts): `schedule` ([[name, at s from now, ...args]], screwfx.js
// fxPlan's `sounds`), each of SCREW_SFX at its time through one gain of
// SCREW_GAIN. Effects: they may overlap anything. Muted or before the
// first gesture: nothing.
export function screwSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(SCREW_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = SCREW_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepScrew);
            }
            SCREW_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the puzzle still plays
    }
}

// --- A new game's crate (BACKLOG B-237) ---

// Each source of the crate's sounds joins the playing ones as 'crate'
// until it ends, so the mute stops it, and so does a tap that skips it.
function keepCrate(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'crate' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The crate's sounds (crate.js calls it as its moment starts): `schedule`
// ([[name, at s from now]], crate.js crateSounds), each of CRATE_SFX at its
// time through one gain of CRATE_GAIN. Effects: they may overlap anything.
// Muted or before the first gesture: nothing.
export function crateSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at] of schedule) {
            if (!hasOwn(CRATE_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = CRATE_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepCrate);
            }
            CRATE_SFX[name](kit, t0 + at);
        }
    } catch (e) {
        // no sound here; the moment still plays
    }
}

// The crate's sounds still playing or due stop (a tap skipped its moment).
export function stopCrateSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'crate') stopSource(entry);
    }
}

// --- The runner (BACKLOG B-240) ---

// Each source of the runner's sounds joins the playing ones as 'runner'
// until it ends, so the mute stops it.
function keepRunner(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'runner' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The runner's sounds of one transition (runnerfx.js calls it as its
// motion starts): `schedule` ([[name, at s from now, ...args]], runnerfx.js
// fxPlan's `sounds`), each of RUNNER_SFX at its time through one gain of
// RUNNER_GAIN. Effects: they may overlap anything. Muted or before the
// first gesture: nothing (the motion shows every outcome without them).
export function runnerSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(RUNNER_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = RUNNER_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepRunner);
            }
            RUNNER_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the runner still plays
    }
}

// --- The sorting bins (BACKLOG B-258) ---

// Each source of the sorting bins' sounds joins the playing ones as 'sort'
// until it ends, so the mute stops it, and so does leaving the word.
function keepSort(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'sort' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The sorting bins' sounds of one transition (sortfx.js calls it as its
// motion starts, and mergefx.js, BACKLOG B-266): `schedule` ([[name, at s
// from now, ...args]], sortfx.js or mergefx.js fxPlan's `sounds`), each of SORT_SFX at its time through one gain of
// SORT_GAIN. Effects: they may overlap anything. Muted or before the first
// gesture: nothing (the motion shows every outcome without them).
export function sortSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(SORT_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = SORT_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepSort);
            }
            SORT_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the bins still play
    }
}

// The sorting bins' sounds still playing or due stop (the word or the round
// left: a drop's thunk due after a new card would be out of place; merge
// sorting's on a new round or the round left, BACKLOG B-266).
export function stopSortSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'sort') stopSource(entry);
    }
}

// --- A stage cleared (BACKLOG B-244) ---

// Each source of the stage-cleared moment's sounds joins the playing ones
// as 'stage' until it ends, so the mute stops it, and so does leaving the
// round end.
function keepStage(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'stage' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The stage-cleared moment's sounds (celebrate.js calls it as the round
// end of a round that cleared its stage shows): `schedule` ([[name, at s
// from now]], celebrate.js stageSounds: the power-up as the bulb flares,
// the cackle as the thief pops up), each of STAGE_SFX at its time through
// one gain of SFX_GAIN. Effects: they may overlap anything (the fanfare,
// his line). Muted or before the first gesture: nothing.
export function stageSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at] of schedule) {
            if (!hasOwn(STAGE_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = SFX_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepStage);
            }
            STAGE_SFX[name](kit, t0 + at);
        }
    } catch (e) {
        // no sound here; the moment still plays
    }
}

// The stage-cleared moment's sounds still playing or due stop (the kid
// left the round end before they played).
export function stopStageSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'stage') stopSource(entry);
    }
}

// --- The part going into its machine (BACKLOG B-249) ---

// Each source of the machine's sounds joins the playing ones as 'machine'
// until it ends, so the mute stops it, and so does a tap that skips the
// moment or leaving the boss.
function keepMachine(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'machine' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// The machine's sounds (machinefx.js calls it as the boss's win card
// shows): `schedule` ([[name, at s from now, ...args]], machine.js
// machineSounds: the clunk as the part clicks in, the power-on of a whole
// machine), each of MACHINE_SFX at its time through one gain of
// MACHINE_GAIN. Effects: they may overlap anything. Muted or before the
// first gesture: nothing.
export function machineSound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(MACHINE_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = MACHINE_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keepMachine);
            }
            MACHINE_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the moment still plays
    }
}

// The machine's sounds still playing or due stop (a tap skipped the
// moment, or the boss was left).
export function stopMachineSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'machine') stopSource(entry);
    }
}

// --- The lab's own sounds (BACKLOG B-246) ---

// Play `schedule` ([[name, at s from now, ...args]]) of LAB_SFX, each at
// its time through one gain of LAB_GAIN, every source joining the playing
// ones as `kind` until it ends, so the mute stops it: 'lab' (the clack, the
// latch, the fizzle), 'cogs' (the clinks, which stop when the word is
// left, stopCogSound) or 'shop' (the lab screen's, BACKLOG B-253, which
// stop when the lab is left, stopShopSound). Effects: they may overlap anything, his voice too,
// and cut nothing. Muted or before the first gesture: nothing. They play
// under reduced motion too.
function labPlay(schedule, kind) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        const keep = (...sources) => {
            for (const src of sources) {
                const entry = { src, kind };
                live.add(entry);
                src.onended = () => live.delete(entry);
            }
        };
        let kit = null;
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(LAB_SFX, name) || typeof at !== 'number') continue;
            if (!kit) {
                const out = ctx.createGain();
                out.gain.value = LAB_GAIN;
                out.connect(ctx.destination);
                kit = sfxKit(ctx, out, keep);
            }
            LAB_SFX[name](kit, t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the game plays on
    }
}

// The lab's sounds of a state change (renderSound, speak): the clack and
// the dud latch of its moments (labCue), the fizzle of a bulb gone off.
function labSound(schedule) {
    labPlay(schedule, 'lab');
}

// The clinks of the cogs that fly into the gear counter on a correct word
// (celebrate.js calls it as the word is checked, with cogSounds: one as
// each cog lands, its digit flipping; at the same times under reduced
// motion, where the count just changes).
export function cogSound(schedule) {
    labPlay(schedule, 'cogs');
}

// The clinks still due stop (the word left before its cogs landed:
// celebrate.js settleGears drops the cogs).
export function stopCogSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'cogs') stopSource(entry);
    }
}

// The lab screen's shop (BACKLOG B-253; labview.js calls it with its
// plan's `sounds`, planOf, as a tap buys, puts up or takes down a
// decoration, or finds too few gears): the bell, the clack as a
// decoration lands in its spot, the whoosh as one comes down, the dud
// latch; each at its time, kept in `live` as 'shop' so the mute stops it.
// They play under reduced motion too.
export function shopSound(schedule) {
    labPlay(schedule, 'shop');
}

// The shop's sounds still due stop (the lab left, or a new tap settling
// the motion before: labview.js settle).
export function stopShopSound() {
    for (const entry of [...live]) {
        if (entry.kind === 'shop') stopSource(entry);
    }
}

// --- The day's box (BACKLOG B-254) ---

// The day's box's sounds (daybox.js calls it with knockSounds() on a tap
// on a box not ready yet, and with daySounds(gift, n) as its opening
// starts): `schedule` ([[name, at s from now, ...args]]), each of DAY_SFX
// at its time, through one gain of SFX_GAIN (the clink through one of
// LAB_GAIN, DAY_LAB); every source kept in `live` as 'day', so the mute
// stops it, and so does a tap that skips the opening or leaving the theme
// screen (stopDaySound). They play under reduced motion too. Muted or
// before the first gesture: nothing.
export function daySound(schedule) {
    if (state.muted || !ctx || !Array.isArray(schedule) || !schedule.length) return;
    try {
        if (ctx.state !== 'running') {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime || 0;
        const keep = (...sources) => {
            for (const src of sources) {
                const entry = { src, kind: 'day' };
                live.add(entry);
                src.onended = () => live.delete(entry);
            }
        };
        const kits = {};
        const kitOf = (gain) => {
            if (!kits[gain]) {
                const out = ctx.createGain();
                out.gain.value = gain;
                out.connect(ctx.destination);
                kits[gain] = sfxKit(ctx, out, keep);
            }
            return kits[gain];
        };
        for (const [name, at, ...args] of schedule) {
            if (!hasOwn(DAY_SFX, name) || typeof at !== 'number') continue;
            DAY_SFX[name](kitOf(DAY_LAB.includes(name) ? LAB_GAIN : SFX_GAIN), t0 + at, ...args);
        }
    } catch (e) {
        // no sound here; the box still opens
    }
}

// The day's box's sounds still playing or due stop (a tap skipped its
// opening, or the theme screen was left).
export function stopDaySound() {
    for (const entry of [...live]) {
        if (entry.kind === 'day') stopSource(entry);
    }
}

// --- The music (BACKLOG B-245) ---

// The music's engine: audio engine handles, not game state (CLAUDE.md
// "audio.js"); no other module reads them and nothing decides game logic
// from them (whether it should play is state: the screen, state.music,
// state.muted). `out` is its one gain (its level: MUSIC by screen, and the
// fades), `duck` the duck under his voice and the word, `parts` a gain per
// part into the duck, `noise` the brushes' noise (made once); `timer` the
// scheduler's interval while it plays and `stopping` the timeout that
// stops it once a fade to silence has played; `t0` the context time of
// its own time's 0 and `next` how far (its own time) its notes are
// queued; `level` the level it plays at or fades to (0: stopped or
// stopping), `ducked` the duck it is at or going to; `voice` the
// theremin's voice sounding now; `held` where it starts again (a bar's
// start); `started` whether it has started since the page loaded (its
// first start fades in over MUSIC.fadeIn); `broken`, a context that could
// not make it (no music then, no error). Its sources are kept in `live`
// as 'music', so the mute stops them.
const music = {
    out: null, duck: null, parts: null, noise: null,
    timer: null, stopping: null, t0: 0, next: 0,
    level: 0, ducked: 1, voice: null, held: 0, started: false, broken: false,
};

// Each source of the music joins the playing ones as 'music' until it
// ends, so the mute stops it, and so does the music stopping.
function keepMusic(...sources) {
    for (const src of sources) {
        const entry = { src, kind: 'music' };
        live.add(entry);
        src.onended = () => live.delete(entry);
    }
}

// `param` goes from where it is now to `to` over `secs`, in a straight
// line (a fade or the duck; one taking over from one still going).
function glideTo(param, to, secs) {
    const now = ctx.currentTime || 0;
    const from = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(from, now);
    param.linearRampToValueAtTime(to, now + secs);
}

// The music's graph, made once: every part's gain into the duck, the
// duck into its one gain, that gain to the speakers (silent until a
// start fades it in). False where the context cannot make it.
function musicGraph() {
    if (music.out) return true;
    const out = ctx.createGain();
    out.gain.value = 0;
    const duck = ctx.createGain();
    duck.gain.value = 1;
    const parts = {};
    for (const part of Object.keys(MUSIC_PARTS)) {
        parts[part] = ctx.createGain();
        parts[part].gain.value = part === 'vibes' ? 1 - MUSIC_PARTS.vibes.depth : 1;
        parts[part].connect(duck);
    }
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    duck.connect(out);
    out.connect(ctx.destination);
    Object.assign(music, { out, duck, parts, noise });
    return true;
}

// A note of the score (musicEvents) at context time `t`, each part as
// MUSIC_PARTS says, into its part's gain.
function playNote(e, t) {
    const P = MUSIC_PARTS;
    if (e.part === 'vibes') {
        const v = P.vibes;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v.peak, t + v.attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + v.attack + v.decay);
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(e.f, t);
        const o4 = ctx.createOscillator();
        o4.type = 'sine';
        o4.frequency.setValueAtTime(e.f * v.partial, t);
        const g4 = ctx.createGain();
        g4.gain.value = v.partialGain;
        o.connect(g);
        o4.connect(g4);
        g4.connect(g);
        g.connect(music.parts.vibes);
        const end = t + v.attack + v.decay + 0.05;
        for (const src of [o, o4]) { src.start(t); src.stop(end); }
        keepMusic(o, o4);
    } else if (e.part === 'bass') {
        const b = P.bass;
        const o = ctx.createOscillator();
        o.type = b.type;
        o.frequency.setValueAtTime(e.f, t);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = b.lowpass;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(b.peak, t + b.attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + b.attack + b.decay);
        o.connect(lp);
        lp.connect(g);
        g.connect(music.parts.bass);
        o.start(t);
        o.stop(t + b.attack + b.decay + 0.05);
        keepMusic(o);
    } else if (e.part === 'brush') {
        const b = P.brush;
        const s = ctx.createBufferSource();
        s.buffer = music.noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = b.band;
        bp.Q.value = b.q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(b.peak, t + b.swell);
        g.gain.exponentialRampToValueAtTime(0.0001, t + b.swell + b.fall);
        s.connect(bp);
        bp.connect(g);
        g.connect(music.parts.brush);
        s.start(t, Math.random() * 0.5);
        s.stop(t + b.swell + b.fall + 0.05);
        keepMusic(s);
    } else if (e.part === 'theremin') {
        theremin(e, t);
    }
}

// The theremin's voice `v` is let go at context time `at`: its gain falls
// from its peak to silence over `release`, and it stops just after, so no
// voice of it is ever left sounding.
function letGo(v, at) {
    const T = MUSIC_PARTS.theremin;
    v.gain.gain.cancelScheduledValues(at);
    v.gain.gain.setValueAtTime(T.peak, at);
    v.gain.gain.linearRampToValueAtTime(0.0001, at + T.release);
    v.osc.stop(at + T.release + 0.05);
    v.lfo.stop(at + T.release + 0.05);
}

// A theremin note at context time `t`: the first of a phrase (or one with
// no voice sounding, the music started again mid-phrase) starts a voice,
// a sine with its vibrato swinging its pitch, rising over `attack`; the
// next ones glide its pitch from the note before over `glide`; after the
// last (`end`) it is let go over `release`. A voice still sounding when a
// new one starts (its last note was skipped, a page that stalled) is let
// go as the new one starts.
function theremin(e, t) {
    const T = MUSIC_PARTS.theremin;
    let v = music.voice;
    if (v && !e.glide) {
        letGo(v, t);
        v = music.voice = null;
    }
    if (!v || !e.glide) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(e.f, t);
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = T.vibrato;
        const depth = ctx.createGain();
        depth.gain.value = T.cents;
        lfo.connect(depth);
        depth.connect(osc.detune);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(T.peak, t + T.attack);
        osc.connect(gain);
        gain.connect(music.parts.theremin);
        osc.start(t);
        lfo.start(t);
        keepMusic(osc, lfo);
        v = music.voice = { osc, lfo, gain };
    } else {
        v.osc.frequency.setValueAtTime(e.from, t);
        v.osc.frequency.exponentialRampToValueAtTime(e.f, t + T.glide);
    }
    if (e.end) {
        letGo(v, t + e.dur);
        music.voice = null;
    }
}

// The duck follows his voice and the word (duckLevel): his clips in
// `live` (with the context times they start and end, start()) and
// state.speaking (the speaker's word); a change glides the duck there,
// down in MUSIC.duckDown, back up in MUSIC.duckUp.
function musicDuck() {
    if (!music.duck || !music.timer) return;
    const voices = [...live].filter((entry) => CHANNEL[entry.kind] === 'voice' && typeof entry.at === 'number');
    const to = duckLevel(voices, ctx.currentTime || 0, state.speaking);
    if (to === music.ducked) return;
    glideTo(music.duck.gain, to, duckSecs(music.ducked, to));
    music.ducked = to;
}

// The scheduler, every MUSIC.tickMs while the music plays: the notes from
// where it has queued to MUSIC.ahead s past now (its own time, from the
// context's clock, so it never drifts), at their times (start(when)), so
// there is never a gap; notes further behind than MUSIC.late (a page that
// stalled) are skipped. A stall that skipped the theremin's last note
// (`end`) lets its voice go now, or it would drone on. Then the duck.
function musicTick() {
    if (!ctx || !music.timer) return;
    try {
        const now = (ctx.currentTime || 0) - music.t0;
        const from = Math.max(music.next, now - MUSIC.late);
        const to = now + MUSIC.ahead;
        if (music.voice && from > music.next
            && musicEvents(music.next, from).some((e) => e.part === 'theremin' && e.end)) {
            letGo(music.voice, ctx.currentTime || 0);
            music.voice = null;
        }
        if (to > from) {
            for (const e of musicEvents(from, to)) playNote(e, music.t0 + e.at);
            music.next = to;
        }
        musicDuck();
    } catch (e) {
        // a note that cannot play is skipped; the loop goes on
    }
}

// The music starts, from where it was held (a bar's start), its one gain
// fading from silence to `level` over `secs`, the vibes' tremolo running,
// the scheduler queuing.
function musicStart(level, secs) {
    if (!musicGraph()) return;
    const now = ctx.currentTime || 0;
    music.duck.gain.cancelScheduledValues(now);
    music.duck.gain.setValueAtTime(1, now);
    music.out.gain.cancelScheduledValues(now);
    music.out.gain.setValueAtTime(0, now);
    music.out.gain.linearRampToValueAtTime(level, now + secs);
    const v = MUSIC_PARTS.vibes;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = v.tremolo;
    const depth = ctx.createGain();
    depth.gain.value = v.depth;
    lfo.connect(depth);
    depth.connect(music.parts.vibes.gain);
    lfo.start(now);
    keepMusic(lfo);
    music.t0 = now + 0.05 - music.held;
    music.next = music.held;
    music.voice = null;
    music.ducked = 1;
    music.level = level;
    music.started = true;
    music.timer = setInterval(musicTick, MUSIC.tickMs);
    musicTick();
}

// The music stops at once: the scheduler, every source of it; it starts
// again from the start of the bar it was in (musicResume; where it was
// held, if it stops before it got there).
function musicStop() {
    clearInterval(music.timer);
    clearTimeout(music.stopping);
    music.timer = null;
    music.stopping = null;
    music.held = musicResume(Math.max(music.held, (ctx.currentTime || 0) - music.t0));
    for (const entry of [...live]) {
        if (entry.kind === 'music') stopSource(entry);
    }
    music.voice = null;
    music.level = 0;
    if (music.out) {
        const now = ctx.currentTime || 0;
        music.out.gain.cancelScheduledValues(now);
        music.out.gain.setValueAtTime(0, now);
    }
}

// The music follows state `s` (renderSound, the first gesture, the page
// hidden or shown again): its level is musicLevel of the screen, the
// toggle and the mute, and 0 while the page is hidden. A start fades in
// (musicFadeIn: over MUSIC.fadeIn the first time, after the first
// gesture; never before it, as there is no context); a change of level
// fades over MUSIC.fade; to 0 it fades out and then stops, or at once when
// muted or hidden (it holds: it starts again from that bar). Before the
// first gesture, nothing.
function tuneMusic(s) {
    if (!ctx || music.broken) return;
    const hidden = !!(globalThis.document && globalThis.document.hidden);
    const level = hidden ? 0 : musicLevel(s.screen, s.music, s.muted);
    const cut = !!s.muted || hidden;
    try {
        if (level === 0) {
            if (music.timer && cut) musicStop();
            else if (music.timer && music.level !== 0) {
                glideTo(music.out.gain, 0, MUSIC.fade);
                music.level = 0;
                music.stopping = setTimeout(musicStop, MUSIC.fade * 1000);
            }
        } else if (!music.timer) {
            musicStart(level, musicFadeIn(!music.started));
        } else if (level !== music.level) {
            clearTimeout(music.stopping);
            music.stopping = null;
            glideTo(music.out.gain, level, MUSIC.fade);
            music.level = level;
        }
        musicDuck();
    } catch (e) {
        // no music here (a context that cannot make it); the game plays on
        music.broken = true;
    }
}

// The boss's sounds still playing or due stop (leaving the boss, a new
// one).
function stopBoss() {
    for (const entry of [...live]) {
        if (entry.kind === 'boss') stopSource(entry);
    }
}

// The word the robot reads on a boss beat (`say`: { word, audio, at }):
// the word's own clip as his voice (he talks with it), `at` s into the
// beat, cutting his voice; skipped when its clip is not decoded yet (never
// waited for), while the speaker's word plays, muted or before the first
// gesture. A fake is never read (main.js never gives one a `say` of its
// own spelling: a fake caught says its real word).
function bossSay(say) {
    if (!say || !say.audio || state.muted || !ctx || state.speaking) return;
    const buf = bufferOf(say.audio);
    if (!buf) return;
    stopVoice();
    start(buf, 'word', null, say.at || 0);
}

// This frame's samples of the robot's voice (bytes, 128 = silence), or
// null while none of his clips plays (also while muted: nothing plays).
// main.js passes it to character.js renderTalk every frame; the array is
// refilled on each call. The word he says on a correct check (B-223) is
// his voice; the speaker's word is not and does not pass the analyser
// (see speakWord).
export function voiceWave() {
    if (!analyser) return null;
    let talking = false;
    for (const entry of live) {
        if (CHANNEL[entry.kind] === 'voice') talking = true;
    }
    if (!talking) return null;
    analyser.getByteTimeDomainData(wave);
    return wave;
}

// Play the word clip at `url`; `onEnd` runs once when it ends or fails to
// play (missing file, decode error, playback refused), or at once when
// muted. The word cuts the robot's voice (also whatever he is saying: on
// a correct check, B-223, the word starts again from the speaker, and his
// line after it is dropped, as is anything still to come of what he was
// saying, B-224). A clip stopped by stopWord() or
// replaced by a new speakWord() never calls its `onEnd`: whoever stopped
// it has already moved on. The target word is never cut by another clip;
// a new tap on the speaker starts it again from the beginning.
export function speakWord(url, onEnd) {
    stopWord();
    if (state.muted) {
        onEnd();
        return;
    }
    stopVoice();
    let el;
    try {
        el = new Audio(url);
    } catch (e) {
        onEnd();
        return;
    }
    wordClip = el;
    const done = () => {
        if (wordClip !== el) return;
        wordClip = null;
        onEnd();
    };
    el.addEventListener('ended', done);
    el.addEventListener('error', done);
    const p = el.play();
    if (p && p.catch) p.catch(done);
}

// Stop the word clip if one is playing (the word changed or the screen
// left the play screen).
export function stopWord() {
    if (!wordClip) return;
    const el = wordClip;
    wordClip = null;
    el.pause();
}

// Everything stops: the word, every clip of his voice and the made
// sounds, and the silent loop pauses (B-227).
function silence() {
    stopWord();
    [...live].forEach(stopSource);
    if (keepAlive && !keepAlive.paused) keepAlive.pause();
}

// Memo of the last state heard (CLAUDE.md "Subscribers may keep a memo"):
// its robot snapshot, to tell a moment from a re-render, whether it was
// muted, and the boss (BACKLOG B-232) run and beat it heard (null off the
// boss screen). Overwritten on every setState; never read by another
// module.
let last = { snap: NONE, muted: false, boss: null };

// State subscriber: says what each state change's moments call for
// (character.js's table; speak), on every screen (the round end's fanfare
// and line too). A new word (or none: the round end, the back arrow) stops
// his voice, whatever he was saying of the last one (B-223, B-224), also a
// clip still due (start(when): the word he says after the TV's win, his
// line after it), so nothing of the last word is heard over the round end
// (B-230), and loads its own clips (loadWord), muted or not. The
// downloads waiting go on
// once a round has started and the new word's picture has locked
// (BACKLOG B-229, pump: holdsPools). On mute everything playing
// stops and the silent loop pauses; while muted nothing plays; on unmute
// the silent loop plays again (B-227). The music (BACKLOG B-245) follows
// the screen, its toggle and the mute on every state change, and its duck
// the word (state.speaking). A bulb that went off (BACKLOG B-246, bulbOut)
// fizzles, whatever the moments.
export function renderSound(state) {
    const snap = snapshot(state);
    const prev = last;
    const boss = state.screen === 'boss' && state.boss ? { run: state.boss.run, seq: state.boss.beat.seq } : null;
    last = { snap, muted: state.muted, boss };
    const newBoss = !!boss && (!prev.boss || prev.boss.run !== boss.run);
    if (snap.key !== prev.snap.key || newBoss || (!boss && prev.boss)) {
        stopVoice();
        loadWord(state);
    }
    // a boss left or a new one: its sounds still playing or due stop
    if (prev.boss && (!boss || newBoss)) stopBoss();
    pump();
    // the music's level by screen, toggle and mute, and its duck (BACKLOG B-245)
    tuneMusic(state);
    if (state.muted) {
        if (!prev.muted) silence();
        return;
    }
    if (prev.muted) keepAwake();
    // a boss beat (BACKLOG B-232): its sounds and the word the robot reads
    if (boss && (newBoss || prev.boss.seq !== boss.seq)) {
        bossPlay(bossSounds(state.boss.beat, state.boss.cards.length));
        bossSay(state.boss.beat.say);
    }
    const moments = momentsFor(prev.snap, snap);
    // a bulb gone off (BACKLOG B-246): its fizzle, as feedback.js flickers it
    if (bulbOut(prev.snap, snap)) labSound([['fizzle', 0]]);
    if (!moments.length) return;
    // A moment the table marks `waitReady` (the greeting) comes with the
    // very tap that unlocks the sound, before his clips are decoded: it
    // waits for a clip of its pool (a few hundred ms; its pool's first clip
    // is the first asked for, B-229, and with none asked for yet, before
    // the page is idle, it says nothing), then says it if
    // the screen is still the same and the sound is on; never twice.
    const waiting = moments.find((m) => MOMENTS[m].waitReady && Array.isArray(MOMENTS[m].lines)
        && !MOMENTS[m].lines.some((pool) => poolClips(listed, pool).some((file) => !!bufferOf(voiceUrl(file)))));
    if (waiting) {
        Promise.all(MOMENTS[waiting].lines.map(poolDecoded)).then((ok) => {
            if (ok.some(Boolean) && state.screen === snap.screen && !state.muted) speak(moments, state, prev.snap, snap);
        });
        return;
    }
    speak(moments, state, prev.snap, snap);
}
