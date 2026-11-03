"""Read-only instrument explorer and music theory handbook."""

import tkinter as tk
from tkinter import ttk

from .fretboard import ReferenceFretboard
from .reference import TOPICS
from .theory import KEYS, SCALES, pitch_class, scale_notes


class ReferenceTab(ttk.Frame):
    def __init__(self, parent, instruments, spelling="sharps"):
        super().__init__(parent, padding=12)
        self.instruments = instruments
        self.columnconfigure(0, weight=1)
        self.rowconfigure(1, weight=1)
        ttk.Label(self, text="Study a fretboard or choose a theory topic. Everything here works offline.").grid(row=0, sticky="w", pady=(0, 10))
        self.pages = ttk.Notebook(self)
        self.pages.grid(row=1, sticky="nsew")
        self.fretboards_page = ttk.Frame(self.pages, padding=10)
        self.theory_page = ttk.Frame(self.pages, padding=10)
        self.pages.add(self.fretboards_page, text="  Fretboards  ")
        self.pages.add(self.theory_page, text="  Theory guide  ")
        self.build_fretboards(spelling)
        self.build_theory()

    def build_fretboards(self, spelling):
        frame = self.fretboards_page
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(4, weight=1)
        controls = ttk.Frame(frame)
        controls.grid(row=0, sticky="w")
        ttk.Label(controls, text="Instrument").grid(row=0, column=0, sticky="w", padx=(0, 8))
        self.instrument_choice = ttk.Combobox(controls, values=[item.name for item in self.instruments], width=39, state="readonly")
        self.instrument_choice.grid(row=0, column=1, sticky="w", padx=(0, 16))
        self.instrument_choice.bind("<<ComboboxSelected>>", self.update_board)
        ttk.Label(controls, text="Note labels").grid(row=0, column=2, padx=(0, 8))
        self.spelling = tk.StringVar(value="Flats" if spelling == "flats" else "Sharps")
        choice = ttk.Combobox(controls, textvariable=self.spelling, values=("Sharps", "Flats"), width=8, state="readonly")
        choice.grid(row=0, column=3)
        choice.bind("<<ComboboxSelected>>", self.update_board)

        scales = ttk.Frame(frame)
        scales.grid(row=1, sticky="w", pady=10)
        self.highlight = tk.BooleanVar(value=False)
        ttk.Checkbutton(scales, text="Highlight a scale", variable=self.highlight, command=self.update_board).pack(side="left", padx=(0, 16))
        ttk.Label(scales, text="Key").pack(side="left", padx=(0, 6))
        self.key = tk.StringVar(value="C")
        self.key_choice = ttk.Combobox(scales, textvariable=self.key, values=KEYS, width=5, state="disabled")
        self.key_choice.pack(side="left", padx=(0, 12))
        self.key_choice.bind("<<ComboboxSelected>>", self.update_board)
        ttk.Label(scales, text="Scale").pack(side="left", padx=(0, 6))
        self.scale = tk.StringVar(value="Major")
        self.scale_choice = ttk.Combobox(scales, textvariable=self.scale, values=tuple(SCALES), width=20, state="disabled")
        self.scale_choice.pack(side="left")
        self.scale_choice.bind("<<ComboboxSelected>>", self.update_board)
        self.instrument_info = ttk.Label(frame, wraplength=730)
        self.instrument_info.grid(row=2, sticky="w", pady=(0, 6))
        self.scale_info = ttk.Label(frame, wraplength=730)
        self.scale_info.grid(row=3, sticky="w", pady=(0, 10))
        board_frame = ttk.Frame(frame)
        board_frame.grid(row=4, sticky="nsew")
        board_frame.columnconfigure(0, weight=1)
        board_frame.rowconfigure(0, weight=1)
        self.board = None
        if self.instruments:
            default = next((i for i, item in enumerate(self.instruments) if item.id == "guitar_standard"), 0)
            self.instrument_choice.current(default)
            self.board = ReferenceFretboard(board_frame, self.instruments[default], spelling)
            self.board.grid(row=0, column=0, sticky="nsew")
            horizontal = ttk.Scrollbar(board_frame, orient="horizontal", command=self.board.xview)
            horizontal.grid(row=1, column=0, sticky="ew")
            vertical = ttk.Scrollbar(board_frame, orient="vertical", command=self.board.yview)
            vertical.grid(row=0, column=1, sticky="ns")
            self.board.configure(xscrollcommand=horizontal.set, yscrollcommand=vertical.set)
            self.update_board()
        else:
            self.instrument_choice.configure(state="disabled")
            ttk.Label(board_frame, text="No valid instruments found. The Theory guide is still available.").grid(sticky="nw")
        ttk.Label(frame, text="Use the scrollbars for longer or larger instruments. No answers or scores are changed here.", wraplength=730).grid(row=5, sticky="w", pady=(8, 0))

    def update_board(self, _event=None):
        if self.board is None:
            return
        instrument = self.instruments[self.instrument_choice.current()]
        highlighted = self.highlight.get()
        for widget in (self.key_choice, self.scale_choice):
            widget.configure(state="readonly" if highlighted else "disabled")
        notes = scale_notes(self.key.get(), self.scale.get()) if highlighted else ()
        labels = {pitch_class(note): note for note in notes}
        tonic = pitch_class(notes[0]) if notes else None
        self.board.set_reference(instrument, self.spelling.get().lower(), labels, tonic)
        description = (f"Frets 0–{instrument.fret_count}; 0 is open." if instrument.fretted else
                       f"0–{instrument.fret_count} semitones above open; dotted learning guides, not physical frets.")
        self.instrument_info.configure(text=f"Tuning (bottom to top): {' – '.join(instrument.tuning)}\nString 1 is at the top. {description}")
        text = (f"{self.key.get()} {self.scale.get().lower()}: {' – '.join(notes)}\n"
                "Blue = tonic; green = other scale notes; gray = outside the scale. Scale notes use correct spelling."
                if highlighted else "All chromatic notes are shown. Choose Sharps or Flats, or highlight a scale.")
        self.scale_info.configure(text=text)

    def build_theory(self):
        frame = self.theory_page
        frame.columnconfigure(1, weight=1)
        frame.rowconfigure(0, weight=1)
        self.topics = ttk.Treeview(frame, show="tree", selectmode="browse", height=8)
        self.topics.column("#0", width=180, minwidth=160, stretch=False)
        self.topics.grid(row=0, column=0, sticky="ns", padx=(0, 12))
        for title in TOPICS:
            self.topics.insert("", "end", iid=title, text=title)
        self.text = tk.Text(frame, wrap="word", width=40, height=12, padx=12, pady=12,
                            font="TkDefaultFont", relief="solid", borderwidth=1, cursor="arrow")
        self.text.tag_configure("heading", font=("TkDefaultFont", 14, "bold"), spacing3=12)
        self.text.grid(row=0, column=1, sticky="nsew")
        scrollbar = ttk.Scrollbar(frame, orient="vertical", command=self.text.yview)
        scrollbar.grid(row=0, column=2, sticky="ns")
        self.text.configure(yscrollcommand=scrollbar.set)
        self.topics.bind("<<TreeviewSelect>>", self.show_topic)
        self.topics.selection_set(next(iter(TOPICS)))
        self.show_topic()

    def show_topic(self, _event=None):
        if not self.topics.selection():
            return
        title = self.topics.selection()[0]
        if getattr(self, "staff_example", None) is not None:
            self.staff_example.destroy()
            self.staff_example = None
        self.text.configure(state="normal")
        self.text.delete("1.0", "end")
        self.text.insert("end", title + "\n", "heading")
        self.text.insert("end", TOPICS[title])
        if title == "Reading sheet music":
            from .staff import StaffNote, make_excerpt
            from .staff_view import StaffCanvas
            self.text.insert("end", "\n\nTreble-clef line notes (bottom to top):\n")
            excerpt = make_excerpt("Treble", [StaffNote(value) for value in (30, 32, 34, 36, 38)])
            self.staff_example = StaffCanvas(self.text, excerpt, width=400)
            self.staff_example.reveal()
            self.text.window_create("end", window=self.staff_example)
        self.text.configure(state="disabled")
        self.text.yview_moveto(0)
