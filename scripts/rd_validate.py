#!/usr/bin/env python3

import argparse
import json
import os
import re
import struct
from pathlib import Path
from typing import Dict, List, Tuple


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Validate generated Retro Diffusion assets")
    parser.add_argument("--manifest", default="scripts/rd_manifest.json")
    parser.add_argument("--strict", action="store_true")
    return parser.parse_args()


def png_info(path: Path) -> Tuple[int, int, int]:
    with path.open("rb") as f:
        sig = f.read(8)
        if sig != b"\x89PNG\r\n\x1a\n":
            raise RuntimeError(f"Not a PNG: {path}")
        length = struct.unpack(">I", f.read(4))[0]
        chunk = f.read(4)
        if chunk != b"IHDR":
            raise RuntimeError(f"Malformed PNG IHDR: {path}")
        data = f.read(length)
        width, height, bit_depth, color_type = struct.unpack(">IIBB", data[:10])
        return width, height, color_type


def load_items(manifest_path: Path) -> List[Dict]:
    doc = json.loads(manifest_path.read_text(encoding="utf-8"))
    passes = doc.get("passes", {})
    return list(passes.get("pass1", [])) + list(passes.get("pass2", []))


def main() -> None:
    args = parse_args()
    manifest = Path(args.manifest)
    doc = json.loads(manifest.read_text(encoding="utf-8"))
    base_output = Path(doc.get("base_output", "src/assets/images"))
    items = load_items(manifest)

    missing = []
    invalid_name = []
    wrong_dims = []
    alpha_issues = []

    for item in items:
      path = base_output / item["path"]
      if not path.exists():
        missing.append(str(path))
        continue

      file_name = path.stem
      if re.match(r"^[a-z0-9_]+$", file_name) is None:
        invalid_name.append(str(path))

      try:
        width, height, color_type = png_info(path)
      except Exception as exc:
        wrong_dims.append(f"{path}: {exc}")
        continue

      if width != item["width"] or height != item["height"]:
        wrong_dims.append(f"{path}: expected {item['width']}x{item['height']}, got {width}x{height}")

      wants_alpha = bool(item.get("hasAlpha", False))
      has_alpha = color_type in (4, 6)
      if wants_alpha and not has_alpha:
        alpha_issues.append(f"{path}: expected alpha channel")

    print("# RD Validate")
    print(f"assets: {len(items)}")
    print(f"missing: {len(missing)}")
    print(f"invalid_name: {len(invalid_name)}")
    print(f"wrong_dims: {len(wrong_dims)}")
    print(f"alpha_issues: {len(alpha_issues)}")

    for label, rows in (
      ("missing", missing),
      ("invalid_name", invalid_name),
      ("wrong_dims", wrong_dims),
      ("alpha_issues", alpha_issues),
    ):
      if rows:
        print(f"\n[{label}]")
        for row in rows[:40]:
          print(f"- {row}")

    has_errors = bool(missing or invalid_name or wrong_dims or alpha_issues)
    if args.strict and has_errors:
      raise SystemExit(1)


if __name__ == "__main__":
    main()
