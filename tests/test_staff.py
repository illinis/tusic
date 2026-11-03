import json
import random
import unittest

from tusic.exercises import ExerciseSession
from tusic.staff import (CLEFS, KEY_COUNTS, LEVELS, StaffNote, generate_excerpt,
                         key_alterations, make_excerpt, parse_staff_answer)


class StaffTests(unittest.TestCase):
    def test_staff_line_pitches_for_each_clef(self):
        expected = {"Treble": ["E4", "G4", "B4", "D5", "F5"],
                    "Bass": ["G2", "B2", "D3", "F3", "A3"],
                    "Alto": ["F3", "A3", "C4", "E4", "G4"]}
        for clef, names in expected.items():
            notes = [StaffNote(CLEFS[clef]["bottom"] + offset) for offset in range(0, 9, 2)]
            self.assertEqual([n.full_name for n in notes], names)
        self.assertEqual(make_excerpt("Treble", [StaffNote(28)])["notes"][0]["step"], -2)
        self.assertEqual(make_excerpt("Bass", [StaffNote(28)])["notes"][0]["step"], 10)
        self.assertEqual(make_excerpt("Alto", [StaffNote(28)])["notes"][0]["step"], 4)

    def test_accidentals_carry_cancel_and_do_not_cross_octaves_or_excerpts(self):
        notes = [StaffNote(28, 1), StaffNote(28, 1), StaffNote(35), StaffNote(28), StaffNote(28, -1)]
        excerpt = make_excerpt("Treble", notes)
        self.assertEqual([n["written_pitch"] for n in excerpt["notes"]], ["C#4", "C#4", "C5", "C4", "Cb4"])
        self.assertEqual([n["accidental"] for n in excerpt["notes"]], ["sharp", None, None, "natural", "flat"])
        fresh = make_excerpt("Treble", [StaffNote(28)])
        self.assertIsNone(fresh["notes"][0]["accidental"])

    def test_key_signature_applies_to_every_octave(self):
        notes = [StaffNote(31, 1), StaffNote(38, 1), StaffNote(31), StaffNote(38, 1), StaffNote(31, 1)]
        excerpt = make_excerpt("Treble", notes, "G")
        self.assertEqual(excerpt["signature"], [{"step": 8, "glyph": "sharp"}])
        self.assertEqual([n["accidental"] for n in excerpt["notes"]], [None, None, "natural", None, "sharp"])
        self.assertEqual(key_alterations("Bb"), {"B": -1, "C": 0, "D": 0, "E": -1, "F": 0, "G": 0, "A": 0})

    def test_signature_positions_use_correct_letters_and_order(self):
        letters = "CDEFGAB"
        for clef, definition in CLEFS.items():
            for key, count in KEY_COUNTS.items():
                with self.subTest(clef=clef, key=key):
                    signature = make_excerpt(clef, [], key)["signature"]
                    order = "FCGDAE" if count > 0 else "BEADGC"
                    self.assertEqual("".join(letters[(definition["bottom"]+item["step"]) % 7] for item in signature), order[:abs(count)])
                    self.assertEqual(len(signature), abs(count))
        self.assertEqual(CLEFS["Alto"]["anchor"], 4)

    def test_generators_respect_level_range_and_length(self):
        rng = random.Random(2)
        for clef in (*CLEFS, "Mixed"):
            for level in LEVELS:
                for count in range(1, 5):
                    for _ in range(10):
                        excerpt = generate_excerpt(rng, clef, level, count)
                        self.assertEqual(len(excerpt["notes"]), count)
                        self.assertIn(excerpt["clef"], CLEFS)
                        bounds = (0, 8) if level == "Staff notes" else (-4, 12)
                        self.assertTrue(all(bounds[0] <= note["step"] <= bounds[1] for note in excerpt["notes"]))
                        if level == "Ledger lines":
                            self.assertTrue(excerpt["notes"][0]["step"] <= -2 or excerpt["notes"][0]["step"] >= 10)
                        if level == "Accidentals":
                            self.assertIn(excerpt["notes"][0]["accidental"], ("sharp", "flat"))
                        if level == "Key signatures":
                            self.assertTrue(all(note["accidental"] is None for note in excerpt["notes"]))
                        else:
                            self.assertEqual(excerpt["signature"], [])

    def test_written_octaves_and_input_validation(self):
        self.assertEqual(parse_staff_answer("c4, F♯4 bb3", "Names and octaves"), ("C4", "F#4", "Bb3"))
        self.assertEqual(parse_staff_answer("B#4 Cb4", "Names and octaves"), ("B#4", "Cb4"))
        for text in ("C", "H4", "C9", "C4 D", ""):
            with self.assertRaises(ValueError):
                parse_staff_answer(text, "Names and octaves")
        with self.assertRaises(ValueError):
            parse_staff_answer("C4", "Names only")

    def test_partial_correctness_and_notation_are_saved(self):
        session = ExerciseSession("sheet_reading", 1, {"octave_mode": "Names and octaves"}, rng=random.Random(3))
        expected = session.current.expected
        bad = "C0"  # Outside the exercise's written range.
        answer = session.submit(" ".join((bad, *expected[1:])))
        self.assertFalse(answer["correct"])
        self.assertEqual(answer["note_results"], [False, True, True, True])
        record = json.loads(json.dumps(session.to_dict()))
        self.assertEqual(record["answers"][0]["correct_notes"], 3)
        self.assertEqual(len(record["answers"][0]["context"]["notation"]["notes"]), 4)
        self.assertEqual(record["correct_count"], 0)
        self.assertEqual(record["status"], "completed")

    def test_wrong_spelling_and_wrong_octave_do_not_pass(self):
        session = ExerciseSession("sheet_reading", 2, {"octave_mode": "Names and octaves", "notes_per_excerpt": 1})
        session.current.expected = ("F#4",)
        self.assertFalse(session.submit("Gb4")["correct"])
        session.advance()
        session.current.expected = ("F#4",)
        self.assertFalse(session.submit("F#5")["correct"])

    def test_invalid_options_and_incomplete_answers_do_not_count(self):
        for options in ({"clef": "Unknown"}, {"sheet_level": "Unknown"}, {"notes_per_excerpt": 0},
                        {"notes_per_excerpt": 5}, {"notes_per_excerpt": 1.5}, {"octave_mode": "Unknown"}):
            with self.assertRaises(ValueError):
                ExerciseSession("sheet_reading", 1, options)
        session = ExerciseSession("sheet_reading", 1)
        with self.assertRaises(ValueError):
            session.submit("C")
        self.assertEqual(session.answers, [])


if __name__ == "__main__":
    unittest.main()
