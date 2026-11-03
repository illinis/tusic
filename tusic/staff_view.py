"""Conventional staff notation using bundled PNG glyphs and Tk canvas lines."""

from importlib import resources
import json
import tkinter as tk

from .staff import CLEFS


class StaffCanvas(tk.Canvas):
    def __init__(self, parent, excerpt, **kwargs):
        super().__init__(parent, height=184, background="white", highlightthickness=1,
                         highlightbackground="#b8b8b8", **kwargs)
        self.excerpt = excerpt
        self.revealed = False
        self.note_results = None
        assets = resources.files("tusic").joinpath("assets", "notation")
        self.metrics = json.loads(assets.joinpath("metrics.json").read_text(encoding="utf-8"))
        self.images = {}
        for name in self.metrics["glyphs"]:
            with resources.as_file(assets.joinpath(name + ".png")) as path:
                self.images[name] = tk.PhotoImage(master=self, file=str(path))
        self.bind("<Configure>", lambda _event: self.redraw())
        self.redraw()

    def glyph(self, name, x, y, tag):
        left, top = self.metrics["glyphs"][name]["offset"]
        self.create_image(x + left, y + top, image=self.images[name], anchor="nw", tags=tag)

    def reveal(self, note_results=None):
        self.revealed, self.note_results = True, note_results
        self.redraw()

    def redraw(self):
        self.delete("all")
        width = max(360, self.winfo_width())
        space = self.metrics["staff_space"]
        bottom = 114
        y_at = lambda step: bottom - step * space / 2
        for step in range(0, 9, 2):
            self.create_line(16, y_at(step), width - 16, y_at(step), fill="#444444", tags="staff-line")
        clef = self.excerpt["clef"]
        self.glyph(clef.lower(), 30, y_at(CLEFS[clef]["anchor"]), "clef")
        signature = self.excerpt["signature"]
        for index, mark in enumerate(signature):
            self.glyph(mark["glyph"], 84 + index * 17, y_at(mark["step"]), "key-signature")
        start = 105 + len(signature) * 17
        # Even the narrow reference example reserves space for accidentals and stems.
        step_x = (width - 35 - start) / len(self.excerpt["notes"])
        head_width = self.metrics["glyphs"]["notehead"]["advance"]
        for index, note in enumerate(self.excerpt["notes"]):
            x, y = start + (index + 0.5) * step_x, y_at(note["step"])
            ledger_steps = (range(-2, note["step"] - 1, -2) if note["step"] < 0 else
                            range(10, note["step"] + 1, 2))
            for ledger in ledger_steps:
                self.create_line(x-14, y_at(ledger), x+14, y_at(ledger), fill="#222222", width=1.5, tags="ledger-line")
            up = note["step"] < 4
            stem_x = x + (head_width / 2 - 0.8) * (1 if up else -1)
            self.create_line(stem_x, y, stem_x, y + (-3.5 if up else 3.5) * space, fill="#222222", width=1.5, tags="stem")
            self.glyph("notehead", x - head_width / 2, y, f"note-{index}")
            if note["accidental"]:
                mark = note["accidental"]
                advance = self.metrics["glyphs"][mark]["advance"]
                self.glyph(mark, x - head_width / 2 - advance - 6, y, "accidental")
            if self.revealed:
                color = "#222222" if self.note_results is None else "#24653b" if self.note_results[index] else "#a52f29"
                self.create_text(x, 168, text=note["written_pitch"], fill=color,
                                 font=("TkDefaultFont", 10, "bold"), tags="revealed-note")
            else:
                self.create_text(x, 168, text=str(index + 1), fill="#777777", tags="note-number")
        self.create_line(width-16, y_at(8), width-16, y_at(0), fill="#222222", width=1.5, tags="barline")
