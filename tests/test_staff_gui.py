import json
import os
from pathlib import Path
import tempfile
import tkinter as tk
from types import SimpleNamespace
import unittest

from tusic.staff import StaffNote, make_excerpt


@unittest.skipUnless(os.environ.get("TUSIC_TEST_GUI") == "1", "Set TUSIC_TEST_GUI=1 to run Tk integration tests")
class StaffGuiTests(unittest.TestCase):
    def setUp(self):
        from tusic.ui import TusicApp
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        self.app = TusicApp(root / "config", root / "scores")
        self.app.withdraw()
        self.app.update()

    def tearDown(self):
        self.app.stop_media()
        self.app.destroy()
        self.temp.cleanup()

    def start(self, count=1, **options):
        self.app.show_learning_setup("sheet_reading")
        self.app.learning_vars["count"].set(str(count))
        for key, value in options.items():
            self.app.learning_vars[key].set(str(value))
        self.app.start_learning_match()
        self.app.update_idletasks()

    def test_complete_quiz_reveals_notes_and_saves_per_note_results(self):
        self.start(octave_mode="Names and octaves", sheet_level="Key signatures", key="F#")
        staff = self.app.staff
        self.assertEqual(len(staff.find_withtag("staff-line")), 5)
        self.assertEqual(len(staff.find_withtag("clef")), 1)
        self.assertEqual(len(staff.find_withtag("key-signature")), 6)
        self.assertEqual(staff.find_withtag("revealed-note"), ())
        self.app.answer_var.set(" ".join(self.app.session.current.expected))
        self.app.on_enter(SimpleNamespace(widget=self.app.answer_entry))
        self.assertEqual(self.app.session.correct_count, 1)
        self.assertEqual(len(staff.find_withtag("revealed-note")), 4)
        self.app.next_question()
        data = json.loads(self.app.saved_path.read_text())
        self.assertEqual(data["exercise_id"], "sheet_reading")
        self.assertEqual(data["answers"][0]["note_results"], [True] * 4)
        self.assertEqual(self.app.view, "results")

    def test_review_window_reopens_the_actual_excerpt(self):
        from tkinter import ttk
        self.start()
        self.app.skip_learning_question()
        notation = self.app.session.current.context["notation"]
        self.app.next_question()
        def descendants(widget):
            for child in widget.winfo_children():
                yield child
                yield from descendants(child)
        button = next(widget for widget in descendants(self.app.exercise_tab)
                      if isinstance(widget, ttk.Button) and widget["text"] == "Review selected excerpt")
        button.invoke()
        window = next(widget for widget in self.app.winfo_children() if isinstance(widget, tk.Toplevel))
        from tusic.staff_view import StaffCanvas
        staff = next(widget for widget in window.winfo_children() if isinstance(widget, StaffCanvas))
        self.assertEqual(staff.excerpt, notation)
        self.assertTrue(staff.revealed)
        window.destroy()

    def test_accidentals_and_ledgers_render_without_revealing_answers(self):
        from tusic.staff_view import StaffCanvas
        excerpt = make_excerpt("Treble", [StaffNote(28, 1), StaffNote(28, 1), StaffNote(28), StaffNote(42)])
        staff = StaffCanvas(self.app, excerpt)
        self.assertEqual(len(staff.find_withtag("accidental")), 2)
        self.assertEqual(len(staff.find_withtag("ledger-line")), 5)  # C4 three times, C6 twice above staff.
        self.assertEqual(staff.find_withtag("revealed-note"), ())
        self.assertEqual(len(staff.find_withtag("note-number")), 4)
        staff.destroy()

    def test_reference_and_invalid_input_preserve_the_question(self):
        self.start(count=2, notes_per_excerpt=2)
        question = self.app.session.current
        self.app.answer_var.set("H")
        self.app.submit_learning_answer()
        self.assertFalse(self.app.staff.revealed)
        self.app.notebook.select(self.app.reference_tab)
        self.app.update()
        self.app.reference_tab.topics.selection_set("Reading sheet music")
        self.app.reference_tab.show_topic()
        self.assertTrue(self.app.reference_tab.staff_example.revealed)
        self.app.notebook.select(self.app.exercise_tab)
        self.app.update()
        self.assertIs(self.app.session.current, question)
        self.assertEqual(self.app.session.answers, [])
        self.app.skip_learning_question()
        self.assertTrue(self.app.staff.revealed)
        self.app.next_question()
        self.assertFalse(self.app.staff.revealed)

    def test_staff_controls_fit_at_minimum_window_size(self):
        self.app.geometry("860x620")
        self.app.deiconify()
        self.start(sheet_level="Key signatures", key="F#", octave_mode="Names and octaves")
        self.app.answer_var.set(" ".join(self.app.session.current.expected))
        self.app.submit_learning_answer()
        self.app.update()
        for widget in (self.app.staff, self.app.answer_entry, self.app.check_button):
            parent = widget.master
            self.assertLessEqual(widget.winfo_y() + widget.winfo_height(), parent.winfo_height())
        self.assertLess(self.app.save_label.winfo_rooty() + self.app.save_label.winfo_height(),
                        self.app.winfo_rooty() + self.app.winfo_height())


if __name__ == "__main__":
    unittest.main()
