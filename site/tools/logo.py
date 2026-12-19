#!/usr/bin/env python3
"""Write the BetterJS logo SVGs (mark, wordmark, lockups, favicon).

The wordmark is real Archivo outlines (wdth 112, wght 800), so the SVGs
render the same everywhere without the font installed.

    python3 site/tools/logo.py        # needs fonttools + brotli

Colours are the SIGNAL YARD palette (the site default theme).
"""
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SITE = Path(__file__).resolve().parent.parent
OUT = SITE / "assets" / "logo"
FONT = SITE / "fonts" / "archivo-latin.woff2"

BG, WHITE, ACID, PINK, MUTED = "#0a0c10", "#eeece4", "#c6f432", "#ff4f7b", "#8d919b"


def outline(text, size, wdth=112, wght=800, tracking=-0.01):
    """Return (path d, width, cap height) for text set at `size` px."""
    font = instancer.instantiateVariableFont(TTFont(FONT), {"wdth": wdth, "wght": wght})
    upm = font["head"].unitsPerEm
    scale = size / upm
    cmap, glyphs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    cap = font["OS/2"].sCapHeight * scale
    pen = SVGPathPen(glyphs)
    x = 0.0
    for ch in text:
        name = cmap[ord(ch)]
        # flip y (font units go up) and move the baseline to y = cap height
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, cap)))
        x += hmtx[name][0] * scale + tracking * size
    return pen.getCommands(), x - tracking * size, cap


def mark(ok=ACID, err=PINK, stem=WHITE, w=3.2):
    """The rail switch: one input track splits into an ok and an err track."""
    return (
        f'<path d="M2 16H11" stroke="{stem}" stroke-width="{w}" fill="none"/>'
        f'<path d="M11 16L17 8H30" stroke="{ok}" stroke-width="{w}" fill="none" stroke-linejoin="miter"/>'
        f'<path d="M11 16L17 24H30" stroke="{err}" stroke-width="{w}" fill="none" stroke-linejoin="miter"/>'
        f'<circle cx="3.5" cy="16" r="3.5" fill="{stem}"/>'
    )


def svg(w, h, body, label):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" '
        f'width="{w:g}" height="{h:g}" role="img" aria-label="{label}">'
        f"<title>{label}</title>{body}</svg>\n"
    )


def lockup(fg, ok, err, bg=None):
    d, tw, cap = outline("BetterJS", 40)
    h, gap = 48, 14
    s = h / 32  # mark drawn in a 32 box, scaled to 48
    width = 32 * s + gap + tw
    body = f'<rect width="{width:g}" height="{h}" fill="{bg}"/>' if bg else ""
    body += f'<g transform="scale({s:g})">{mark(ok, err, fg)}</g>'
    body += f'<path transform="translate({32 * s + gap:g} {(h - cap) / 2:.2f})" d="{d}" fill="{fg}"/>'
    return svg(round(width, 2), h, body, "BetterJS")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = {
        "mark.svg": svg(32, 32, mark(), "BetterJS"),
        "mark-mono.svg": svg(32, 32, mark("#000", "#000", "#000"), "BetterJS"),
        "mark-on-dark.svg": svg(32, 32, f'<rect width="32" height="32" fill="{BG}"/>' + mark(), "BetterJS"),
        "lockup.svg": lockup(WHITE, ACID, PINK),
        "lockup-on-dark.svg": lockup(WHITE, ACID, PINK, BG),
        "lockup-mono.svg": lockup("#000", "#000", "#000"),
    }
    d, tw, cap = outline("BetterJS", 40)
    files["wordmark.svg"] = svg(round(tw, 2), round(cap, 2), f'<path d="{d}" fill="{WHITE}"/>', "BetterJS")
    for name, text in files.items():
        (OUT / name).write_text(text)
    # favicon: the mark, padded, on the dark ground (square, no rounding)
    fav = f'<rect width="32" height="32" fill="{BG}"/><g transform="translate(2.4 2.4) scale(.85)">{mark(w=3.6)}</g>'
    (SITE / "favicon.svg").write_text(svg(32, 32, fav, "BetterJS"))
    print("wrote", ", ".join(files), "and favicon.svg")


if __name__ == "__main__":
    main()
