"""Instance + subset the self-hosted faces. Run once; commit the resulting .woff2.

    pip install "fonttools[woff]" brotli
    python scripts/subset-fonts.py

The sources are the Google Fonts latin subsets (already unicode-range trimmed). This
step pins the variable axes to static instances and drops unused glyphs, which is what
brings Newsreader down from 132kB to the section 3 font budget.
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "fonts-src"      # upstream files, not deployed
FONTS = ROOT / "public" / "fonts"  # subset output, deployed

# Every glyph the site actually uses. Extend when new punctuation shows up in content.
CHARS = (
    "abcdefghijklmnopqrstuvwxyz"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "0123456789"
    " .,:;!?'\"()[]{}/\\|-_+=<>*&#%@$^~"
    "‘’“”"  # curly quotes
    "–—"              # en dash, em dash
    "·•"              # middle dot, bullet
    "×±≈≤≥→↑↓"
    "©…°"
    "éèüöäñ"  # stray accents in proper nouns
)

JOBS = [
    # (source, output, variable-axis pins)
    #
    # Newsreader keeps its weight axis over the 400–600 range used by the design and
    # pins optical size. One 22kB variable file beats two 13kB static instances: fewer
    # bytes, and one fewer request on the critical path.
    ("newsreader-var-latin.woff2", "newsreader.woff2", ["opsz=20", "wght=400:600"]),
    ("plexmono-400-latin.woff2", "plexmono-400.woff2", []),
]


def run(*args: str) -> None:
    subprocess.run([sys.executable, "-m", *args], check=True)


def main() -> int:
    for src, out, pins in JOBS:
        src_path = SRC / src
        if not src_path.exists():
            print(f"missing source: {src_path}", file=sys.stderr)
            return 1

        staged = FONTS / f".{out}.tmp.ttf"
        if pins:
            run("fontTools.varLib.instancer", str(src_path), *pins,
                "--output", str(staged))
        else:
            run("fontTools.ttLib", str(src_path), "-o", str(staged))

        run("fontTools.subset", str(staged),
            f"--text={CHARS}",
            "--layout-features=kern,liga,tnum",
            "--flavor=woff2",
            "--desubroutinize",
            f"--output-file={FONTS / out}")
        staged.unlink(missing_ok=True)

        print(f"{out:<24} {(FONTS / out).stat().st_size / 1024:6.1f} kB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
