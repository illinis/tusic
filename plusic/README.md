# Plusic

Plusic is the browser port of Tusic. Open [Plusic](https://illinis.com/plusic/) or [run it locally](../README.md#run-plusic-in-a-browser). The `plusic/` directory contains the entire static app, including the Illinis styles, fonts, theme and language controls in `shared/`. It needs no build step or backend.

Choose English, Brazilian Portuguese, Spanish, French or Japanese in the language menu. The theme follows your device until you change it. The browser remembers your language and theme choices separately from your practice data.

## Practice

- Nine exercises: fretboard notes, sheet reading, intervals, scales, scale degrees, scale mapping, diatonic triads, ear training, and singing on pitch.
- Guitar, violin, Brazilian cavaquinho, and user-supplied Tusic instrument JSON.
- Each exercise includes a tutorial, a worked example and links for further study. Open the tutorial in setup or during a match.
- Sheet reading offers single quarter notes at Beginner, dyads and half notes at Intermediate, and triads and eighth notes at Advanced. Set a tempo from 40 to 200 BPM to hear four beats or play the excerpt. Type pitches from left to right and read each chord from bottom to top. Scores grade written pitches and preserve the notation for review.
- Treble, bass and alto clefs, ledger lines, accidentals, key signatures and optional octave grading are available at every sheet difficulty.
- Reference contains fretboard diagrams with scale highlighting and a theory guide. It does not lose an active match when you leave Exercises.
- Use a recent browser and HTTPS (or localhost) for the microphone. Only **Start listening** opens it, and you can stop it at any time. Detection is performed in memory; raw audio is never recorded, stored, or transmitted. Scores may include numeric pitch measurements.

## Manual JSON files

The tab is a temporary workspace. Answering, skipping and finishing a match never write any files, browser storage, or server data.

- **Save score:** click it on a match or reviewed score to download its own JSON file. It uses the desktop Tusic `schema_version: 1` structure and is named after the session ID. An unfinished match can be saved as an in-progress score for later review.
- **Export workspace:** click it to download one Plusic JSON file containing scores, any answered part of the current match, custom instruments, and the note-spelling preference.
- **Open JSON:** select one or more desktop Tusic score, settings, or instrument files, or an exported Plusic workspace. Opening a workspace replaces the tab contents after confirmation if needed. Desktop score files open as review records, not as playable unfinished matches. Settings import uses note spelling only: a desktop path does not apply to the browser.
- Use the browser download location or move the JSON to any folder you prefer. To keep changes across visits, export again and reopen the latest file. There is no automatic saving or syncing.

The notation assets come from Tusic's bundled Bravura glyphs, included with their SIL Open Font License in `notation/`. The Yomogi font license is in [shared/notebook/Yomogi-OFL.txt](shared/notebook/Yomogi-OFL.txt).

## Tests

From the repository root, run `node --test plusic/tests/core.test.mjs` to check every exercise generator, interval spelling, staff accidentals and clefs, synthetic voices, and desktop and workspace JSON round-trips. These tests require no microphone or speakers.

To include the UI tests, install jsdom or set `PLUSIC_JSDOM_MODULE` to an existing jsdom package directory. The UI tests simulate file selection and downloads without touching user data.

```sh
npm install --prefix plusic --no-save --no-package-lock --ignore-scripts jsdom@26.1.0
node --test plusic/tests/core.test.mjs plusic/tests/ui.test.mjs
```
