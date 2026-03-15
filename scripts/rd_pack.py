#!/usr/bin/env python3

import argparse
import json
from pathlib import Path
from typing import Dict, List


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pack generated assets into deterministic category atlases (json index)")
    parser.add_argument("--manifest", default="scripts/rd_manifest.json")
    parser.add_argument("--out", default="src/assets/generated/atlases")
    return parser.parse_args()


def load_items(manifest_path: Path) -> Dict:
    doc = json.loads(manifest_path.read_text(encoding="utf-8"))
    items = list(doc.get("passes", {}).get("pass1", [])) + list(doc.get("passes", {}).get("pass2", []))
    return {"doc": doc, "items": items}


def main() -> None:
    args = parse_args()
    source = load_items(Path(args.manifest))
    doc = source["doc"]
    items = source["items"]
    base_output = Path(doc.get("base_output", "src/assets/images"))

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    by_category: Dict[str, List[Dict]] = {}
    for item in items:
        category = item["category"]
        by_category.setdefault(category, []).append(item)

    for category, records in sorted(by_category.items()):
        frames = []
        for record in records:
            asset_path = (base_output / record["path"]).as_posix()
            if not Path(asset_path).exists():
                continue
            frames.append(
                {
                    "id": record["id"],
                    "path": asset_path,
                    "w": record["width"],
                    "h": record["height"],
                }
            )

        payload = {
            "category": category,
            "version": doc.get("version", "v1"),
            "frames": frames,
        }
        (out_dir / f"{category}.atlas.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    normal_jobs = [
        "# Normal map hook list",
        "# Integrate your preferred normal-map generator here.",
    ]
    for category in sorted(by_category.keys()):
        normal_jobs.append(f"atlas:{category} -> normal_map:{category}_normal.png")

    (Path("src/assets/generated") / "normal_map_jobs.txt").write_text("\n".join(normal_jobs), encoding="utf-8")
    print(f"Wrote atlas indices to {out_dir}")


if __name__ == "__main__":
    main()
