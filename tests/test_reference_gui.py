"""Reference browsing must stay compatible with quizzes and stop hidden audio."""

import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock

from tusic.music import Instrument, Position
from tusic.reference import TOPICS


@unittest.skipUnless(os.environ.get("TUSIC_TEST_GUI") == "1", "Set TUSIC_TEST_GUI=1 to run Tk integration tests")
class ReferenceGuiTests(unittest.TestCase):
    def setUp(self):
        from tusic.ui import TusicApp
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.app = TusicApp(self.root / "config", self.root / "scores")
        self.app.withdraw()
        self.app.update()
        self.reference = self.app.reference_tab

    def tearDown(self):
        self.app.stop_media()
        self.app.destroy()
        self.temp.cleanup()

    def label(self, string, fret):
        board = self.reference.board
        item, = board.find_withtag(f"note-{string}-{fret}")
        return board.itemcget(item, "text")

    def start_audio(self, exercise):
        backend = Mock()
        backend.devices.return_value = [(1, "Test device")]
        backend.play.return_value = 30
        self.app.audio_backend = backend
        self.app.show_learning_setup(exercise)
        self.app.start_learning_match()
        self.app.update()
        return backend

    def test_all_instruments_have_complete_note_maps_and_enharmonic_display(self):
        expected_open = {
            "guitar_standard": ["E", "B", "G", "D", "A", "E"],
            "violin_standard": ["E", "A", "D", "G"],
            "cavaquinho_brazilian": ["D", "B", "G", "D"],
        }
        for index, instrument in enumerate(self.app.instruments):
            with self.subTest(instrument=instrument.id):
                self.reference.instrument_choice.current(index)
                self.reference.update_board()
                board = self.reference.board
                self.assertEqual(len(board.find_withtag("reference-note")), instrument.string_count * 13)
                self.assertEqual([self.label(i, 0) for i in range(1, instrument.string_count + 1)], expected_open[instrument.id])
                self.assertEqual([self.label(i, 12) for i in range(1, instrument.string_count + 1)], expected_open[instrument.id])
        index = next(i for i, item in enumerate(self.app.instruments) if item.id == "guitar_standard")
        self.reference.instrument_choice.current(index)
        self.reference.update_board()
        self.assertEqual(self.label(2, 2), "C#")
        self.reference.spelling.set("Flats")
        self.reference.update_board()
        self.assertEqual(self.label(2, 2), "Db")

    def test_scale_highlight_preserves_theoretical_spelling(self):
        self.reference.spelling.set("Flats")
        self.reference.highlight.set(True)
        self.reference.key.set("F#")
        self.reference.update_board()
        self.assertEqual(self.label(1, 1), "E#")
        self.assertEqual(self.label(1, 2), "F#")
        self.assertIn("F# – G# – A# – B – C# – D# – E#", self.reference.scale_info["text"])
        self.reference.key.set("A")
        self.reference.scale.set("Minor pentatonic")
        self.reference.update_board()
        self.assertEqual(set(self.reference.board.scale_labels.values()), {"A", "C", "D", "E", "G"})
        self.reference.highlight.set(False)
        self.reference.update_board()
        self.assertEqual(self.label(1, 1), "F")
        self.assertEqual(self.reference.board.scale_labels, {})

    def test_custom_long_instrument_remains_scrollable(self):
        instrument = Instrument.from_dict({"id": "long_test", "name": "Long board", "tuning": ["Bb2", "F#3"], "fret_count": 36})
        self.reference.instruments.append(instrument)
        self.reference.instrument_choice.configure(values=[item.name for item in self.reference.instruments])
        self.reference.instrument_choice.current(len(self.reference.instruments) - 1)
        self.reference.update_board()
        board = self.reference.board
        labels = [board.itemcget(item, "text") for item in board.find_withtag("open-string-note")]
        self.assertEqual(labels, ["F#", "Bb"])
        self.assertEqual(len(board.find_withtag("reference-note")), 74)
        region = [float(value) for value in board["scrollregion"].split()]
        item, = board.find_withtag("note-1-36")
        self.assertGreater(region[2], 1800)
        self.assertLess(board.bbox(item)[2], region[2])

    def test_browsing_preserves_match_and_return_does_not_submit(self):
        self.app.show_setup()
        self.app.count_var.set("2")
        self.app.start_match()
        session, board = self.app.session, self.app.board
        saved = self.app.saved_path.read_bytes()
        self.app.notebook.select(self.reference)
        self.app.update()
        self.reference.instrument_choice.current(0)
        self.reference.update_board()
        self.assertIsNone(self.app.on_enter(None))
        self.assertIs(self.app.session, session)
        self.assertIs(self.app.board, board)
        self.assertEqual(session.answers, [])
        self.assertEqual(self.app.saved_path.read_bytes(), saved)
        self.app.notebook.select(self.app.exercise_tab)
        self.app.update()
        from tusic.music import note_name
        self.app.submit_answer(note_name(session.instrument.pitch_at(session.current)))
        self.assertEqual(session.correct_count, 1)

    def test_reference_does_not_change_scale_selection(self):
        self.app.show_learning_setup("scale_mapping")
        self.app.start_learning_match()
        self.app.board.selected.add(Position(1, 0))
        self.app.notebook.select(self.reference)
        self.app.update()
        self.reference.highlight.set(True)
        self.reference.update_board()
        self.app.notebook.select(self.app.exercise_tab)
        self.app.update()
        self.assertEqual(self.app.board.selected, {Position(1, 0)})
        self.assertEqual(self.app.session.answers, [])

    def test_guide_is_read_only_and_has_no_score_side_effects(self):
        self.app.notebook.select(self.reference)
        self.app.update()
        for title in TOPICS:
            self.reference.topics.selection_set(title)
            self.reference.show_topic()
            text = self.reference.text.get("1.0", "end-1c")
            self.assertTrue(text.startswith(title + "\n"))
            self.reference.text.insert("end", "should not be inserted")
            self.assertEqual(self.reference.text.get("1.0", "end-1c"), text)
        self.assertIsNone(self.app.session)
        self.assertEqual(list((self.root / "scores").glob("*.json")), [])

    def test_leaving_singing_stops_microphone_without_grading(self):
        backend = self.start_audio("singing")
        microphone = Mock(active=True)
        backend.microphone.return_value = microphone
        self.app.start_listening()
        self.app.notebook.select(self.reference)
        self.app.update()
        microphone.close.assert_called_once()
        self.assertIsNone(self.app.microphone_timer)
        self.assertEqual(self.app.session.answers, [])
        self.assertEqual(str(self.app.listen_button["state"]), "normal")
        self.app.notebook.select(self.app.exercise_tab)
        self.app.update()
        self.assertIsNone(self.app.microphone)

    def test_leaving_audio_cancels_playback_and_allows_retry(self):
        for exercise in ("singing", "ear_training"):
            with self.subTest(exercise=exercise):
                self.app.notebook.select(self.app.exercise_tab)
                backend = self.start_audio(exercise)
                self.app.play_question_audio()
                self.assertIsNotNone(self.app.playback_timer)
                self.app.notebook.select(self.reference)
                self.app.update()
                self.assertIsNone(self.app.playback_timer)
                backend.stop.assert_called()
                self.assertFalse(self.app.heard_audio)
                self.assertEqual(self.app.session.answers, [])
                if exercise == "singing":
                    self.assertEqual(str(self.app.listen_button["state"]), "normal")
                else:
                    self.assertIn("Playback stopped", self.app.audio_label["text"])


if __name__ == "__main__":
    unittest.main()
