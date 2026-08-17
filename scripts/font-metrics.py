"""Print the @font-face fallback overrides for the self-hosted faces.

    python scripts/font-metrics.py

A fallback whose metrics are guessed still shifts the layout when the real face
swaps in; these numbers are measured, so the swap is invisible. Paste the output into
the fallback @font-face rules in src/styles/global.css.
"""

import sys
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent

# Line breaks are decided by advance widths, so the ratio that matters is the mean
# advance over the characters that actually dominate running text.
SAMPLE = "abcdefghijklmnopqrstuvwxyz "

PAIRS = [
    ("Newsreader", ROOT / "public/fonts/newsreader.woff2", r"C:\Windows\Fonts\georgia.ttf"),
    ("Plex Mono", ROOT / "public/fonts/plexmono-400.woff2", r"C:\Windows\Fonts\consola.ttf"),
]


def measure(path):
    font = TTFont(str(path), fontNumber=0)
    upem = font["head"].unitsPerEm
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]

    widths = [hmtx[cmap[ord(c)]][0] for c in SAMPLE if ord(c) in cmap]
    hhea = font["hhea"]
    return (
        sum(widths) / len(widths) / upem,
        hhea.ascent / upem,
        abs(hhea.descent) / upem,
        hhea.lineGap / upem,
    )


def main() -> int:
    for name, web_path, fallback_path in PAIRS:
        if not Path(web_path).exists() or not Path(fallback_path).exists():
            print(f"skipping {name}: missing {web_path} or {fallback_path}", file=sys.stderr)
            continue
        web_avg, ascent, descent, gap = measure(web_path)
        fallback_avg, *_ = measure(fallback_path)
        ratio = web_avg / fallback_avg
        print(f"/* {name} fallback */")
        print(f"  size-adjust: {ratio * 100:.1f}%;")
        print(f"  ascent-override: {ascent / ratio * 100:.1f}%;")
        print(f"  descent-override: {descent / ratio * 100:.1f}%;")
        print(f"  line-gap-override: {gap / ratio * 100:.1f}%;\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
