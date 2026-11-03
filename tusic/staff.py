"""Written-pitch excerpts and accidental rules, independent of drawing and audio."""

from dataclasses import dataclass
import re

from .theory import LETTERS, normalize_note, parse_notes, scale_notes


CLEFS = {
    "Treble": {"bottom": 30, "anchor": 2, "sharps": (8, 5, 9, 6, 3, 7), "flats": (4, 7, 3, 6, 2, 5)},
    "Bass": {"bottom": 18, "anchor": 6, "sharps": (6, 3, 7, 4, 1, 5), "flats": (2, 5, 1, 4, 0, 3)},
    "Alto": {"bottom": 24, "anchor": 4, "sharps": (7, 4, 8, 5, 2, 6), "flats": (3, 6, 2, 5, 1, 4)},
}
LEVELS = ("Staff notes", "Ledger lines", "Accidentals", "Key signatures")
KEY_COUNTS = {"C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F#": 6,
              "F": -1, "Bb": -2, "Eb": -3, "Ab": -4, "Db": -5, "Gb": -6}
OCTAVE_MODES = ("Names only", "Names and octaves")


@dataclass(frozen=True)
class StaffNote:
    diatonic: int  # C0 = 0; each line/space advances one letter, not one semitone.
    alteration: int = 0

    @property
    def name(self):
        return LETTERS[self.diatonic % 7] + ("#" if self.alteration == 1 else "b" if self.alteration == -1 else "")

    @property
    def full_name(self):
        return self.name + str(self.diatonic // 7)


def key_alterations(key):
    return {note[0]: note.count("#") - note.count("b") for note in scale_notes(key, "Major")}


def make_excerpt(clef, notes, key="C"):
    """One measure fragment: accidentals carry only for the same letter AND octave."""
    base = CLEFS[clef]["bottom"]
    defaults = key_alterations(key)
    count = KEY_COUNTS[key]
    signature = [{"step": step, "glyph": "sharp" if count > 0 else "flat"}
                 for step in CLEFS[clef]["sharps" if count >= 0 else "flats"][:abs(count)]]
    active, rendered = {}, []
    for note in notes:
        letter = LETTERS[note.diatonic % 7]
        previous = active.get(note.diatonic, defaults[letter])
        accidental = None if note.alteration == previous else {0: "natural", 1: "sharp", -1: "flat"}[note.alteration]
        active[note.diatonic] = note.alteration
        rendered.append({"step": note.diatonic - base, "name": note.name, "written_pitch": note.full_name,
                         "alteration": note.alteration, "accidental": accidental})
    return {"clef": clef, "key": key, "signature": signature, "notes": rendered, "duration": "quarter"}


def generate_excerpt(rng, clef="Treble", level="Staff notes", count=4, key="Random"):
    clef = rng.choice(tuple(CLEFS)) if clef == "Mixed" else clef
    key = (rng.choice(tuple(KEY_COUNTS)) if key == "Random" else key) if level == "Key signatures" else "C"
    base = CLEFS[clef]["bottom"]
    defaults = key_alterations(key)
    low, high = (0, 8) if level == "Staff notes" else (-4, 12)
    notes = []
    for index in range(count):
        step = rng.randint(low, high)
        if index == 0 and level == "Ledger lines":
            step = rng.choice((-4, -3, -2, 10, 11, 12))
        alteration = defaults[LETTERS[(base + step) % 7]]
        if level == "Accidentals":
            alteration = rng.choice((-1, 1) if index == 0 else (-1, 0, 1))
            if index == 1 and rng.random() < 0.35:
                notes.append(notes[0])  # Sometimes practice an accidental that carries forward.
                continue
        notes.append(StaffNote(base + step, alteration))
    return make_excerpt(clef, notes, key)


def parse_staff_answer(text, octave_mode):
    if octave_mode == "Names only":
        return parse_notes(text)
    parts = [part for part in re.split(r"[\s,;]+", text.strip()) if part]
    if not parts:
        raise ValueError("Enter written pitches with octave numbers, for example C4 F#4 Bb4.")
    result = []
    for part in parts:
        match = re.fullmatch(r"(.+?)([0-8])", part)
        if not match:
            raise ValueError("Include an octave number on every note, for example C4 F#4 Bb4.")
        result.append(normalize_note(match[1]) + match[2])
    return tuple(result)
