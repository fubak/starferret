#!/usr/bin/env python3

import argparse
import base64
import json
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests

API_URL = "https://api.retrodiffusion.ai/v1/inferences"


def load_api_key() -> str:
    env_key = os.environ.get("RD_API_KEY")
    if env_key:
        return env_key

    env_file = Path(".env.local")
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("RD_API_KEY="):
                return line.split("=", 1)[1].strip()

    raise RuntimeError("RD_API_KEY not found in environment or .env.local")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate Star Ferret assets from Retro Diffusion manifest")
    parser.add_argument("--manifest", default="scripts/rd_manifest.json")
    parser.add_argument("--pass", dest="pass_name", default="pass1", choices=["pass1", "pass2", "all"])
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--max", type=int, default=0, help="max assets to generate (0 = all)")
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--debug-response", action="store_true")
    return parser.parse_args()


def load_manifest(path: Path) -> Dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if "passes" not in data:
        raise RuntimeError("manifest missing 'passes'")
    return data


def selected_items(manifest: Dict[str, Any], pass_name: str) -> List[Dict[str, Any]]:
    if pass_name == "all":
        return list(manifest["passes"].get("pass1", [])) + list(manifest["passes"].get("pass2", []))
    return list(manifest["passes"].get(pass_name, []))


def payload_for(item: Dict[str, Any]) -> Dict[str, Any]:
    payload = {
        "width": item["width"],
        "height": item["height"],
        "prompt": item["prompt"],
        "prompt_style": item["prompt_style"],
        "num_images": 1,
    }
    if item.get("remove_bg") is True:
        payload["remove_bg"] = True
    if item.get("return_spritesheet") is True:
        payload["return_spritesheet"] = True
    return payload


def iter_strings(obj: Any):
    if isinstance(obj, dict):
        for value in obj.values():
            yield from iter_strings(value)
    elif isinstance(obj, list):
        for value in obj:
            yield from iter_strings(value)
    elif isinstance(obj, str):
        yield obj


def maybe_extract_url(data: Dict[str, Any]) -> Optional[str]:
    direct = [
        data.get("image_url"),
        data.get("url"),
        data.get("result_url"),
        data.get("output_url"),
    ]
    for value in direct:
        if isinstance(value, str) and value.startswith("http"):
            return value

    for value in iter_strings(data):
        if value.startswith("http") and any(ext in value.lower() for ext in (".png", ".jpg", ".jpeg", ".webp", "retrodiffusion", "cloudfront")):
            return value
    return None


def try_b64(value: str) -> Optional[bytes]:
    raw = value.strip()
    if not raw:
        return None
    if raw.startswith("data:image") and "," in raw:
        raw = raw.split(",", 1)[1]
    try:
        return base64.b64decode(raw)
    except Exception:
        return None


def maybe_extract_base64(data: Dict[str, Any]) -> Optional[bytes]:
    for key in ("image_base64", "b64", "base64", "b64_json"):
        raw = data.get(key)
        if isinstance(raw, str):
            parsed = try_b64(raw)
            if parsed:
                return parsed

    for value in iter_strings(data):
        parsed = try_b64(value)
        if parsed:
            return parsed
    return None


def write_metadata(path: Path, records: List[Dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": "v1",
        "generatedAt": int(time.time()),
        "records": records,
    }
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def ensure_snake_case(name: str) -> bool:
    return re.match(r"^[a-z0-9_]+$", name) is not None


def dump_debug_response(asset_id: str, data: Dict[str, Any]) -> Path:
    out = Path("src/assets/generated")
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"last_rd_response_{asset_id}.json"
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    return path


def main() -> None:
    args = parse_args()
    manifest_path = Path(args.manifest)
    manifest = load_manifest(manifest_path)
    base_output = Path(manifest.get("base_output", "public/assets/images"))
    items = selected_items(manifest, args.pass_name)

    if args.max and args.max > 0:
        items = items[: args.max]

    if not items:
        print("No assets selected.")
        return

    api_key = ""
    if not args.dry_run:
        api_key = load_api_key()

    metadata: List[Dict[str, Any]] = []
    for idx, item in enumerate(items, start=1):
        asset_id = item["id"]
        if not ensure_snake_case(asset_id):
            raise RuntimeError(f"asset id must be snake_case: {asset_id}")

        output_path = base_output / item["path"]
        output_path.parent.mkdir(parents=True, exist_ok=True)

        if output_path.exists() and not args.force:
            print(f"[{idx}/{len(items)}] skip {asset_id} (exists)")
            metadata.append(
                {
                    "id": asset_id,
                    "category": item["category"],
                    "path": str(output_path).replace("\\", "/"),
                    "width": item["width"],
                    "height": item["height"],
                    "prompt": item["prompt"],
                    "style": item["prompt_style"],
                    "version": manifest.get("version", "v1"),
                    "hasAlpha": bool(item.get("hasAlpha", False)),
                    "status": "skipped",
                }
            )
            continue

        if args.dry_run:
            print(f"[{idx}/{len(items)}] dry-run {asset_id} -> {output_path}")
            metadata.append(
                {
                    "id": asset_id,
                    "category": item["category"],
                    "path": str(output_path).replace("\\", "/"),
                    "width": item["width"],
                    "height": item["height"],
                    "prompt": item["prompt"],
                    "style": item["prompt_style"],
                    "version": manifest.get("version", "v1"),
                    "hasAlpha": bool(item.get("hasAlpha", False)),
                    "status": "dry-run",
                }
            )
            continue

        payload = payload_for(item)
        data: Optional[Dict[str, Any]] = None
        err: Optional[Exception] = None

        for attempt in range(1, args.retries + 1):
            try:
                response = requests.post(
                    API_URL,
                    headers={"X-RD-Token": api_key},
                    json=payload,
                    timeout=120,
                )
                response.raise_for_status()
                data = response.json()
                err = None
                break
            except Exception as exc:
                err = exc
                detail = ""
                if isinstance(exc, requests.HTTPError) and exc.response is not None:
                    body = (exc.response.text or "").strip()
                    if body:
                        detail = f" | response: {body[:800]}"
                print(f"[{idx}/{len(items)}] retry {attempt}/{args.retries} failed for {asset_id}: {exc}{detail}")
                time.sleep(min(3 * attempt, 8))

        if data is None:
            print(f"[{idx}/{len(items)}] FAILED {asset_id}: {err}")
            metadata.append({"id": asset_id, "status": "failed", "error": str(err)})
            continue

        if args.debug_response:
            dbg = dump_debug_response(asset_id, data)
            print(f"[{idx}/{len(items)}] debug response saved: {dbg}")

        content: Optional[bytes] = maybe_extract_base64(data)
        if content is None:
            url = maybe_extract_url(data)
            if url:
                img_resp = requests.get(url, timeout=120)
                img_resp.raise_for_status()
                content = img_resp.content

        if content is None:
            dbg = dump_debug_response(asset_id, data)
            print(f"[{idx}/{len(items)}] FAILED {asset_id}: no image payload in response. Debug: {dbg}")
            metadata.append({"id": asset_id, "status": "failed", "error": "no image payload"})
            continue

        output_path.write_bytes(content)
        print(f"[{idx}/{len(items)}] generated {asset_id} -> {output_path}")

        metadata.append(
            {
                "id": asset_id,
                "category": item["category"],
                "path": str(output_path).replace("\\", "/"),
                "width": item["width"],
                "height": item["height"],
                "prompt": item["prompt"],
                "style": item["prompt_style"],
                "seed": data.get("seed"),
                "version": manifest.get("version", "v1"),
                "hasAlpha": bool(item.get("hasAlpha", False)),
                "status": "generated",
            }
        )

    write_metadata(Path("src/assets/generated/metadata.json"), metadata)
    print(f"Done. records={len(metadata)}")


if __name__ == "__main__":
    main()
