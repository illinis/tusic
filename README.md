# Tusic · Plusic

[**Open Plusic in your browser**](https://illinis.com/plusic/)

Tusic runs the Plusic music trainer in your browser. Practice reading music,
finding notes on guitar, violin or cavaquinho, building chords, training your
ear, and singing on pitch. You can use all nine exercises without an account.

## Run Plusic in a browser

Use the link above, or launch your local copy with Python 3. The local
launcher uses only the standard library and works offline.

- **Windows** · Double-click `Start Tusic.bat`.
- **Linux or macOS** · Run `sh start-tusic.sh` from the repository root.
- **Command line** · Run `python main.py`. Add `--no-browser` to open the
  printed address yourself or `--port 0` to use an available port.

Keep the terminal open while you practice. The default address is
[http://127.0.0.1:8000/](http://127.0.0.1:8000/). Press Ctrl+C to stop.
Use **Export workspace** before closing the tab to keep your scores.

For static hosting, serve [`plusic/`](plusic/) directly or serve the
repository root, which opens `./plusic/`. The site needs no build step.
Use HTTPS or localhost for microphone access.

## Practice

Open **Exercises**, choose a topic and question count, adjust its options, then
click **Start match**. Check the feedback after each answer and continue with
**Next question**. Review your answers when the match ends.

| Exercise | What it develops | How to practice |
| --- | --- | --- |
| **Fretboard notes** | Remember where notes are on an instrument. | Choose an instrument and fret/semitone range. Name the highlighted note using a button or the text box. Start with a small range and expand it. |
| **Sheet reading** | Read written pitches on a staff. | Choose treble, bass, alto, or mixed clefs and 1–4 notes per excerpt. Progress from staff notes to ledger lines, accidentals, and key signatures. Type the notes left to right, adding octave numbers if enabled. |
| **Intervals** | Recognize distances between notes. | Choose Identify, Build, or Mixed. Name the ascending interval or type the note above the given root. Begin with the Basic interval set. |
| **Build scales** | Learn scale notes and spelling. | Choose a key and major, natural minor, or pentatonic scale. Type its notes in ascending order, separated by spaces. Repeating the final tonic is optional. |
| **Scale degrees** | Connect notes to their role in a key. | Choose major or natural minor. Identify a note's degree (1–7), or type the note at a requested degree. |
| **Scales on the instrument** | Connect scale knowledge to fingerboard positions. | Choose a key, scale, instrument, and range. Click every scale-note position, then **Check selection**. Click again to deselect. |
| **Chords from scales** | Build harmony from scale degrees. | Type the requested triad in root–third–fifth order and choose major, minor, or diminished. |
| **Ear training** | Recognize scale degrees by sound. | Play the tonic chord, tonic note, and target note. Choose the final note's degree. Replay whenever needed. |
| **Sing on pitch** | Match and sustain a target pitch. | Choose a comfortable note range and microphone. Optionally **Hear reference**, then **Start listening**. Sing the displayed note and octave while watching the flat/sharp meter. |

Written theory answers require correct spelling: G major uses `F#`, not `Gb`.
Use `#` for sharps and `b` for flats. The fretboard note quiz accepts equivalent
spellings. Every fretboard shows its open-string notes on the left for reference.
Violin lines are semitone learning guides, not physical frets.

Sheet reading starts with quarter notes and progresses to two- and three-note
chords, half notes, and eighth notes. Play the excerpt at your chosen tempo.
Read chords from bottom to top. Each note gets feedback, and a fully correct
excerpt earns one point.

For singing, use headphones and a quiet room. The default goal is to stay within
±35 cents for 0.8 seconds (100 cents is one semitone), within a ten-second attempt.
You can adjust the tolerance and hold duration. The microphone opens only when
you start listening; no microphone recordings are saved or transmitted.

## Reference

Open **Reference → Fretboards** to see every note on guitar, violin, cavaquinho,
or a custom instrument. Choose sharp/flat labels, or enable **Highlight a scale**
and select a key and scale. Blue marks the tonic; green marks the other scale notes.

**Reference → Theory guide** explains notes, sheet reading, fretboards, intervals, scales,
degrees, triads, ear training, and singing, with examples matching the exercises.
You can consult it during a match without losing your question or answers.
Switching away from Exercises stops audio; return and replay or start listening
again when ready. Everything in Reference works offline.

## Scores and settings

Scores stay in the tab until you download them. Use **Save score** for an
individual match or **Export workspace** for all your scores, instruments,
and note spelling. Use **Open JSON** to restore a workspace or import Tusic
desktop files. See the [Plusic guide](plusic/README.md) for file formats,
language and theme preferences, and tests.

## Desktop edition

The original Python and Tkinter app remains available with `python -m tusic`
or a local `Tusic.exe` build. The [desktop reference](docs/reference.md)
covers installation, automatic score saving, and packaging.
