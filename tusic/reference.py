"""Offline introductory lessons using the same musical rules as the exercises."""

from .theory import INTERVALS, SCALES, scale_notes, spelled_above, triad


def _interval_table():
    return "\n".join(f"{name}: {distance} semitones — C to {spelled_above('C', letters, distance)}"
                     for name, (letters, distance) in INTERVALS.items())


def _scale_examples():
    examples = []
    for kind, (offsets, _) in SCALES.items():
        root = "A" if "minor" in kind.lower() else "C"
        notes = " – ".join(scale_notes(root, kind))
        examples.append(f"{kind}\nSemitones above the tonic: {', '.join(map(str, offsets))}\nExample: {root} — {notes}")
    return "\n\n".join(examples)


def _chord_table(root, kind):
    rows = [f"{root} {kind.lower()}"]
    for degree in range(1, 8):
        notes, quality, roman = triad(root, kind, degree)
        rows.append(f"{degree} / {roman}: {' – '.join(notes)} ({quality})")
    return "\n".join(rows)


TOPICS = {
    "Reading sheet music": (
        "Read pitches from left to right. The five staff lines and four spaces each represent a letter name. "
        "Moving to the next line or space moves one letter (A–B–C–D–E–F–G), not necessarily one semitone.\n\n"
        "The clef fixes those letters and octaves. From bottom to top:\n"
        "Treble lines: E4 G4 B4 D5 F5; spaces: F4 A4 C5 E5.\n"
        "Bass lines: G2 B2 D3 F3 A3; spaces: A2 C3 E3 G3.\n"
        "Alto lines: F3 A3 C4 E4 G4; spaces: G3 B3 D4 F4.\n\n"
        "The treble clef curls around G4 on the second line. Bass-clef dots surround F3 on the fourth line. "
        "The center of the alto C clef points to middle C (C4) on the third line. "
        "The labeled example below shows the five treble-clef line notes.\n\n"
        "Ledger lines extend the staff. In treble clef, middle C lies on the first ledger line below; "
        "in bass clef, it lies on the first ledger line above. Keep counting letters through the spaces.\n\n"
        "A sharp, flat or natural sign immediately before a note changes that written note. "
        "Within this exercise's measure fragment, the change carries to the same letter AND octave until the barline. "
        "A natural cancels a prior sharp or flat. Each new excerpt starts fresh.\n\n"
        "A key signature appears after the clef and applies to its letters in every octave. "
        "Sharps are added in the order F C G D A E B; flats in B E A D G C F. "
        "For example, G major has F#, and Bb major has Bb and Eb. The Key signatures level uses major keys.\n\n"
        "Practice: choose Sheet reading and 1–4 notes per excerpt. Begin with Staff notes; then try Ledger lines, "
        "Accidentals, or Key signatures. Use Mixed to vary the clef. Names only accepts E F# G; "
        "Names and octaves requires E4 F#4 G4. Match the written spelling, not an enharmonic alternative. "
        "These are written pitches; no instrument transposition is applied.\n\n"
        "All displayed notes are quarter notes (a filled head and stem). This exercise grades pitches, not rhythm, "
        "rests or timing. One point requires the entire excerpt to be correct. After answering, labels reveal "
        "every pitch and mark correct notes green and incorrect notes red. The results screen can reopen each excerpt."
    ),
    "Notes and pitch": (
        "A note name identifies a pitch. The seven natural names are A, B, C, D, E, F and G. "
        "In the equal-tempered system used here, an octave contains 12 semitones:\n\n"
        "C – C# / Db – D – D# / Eb – E – F – F# / Gb – G – G# / Ab – A – A# / Bb – B – C\n\n"
        "A semitone (half step) is the smallest step in that list. A whole tone (whole step) is two semitones. "
        "E–F and B–C are already one semitone apart; the other adjacent natural notes are two apart.\n\n"
        "A sharp (#) raises a note by one semitone; a flat (b) lowers it by one. "
        "Double sharps (## or x) and double flats (bb) change it by two. "
        "C# and Db sound the same here, but their spelling describes different musical roles. "
        "For example, G major uses F#, not Gb: each letter appears once in a seven-note scale.\n\n"
        "An octave repeats a note name at twice the frequency. C4 is middle C; the octave number changes at C. "
        "A3 is 220 Hz and A4 is 440 Hz. Most written theory exercises ask for names without octave numbers. "
        "Sheet reading can also grade octaves; singing targets always include the octave.\n\n"
        "Practice: Fretboard notes accepts equivalent sharp/flat names. Intervals, Build scales, "
        "Scale degrees and Chords from scales require the correct spelling."
    ),
    "Reading fretboards": (
        "Select Fretboards above, then choose an instrument. String 1 is at the top; the left-hand labels "
        "show each open string. Tuning is also listed from bottom to top, including octaves.\n\n"
        "Position 0 is the open string. Each fret raises the open pitch by one semitone. "
        "For example, an open E string gives F at fret 1, F# at fret 2 and G at fret 3. "
        "Fret 12 repeats the open note one octave higher. Markings at 3, 5, 7, 9 and 12 are visual references.\n\n"
        "The violin has no frets. Its dotted lines mark semitone offsets above the open string. "
        "Their spacing is schematic, not a physical finger-placement chart or violin hand-position numbering. "
        "The cavaquinho uses Brazilian D4–G4–B4–D5 tuning; regional tunings can differ.\n\n"
        "Turn on Highlight a scale to see a key across the instrument. Blue marks the tonic (degree 1), "
        "green marks the other scale notes, and gray notes are outside the scale. "
        "The scale's correct spelling takes precedence over the Sharps/Flats display choice.\n\n"
        "Practice: In Fretboard notes, name the highlighted position. In Scales on the instrument, "
        "select ALL and ONLY the scale-note positions in the requested region. Start with a few frets, "
        "then expand the range. The same pitch can occur in more than one place."
    ),
    "Intervals": (
        "An interval is the distance between two notes. Its number counts letter names inclusively: "
        "C–D is a second and C–E is a third. Its quality (major, minor, perfect, augmented or diminished) "
        "specifies the semitone distance.\n\n"
        + _interval_table() +
        "\n\nThe octave example means C4 to C5. All intervals in this exercise ascend. "
        "An augmented fourth (C–F#) and diminished fifth (C–Gb) both span six semitones, "
        "but have different letter counts. Correct spelling therefore matters.\n\n"
        "Practice: Use Identify to name an interval, Build to write the note above a root, or Mixed for both. "
        "Basic covers minor/major thirds, perfect fourths/fifths and octaves. All adds the remaining intervals above."
    ),
    "Scales": (
        "A scale is an ordered set of notes built from a tonic (its starting or home note). "
        "A scale pattern can begin on another tonic while keeping the same interval structure.\n\n"
        "W = whole tone (2 semitones); H = half step (1 semitone). "
        "Including the step back to the tonic one octave higher:\n"
        "Major: W – W – H – W – W – W – H\n"
        "Natural minor: W – H – W – W – H – W – W\n\n"
        + _scale_examples() +
        "\n\nMajor pentatonic keeps degrees 1, 2, 3, 5 and 6 of major. Minor pentatonic keeps "
        "degrees 1, 3, 4, 5 and 7 of natural minor (often written 1, b3, 4, 5, b7 relative to major). "
        "C major and A natural minor share notes but have different tonics.\n\n"
        "Practice: In Build scales, write the ascending notes from the requested tonic, separated by spaces. "
        "The repeated final tonic is optional. In Fretboards, choose the same key and scale to study its positions."
    ),
    "Scale degrees": (
        "A degree numbers a note's place in a scale, starting at 1 for the tonic. "
        "The Scale degrees and Ear training exercises use seven-note major or natural minor scales.\n\n"
        "1 — Tonic (home note)\n2 — Supertonic\n3 — Mediant\n4 — Subdominant\n"
        "5 — Dominant\n6 — Submediant\n7 — Leading tone in major; subtonic in natural minor\n\n"
        "G major: 1=G, 2=A, 3=B, 4=C, 5=D, 6=E, 7=F#\n"
        "A natural minor: 1=A, 2=B, 3=C, 4=D, 5=E, 6=F, 7=G\n\n"
        "The major leading tone is one semitone below the next tonic; the natural-minor subtonic is two below. "
        "Degrees are relative to the chosen key: D is degree 5 of G major, but degree 2 of C major.\n\n"
        "Practice: Identify asks for a note's degree; Build asks for the note at a given degree. "
        "First write or recall the scale, then count from its tonic."
    ),
    "Triads and harmony": (
        "A triad contains a root, third and fifth. Stack alternate notes of the chosen scale, "
        "wrapping around when necessary. A chord's root can be any scale degree; it need not be the key's tonic.\n\n"
        "Semitones above the chord root:\nMajor: 0, 4, 7\nMinor: 0, 3, 7\nDiminished: 0, 3, 6\n\n"
        "Roman numerals identify a chord's scale degree. Uppercase means major, lowercase minor, "
        "and the degree symbol (°) marks diminished.\n\n"
        + _chord_table("C", "Major") + "\n\n" + _chord_table("A", "Natural minor") +
        "\n\nNatural minor uses its unchanged seventh degree, so its degree-5 triad is minor. "
        "The exercise does not substitute the raised seventh of harmonic minor.\n\n"
        "Practice: In Chords from scales, type the triad in root–third–fifth order and select its quality. "
        "For degree 2 of C major, enter D F A and choose minor."
    ),
    "Ear training": (
        "Relative pitch means hearing a note in relation to another note or a key. "
        "The tonic is your reference point. The exercise plays a tonic triad, then the tonic alone, "
        "then a target note from the selected major or natural minor scale.\n\n"
        "Listen for the final note's degree, not an absolute note name. In C major, a final G is degree 5. "
        "In G major, a final D is also degree 5: the relationship to the tonic is the same.\n\n"
        "Begin in a fixed key. Recall the tonic, then mentally sing the scale toward the target. "
        "Replay the tones if needed. After answering, read the note and degree in the feedback. "
        "Try random keys once those relationships feel familiar.\n\n"
        "Practice: Choose Ear training, select a key and scale, and use Play / replay tones before answering 1–7. "
        "All sounds are synthesized locally and work offline."
    ),
    "Singing in tune": (
        "Singing in tune means matching a target frequency and holding it steadily. "
        "Match both the note name and octave: A3 (220 Hz) and A4 (440 Hz) are an octave apart. "
        "Tusic uses A4 = 440 Hz as its tuning reference.\n\n"
        "A cent is one hundredth of a semitone. Negative cents mean flat (too low); positive cents mean sharp "
        "(too high). The center of the meter is the target. An octave spans 1,200 cents.\n\n"
        "Practice: In Sing on pitch, choose a comfortable range, a microphone and a question count. "
        "Use Hear reference if needed, then Start listening and sing one steady note. "
        "The default goal is ±35 cents for 0.8 seconds, within a ten-second attempt. "
        "You can adjust the tolerance and hold duration.\n\n"
        "Use headphones and a quiet room. The detector measures one pitched sound; noise, breathiness "
        "or a speaker tone can affect it. Stop listening to adjust your setup. "
        "Opening Reference stops microphone capture and playback without grading the question; "
        "return to Exercises and start listening again when ready.\n\n"
        "Audio is processed locally. No microphone recordings are saved or transmitted; only results and "
        "pitch summaries are stored."
    ),
}
