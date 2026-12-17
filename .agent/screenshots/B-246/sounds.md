# B-246: the lab's own sounds

Every sound below is an effect made in code in `static/js/audio.js` (`LAB_SFX`). Each one goes through a single gain of `LAB_GAIN` = 0.35, which is below `SFX_GAIN` = 0.55, straight to the speakers and never through his voice's analyser. Each source is kept in `live` (as `lab`, or `cogs` for the clinks), so the mute stops it. Muted, or before the first gesture, nothing plays. The sounds play under reduced motion too.

| sound | moment | recipe | schedule (s from the moment, stand-in context) |
|---|---|---|---|
| clack | A block goes into a slot. These are the swipe's moments: `blockPlaced`, `filledEarly`, `filled`, `tutorialPress` (`MOMENTS[m].sound = 'clack'`). It does not play for a block taken back to the bench or for the lever. | Low-passed noise knock, 25 ms at 1600 Hz. A sine thump falling from 170 to 110 Hz over 60 ms, peak 0.7. A 2.4 kHz sine tick, 40 ms, peak 0.05. Every frequency is multiplied by a pitch of 1 ± 0.04 drawn at random (`labPitch`). | noise 0, thump 0, tick 0 |
| fizzle | A bulb goes off: same word, fewer `lives` (`bulbOut`). It plays in every game (classic, screw, runner) and never when no bulb goes off (the tutorial word, a demo word's free miss). | Two sawtooths at 100 and 106 Hz through a band-pass (620 Hz, Q 1.2). The gain stutters in time with feedback.js's three flickers (`fizzleBursts`, read from motion.js `flicker`, 0.3 s, 3 flashes). Burst peaks are 0.5, 0.4 and 0.3. A band-passed crackle (3.2 kHz, 20 ms) marks each burst. | bursts at 0 (50 ms), 0.1 (50 ms) and 0.2 (100 ms, fading to 0.3); oscillators stop at 0.35 |
| latch | A boost the kid can't afford (`speakerLocked`, `lockedTaps` + 1). It plays with the gear counter's flicker and his `no-gears` line. | Two clicks, each a band-passed noise knock (1100 Hz, then 880 Hz; 18 ms) over a falling sine (240→150 Hz, then 192→120 Hz; 35 ms). The second click is lower. | click 0, click 0.06 |
| clink | Each cog lands in the gear counter on a correct word. celebrate.js `cogSounds(n)` → audio.js `cogSound`. It is stopped by `stopCogSound` when the word is left. | Two sine pings, 1900 Hz (peak 0.22) and 2900 Hz (peak 0.12), 80 ms. | 1.36, 1.46, 1.56 … after the check (`WIN_MS` + i·0.1 + 0.36, the moment each cog lands and its digit flips) |

Gone:
- The prototype clips under `static/sounds/correct/`, `error/` and `swipe/`, and 'hmm no', are no longer fetched or played. The files stay on disk.
- `FILES`, `SOUND_BASE`, `clipUrl`, `poolUrls`, `play()` and the `soundClips` cache are removed.
- Where his voice has no ready line, nothing of his voice plays in its place.
- The runner's wrong bump keeps its clang and drops its low buzz (`RUNNER_SFX.buzz` removed). Its bulb fizzles instead.

## Levels (headless Chromium, `OfflineAudioContext` at 44.1 kHz, through `LAB_GAIN`)

| | peak dBFS | RMS dBFS (sounding part) | length |
|---|---|---|---|
| clack (pitch 0.96 / 1 / 1.04) | -12.2 / -12.1 / -12.1 | -25.1 / -24.9 / -25.1 | 36–38 ms |
| fizzle | -15.9 | -34.0 | 280 ms |
| latch | -18.4 | -33.9 | 79 ms |
| clink (one) | -19.0 | -33.9 | 51 ms |
| his word ("dog") | -2.2 | -17.6 | 1.04 s |
| his line (`robot/wrong-01`) | -2.5 | -19.3 | 4.4 s |
| old swipe (`swipe1.mp3`) | -2.1 | -20.9 | 0.10 s |
| old 'hmm no' | -6.8 | -26.8 | 1.38 s |

Every lab sound is 7–16 dB quieter (RMS) than his voice, and quieter than the swipe it replaces.

## The real flow (headless Chromium, runserver, a seeded tutored player, Animals station 1, "dog")

This was logged by wrapping `OscillatorNode` / `AudioBufferSourceNode` `start` in the page.

| step | what started |
|---|---|
| Letter tapped into a slot | Clack (noise + 175.5 Hz + 2477.7 Hz, pitch 1.032) |
| Letter taken back | Nothing |
| Slots filled wrong | One clack per letter (pitches 0.971, 0.988) |
| Dome (wrong; `lives` 3→2) | Fizzle: sawtooths at 100 and 106 Hz, crackles at +0, +0.1 and +0.2 s |
| Boost tray, a boost with 0 gears | Latch clicks at +0 and +0.06 s, with his `no-gears` line (his voice, through the analyser) |
| Lever | Nothing |
| Letters spelled right | One clack per letter |
| Dome (correct) | His word at +1.0 s (after the TV's win), a clink pair at +1.36 s (one gear), then his line |

Nothing under `/static/sounds/` was fetched during the run. The page measured 360×740 (scrollWidth × scrollHeight).

## What the start screen fetches (node, stand-in fetch, the real manifest, `Math.random` = 0)

- Before the page is idle: 0 bytes, now and before (B-229).
- After idle, the manifest plus one clip from each of his 28 line pools: 2,346,350 bytes now.
- Before B-246 there were also `correct/bingo.mp3`, `error/actually that is cleverly wrong.mp3`, `swipe/swipe1.mp3` and `error/hmm no.mp3`, for 2,417,235 bytes. That is 70,885 bytes more than now.
