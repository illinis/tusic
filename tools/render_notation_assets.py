"""Regenerate bundled glyph images: python tools/render_notation_assets.py Bravura.otf.

Requires Pillow only for this development step; the app uses Tk's PNG support.
Original font: https://github.com/steinbergmedia/bravura (SIL Open Font License).
"""

import argparse
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


GLYPHS = {"treble": 0xE050, "bass": 0xE062, "alto": 0xE05C,
          "flat": 0xE260, "natural": 0xE261, "sharp": 0xE262, "notehead": 0xE0A4}


def render(font_path, destination):
    space, oversample = 14, 4
    font = ImageFont.truetype(str(font_path), 4 * space * oversample)
    destination.mkdir(parents=True, exist_ok=True)
    metrics = {"staff_space": space, "font_sha256": hashlib.sha256(font_path.read_bytes()).hexdigest(), "glyphs": {}}
    for name, code in GLYPHS.items():
        character = chr(code)
        l, t, r, b = font.getbbox(character, anchor="ls")
        left, top = math.floor(l / oversample) - 1, math.floor(t / oversample) - 1
        width, height = math.ceil(r / oversample) - left + 1, math.ceil(b / oversample) - top + 1
        image = Image.new("RGBA", (width * oversample, height * oversample))
        ImageDraw.Draw(image).text((-left * oversample, -top * oversample), character,
                                   font=font, fill="black", anchor="ls")
        image = image.resize((width, height), Image.Resampling.LANCZOS)
        image.save(destination / f"{name}.png")
        metrics["glyphs"][name] = {"offset": [left, top], "advance": font.getlength(character) / oversample}
    (destination / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path)
    args = parser.parse_args()
    render(args.font, Path(__file__).resolve().parents[1] / "tusic" / "assets" / "notation")
