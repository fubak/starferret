#!/usr/bin/env python3
"""Generate retro shmup PNG sprites using only the Python standard library.

Outputs RGBA PNGs to public/assets/sprites/ with:
- ship_player.png (32x32)
- ship_enemy_needle.png (32x32)
- proj_blaster.png (8x8)

Design rules:
- 2D list of hex strings or None per sprite (char grid + palette for readability).
- #000000 and None become fully transparent (alpha=0).
- All other colors become alpha=255.
"""

from __future__ import annotations

import struct
import zlib
from pathlib import Path
from typing import Iterable, List, Optional, Tuple

# --------------------------------------------------------------------------------------
# Minimal PNG writer (RGBA, 8-bit, no interlacing, filter 0)
# --------------------------------------------------------------------------------------

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def _png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    """Build a PNG chunk: length + type + data + crc32."""
    chunk = chunk_type + data
    crc = zlib.crc32(chunk) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + chunk + struct.pack(">I", crc)


def write_rgba_png(
    path: Path, width: int, height: int, pixels: List[List[Tuple[int, int, int, int]]]
) -> None:
    """Write a valid RGBA PNG from a 2D list of (r, g, b, a) tuples."""
    if len(pixels) != height or any(len(row) != width for row in pixels):
        raise ValueError(f"Pixel data must be exactly {height}x{width}")

    # IHDR: width, height, bit_depth=8, color_type=6 (RGBA), comp=0, filter=0, interlace=0
    ihdr = _png_chunk(
        b"IHDR",
        struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0),
    )

    # Build raw scanlines (filter byte 0 + RGBA bytes)
    raw = bytearray()
    for row in pixels:
        raw.append(0)  # filter type 0 (None)
        for r, g, b, a in row:
            raw.extend((r & 0xFF, g & 0xFF, b & 0xFF, a & 0xFF))

    idat = _png_chunk(b"IDAT", zlib.compress(bytes(raw), level=9))
    iend = _png_chunk(b"IEND", b"")

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(PNG_SIGNATURE + ihdr + idat + iend)


# --------------------------------------------------------------------------------------
# Color helpers
# --------------------------------------------------------------------------------------


def hex_to_rgba(hex_color: Optional[str]) -> Tuple[int, int, int, int]:
    """Convert '#rrggbb' or None to (r,g,b,a). Black and None become transparent."""
    if hex_color is None:
        return (0, 0, 0, 0)
    h = hex_color.lstrip("#").strip().lower()
    if not h or h in ("0", "00", "000", "000000"):
        return (0, 0, 0, 0)
    if len(h) == 3:  # #rgb shorthand
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return (0, 0, 0, 0)
    r = int(h[0:2], 16)
    g = int(h[2:4], 16)
    b = int(h[4:6], 16)
    return (r, g, b, 255)


def grid_to_pixels(
    grid: List[str], palette: dict
) -> List[List[Tuple[int, int, int, int]]]:
    """Convert list of equal-length strings + palette map into 2D RGBA pixels."""
    if not grid:
        raise ValueError("Empty grid")
    width = len(grid[0])
    if any(len(row) != width for row in grid):
        raise ValueError("All rows in grid must have identical length")

    pixels: List[List[Tuple[int, int, int, int]]] = []
    for row in grid:
        pixel_row: List[Tuple[int, int, int, int]] = []
        for ch in row:
            color = palette.get(ch)
            pixel_row.append(hex_to_rgba(color))
        pixels.append(pixel_row)
    return pixels


# --------------------------------------------------------------------------------------
# Sprite definitions (pixel art via character grids for clarity and editability)
# --------------------------------------------------------------------------------------

# Palette key:
#   ' ' or '.' = transparent
#   'O' = body orange (#f3a021)
#   'E' = engine thrust (#ff6b1d)
#   'D' = dark metal / outline / cockpit (#1b2430)

PLAYER_PALETTE = {
    " ": None,
    ".": None,
    "O": "#f3a021",
    "E": "#ff6b1d",
    "D": "#1b2430",
}

# 32x32 top-down player fighter, nose up (low row index = top of image).
# Strong silhouette: pointed nose, swept wings, dual engines, dark cockpit.
PLAYER_GRID: List[str] = [
    # 0
    "                                ",
    # 1
    "               DDD              ",
    # 2
    "              DOOOD             ",
    # 3
    "             DOOOOOD            ",
    # 4
    "            DOOOOOOOD           ",
    # 5
    "           DOOOOOOOOOD          ",
    # 6   solid dark cockpit canopy
    "          DOOOODDDDOOOOD        ",
    # 7
    "         DOOOOD D DOOOOD        ",
    # 8
    "        DOOOO  D D  OOOOD       ",
    # 9
    "       DOOOO   D D   OOOOD      ",
    # 10  cockpit area
    "      DOOOOO   D D   OOOOOD     ",
    # 11
    "     DOOOOOO   D D   OOOOOOD    ",
    # 12  wing roots + body
    "    DOOOOOOO   D D   OOOOOOOD   ",
    # 13
    "   DOOOOOOOO   D D   OOOOOOOOD  ",
    # 14  wide wings (extend further)
    " DDOOOOOOOOO   D D   OOOOOOOO DD",
    # 15  max wingspan
    "DDOOOOOOOOOO   D D   OOOOOOOOOOD",
    # 16
    " DDOOOOOOOOO   D D   OOOOOOOO DD",
    # 17  wing trailing
    "  DOOOOOOOO    D D    OOOOOOOD  ",
    # 18
    "   DOOOOOO     D D     OOOOOOD  ",
    # 19
    "    DOOOO      D D      OOOOD   ",
    # 20  rear body taper
    "      DO        D D        OD   ",
    # 21  engine shoulders (dark frame)
    "     DDD      D D D      DDD    ",
    # 22  top of dual nozzles (dark rim + E)
    "    DDEED    D D D D    DEEDD   ",
    # 23
    "    DEEED   D  D D  D   DEEED   ",
    # 24  bright engine cores
    "   DEEEED   D  D D  D   DEEEED  ",
    # 25
    "   EEEEEE  DD  D D  DD  EEEEEE  ",
    # 26  strong bottom glow
    "  EEEEEEE  E   D D   E  EEEEEEE ",
    # 27
    "  EEEEEEEE E   D D   E EEEEEEEE ",
    # 28
    "   EEEEEEEEEEEEEEEEEEEEEEEEEEE  ",
    # 29
    "    EEEEEEEEEEEEEEEEEEEEEEEE    ",
    # 30
    "      EEEEEEEEEEEEEEEEEEE       ",
    # 31
    "         EEEEEEEEEEEEE          ",
]


# Enemy needle: red dart shape pointing DOWN (sharp tip at high row indices).
# Palette:
#   ' ' / '.' = transparent
#   'R' = body red (#ef5a43)
#   'K' = deep outline (#05070b)

NEEDLE_PALETTE = {
    " ": None,
    ".": None,
    "R": "#ef5a43",
    "K": "#05070b",
}

# 32x32 elongated needle/dart enemy, nose (point) down.
# Long thin body with small fins near the rear (top of sprite).
# Strong dark outline on sides; sharp red tip at bottom.
NEEDLE_GRID: List[str] = [
    # 0  tail / rear fins
    "               KKK              ",
    # 1
    "              K R K             ",
    # 2
    "             K  R  K            ",
    # 3
    "            K   R   K           ",
    # 4  fuselage with side outline
    "             KRRRRRK            ",
    # 5
    "              KRRRK             ",
    # 6
    "               RRR              ",
    # 7
    "              KRRRK             ",
    # 8
    "             KRRRRRK            ",
    # 9  slight widening
    "            K RRRRR K           ",
    # 10
    "            KRRRRRRRK           ",
    # 11
    "           K RRRRRRR K          ",
    # 12
    "           KRRRRRRRRRK          ",
    # 13  mid-body widest
    "          K RRRRRRRRR K         ",
    # 14
    "          KRRRRRRRRRRRK         ",
    # 15
    "         K RRRRRRRRRRR K        ",
    # 16
    "         KRRRRRRRRRRRRRK        ",
    # 17  begin long taper
    "          KRRRRRRRRRRRK         ",
    # 18
    "           KRRRRRRRRRRK         ",
    # 19
    "            KRRRRRRRRRK         ",
    # 20
    "             KRRRRRRRRK         ",
    # 21
    "              KRRRRRRRK         ",
    # 22  strong taper (center column 15)
    "               KRRRRRK          ",
    # 23
    "                KRRRK           ",
    # 24
    "                 KRK            ",
    # 25  red point (exactly column 15)
    "               R                ",
    # 26
    "               R                ",
    # 27  final red tip
    "               R                ",
    # 28  dark cap at tip
    "               K                ",
    # 29
    "                                ",
    # 30
    "                                ",
    # 31
    "                                ",
]


# Blaster projectile 8x8 cyan energy bolt.
# Palette:
#   ' ' = transparent
#   'C' = bright center (#4fe3d6)
#   'B' = border (#1a9e93)

BLASTER_PALETTE = {
    " ": None,
    ".": None,
    "C": "#4fe3d6",
    "B": "#1a9e93",
}

# Compact glowing energy bolt, vertically oriented with clear bright core.
BLASTER_GRID: List[str] = [
    "   BB   ",
    "  BBBB  ",
    " BBBBBB ",
    "BBCCCCBB",
    "BBCCCCBB",
    " BBBBBB ",
    "  BBBB  ",
    "   BB   ",
]


# --------------------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------------------

SPRITES: List[Tuple[str, int, int, List[str], dict]] = [
    ("ship_player.png", 32, 32, PLAYER_GRID, PLAYER_PALETTE),
    ("ship_enemy_needle.png", 32, 32, NEEDLE_GRID, NEEDLE_PALETTE),
    ("proj_blaster.png", 8, 8, BLASTER_GRID, BLASTER_PALETTE),
]


def main() -> None:
    out_dir = Path("public/assets/sprites")

    for filename, w, h, grid, palette in SPRITES:
        pixels = grid_to_pixels(grid, palette)
        out_path = out_dir / filename
        write_rgba_png(out_path, w, h, pixels)
        print(f"Wrote {out_path} ({w}x{h})")

    print("Done.")


if __name__ == "__main__":
    main()
