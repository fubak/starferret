#!/usr/bin/env python3

import json
import os
from pathlib import Path

import requests


API_URL = "https://api.retrodiffusion.ai/v1/inferences"
FALLBACK_COSTS = {
    "animation__8_dir_rotation": 0.25,
}


MANIFEST = [
    {
        "label": "Title logo",
        "style": "rd_pro__typography",
        "count": 1,
        "mode": "direct",
        "payload": {
            "width": 256,
            "height": 128,
            "prompt": "STAR FERRET title logo, retro pixel art sci-fi typography, metallic orange and silver letters, clean readable arcade title, no background",
            "prompt_style": "rd_pro__typography",
            "num_images": 1,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "Main menu key art",
        "style": "rd_pro__scifi",
        "count": 1,
        "mode": "direct",
        "payload": {
            "width": 384,
            "height": 216,
            "prompt": "hero ferret pilot starfighter diving through a glowing nebula canyon, retro pixel art, cinematic composition, strong silhouette, game key art",
            "prompt_style": "rd_pro__scifi",
            "num_images": 1,
            "check_cost": True,
        },
    },
    {
        "label": "Character portraits",
        "style": "rd_pro__default",
        "count": 6,
        "mode": "direct",
        "payload": {
            "width": 192,
            "height": 192,
            "prompt": "anthropomorphic ferret and allied pilot portrait busts for a retro sci-fi shooter, orange fur, confident ace-pilot attitude, clean outlines, dialogue portrait framing",
            "prompt_style": "rd_pro__default",
            "num_images": 6,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "Mission backgrounds",
        "style": "rd_plus__environment",
        "count": 18,
        "mode": "direct",
        "payload": {
            "width": 384,
            "height": 216,
            "prompt": "retro pixel art space shooter mission backdrop, mix of alien planets, canyons, nebulae, orbiting stations, dramatic horizon, parallax-friendly composition",
            "prompt_style": "rd_plus__environment",
            "num_images": 18,
            "check_cost": True,
        },
    },
    {
        "label": "UI sheets",
        "style": "rd_pro__ui_panel",
        "count": 2,
        "mode": "direct",
        "payload": {
            "width": 256,
            "height": 256,
            "prompt": "retro sci-fi HUD panels, menu buttons, dialogue boxes, warning frames, clean pixel art UI sheet, orange teal and gunmetal palette",
            "prompt_style": "rd_pro__ui_panel",
            "num_images": 2,
            "check_cost": True,
        },
    },
    {
        "label": "HUD and gameplay icons",
        "style": "rd_plus__skill_icon",
        "count": 12,
        "mode": "direct",
        "payload": {
            "width": 64,
            "height": 64,
            "prompt": "retro pixel art gameplay icon for lasers missiles boost shield health scrap bombs objective warning and upgrade systems",
            "prompt_style": "rd_plus__skill_icon",
            "num_images": 12,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "Ship rotation sprites",
        "style": "animation__8_dir_rotation",
        "count": 8,
        "mode": "repeat",
        "payload": {
            "width": 80,
            "height": 80,
            "prompt": "sleek retro sci-fi starfighter for top-down space shooter, readable wings and engines, 8 direction rotation sheet",
            "prompt_style": "animation__8_dir_rotation",
            "num_images": 1,
            "check_cost": True,
            "return_spritesheet": True,
        },
    },
    {
        "label": "Boss sprites",
        "style": "rd_pro__isometric",
        "count": 6,
        "mode": "direct",
        "payload": {
            "width": 192,
            "height": 192,
            "prompt": "large retro pixel art boss ship or alien war machine for an isometric top-down shooter, strong silhouette, glowing weak spots",
            "prompt_style": "rd_pro__isometric",
            "num_images": 6,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "VFX animations",
        "style": "animation__vfx",
        "count": 10,
        "mode": "repeat",
        "payload": {
            "width": 64,
            "height": 64,
            "prompt": "retro pixel art vfx for explosions shield hits thrusters plasma charge warp gates and pickup sparkles",
            "prompt_style": "animation__vfx",
            "num_images": 1,
            "check_cost": True,
            "return_spritesheet": True,
        },
    },
    {
        "label": "Terrain tilesets",
        "style": "rd_tile__tileset_advanced",
        "count": 5,
        "mode": "repeat",
        "payload": {
            "width": 32,
            "height": 32,
            "prompt": "alien canyon rock and dust tiles",
            "extra_prompt": "metal station floor and hazard strip transitions",
            "prompt_style": "rd_tile__tileset_advanced",
            "num_images": 1,
            "check_cost": True,
        },
    },
    {
        "label": "Large scene objects",
        "style": "rd_tile__scene_object",
        "count": 12,
        "mode": "direct",
        "payload": {
            "width": 192,
            "height": 192,
            "prompt": "retro pixel art large environmental prop for top-down sci-fi shooter, canyon arch, crystal cluster, alien ruin, wreckage, volcanic vent or hive pod",
            "prompt_style": "rd_tile__scene_object",
            "num_images": 12,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "Prop sheets",
        "style": "rd_fast__game_asset",
        "count": 4,
        "mode": "direct",
        "payload": {
            "width": 256,
            "height": 256,
            "prompt": "retro pixel art asset sheet with rocks crates turrets flora pylons and gates for a top-down space shooter",
            "prompt_style": "rd_fast__game_asset",
            "num_images": 4,
            "check_cost": True,
            "remove_bg": True,
        },
    },
    {
        "label": "Pickups and projectile items",
        "style": "rd_plus__topdown_item",
        "count": 12,
        "mode": "direct",
        "payload": {
            "width": 64,
            "height": 64,
            "prompt": "retro pixel art top-down item or projectile for lasers missiles bombs repair kits power cells scrap and checkpoints",
            "prompt_style": "rd_plus__topdown_item",
            "num_images": 12,
            "check_cost": True,
            "remove_bg": True,
        },
    },
]


def load_api_key() -> str:
    env_key = os.environ.get("RD_API_KEY")
    if env_key:
        return env_key

    env_file = Path(".env.local")
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if line.startswith("RD_API_KEY="):
                return line.split("=", 1)[1].strip()

    raise RuntimeError("RD_API_KEY not found in environment or .env.local")


def fetch_credit_balance(api_key: str) -> dict:
    response = requests.get(
        "https://api.retrodiffusion.ai/v1/inferences/credits",
        headers={"X-RD-Token": api_key},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()


def fetch_cost(api_key: str, item: dict) -> dict:
    response = requests.post(
        API_URL,
        headers={"X-RD-Token": api_key},
        json=item["payload"],
        timeout=60,
    )

    if response.ok:
        data = response.json()
        batch_cost = round(float(data["balance_cost"]), 3)
        total_cost = batch_cost
        if item["mode"] == "repeat":
            total_cost = round(batch_cost * item["count"], 3)
        return {
            "label": item["label"],
            "style": item["style"],
            "count": item["count"],
            "estimate": total_cost,
            "source": "api",
            "status": response.status_code,
        }

    fallback = FALLBACK_COSTS.get(item["style"])
    if fallback is None:
        response.raise_for_status()

    return {
        "label": item["label"],
        "style": item["style"],
        "count": item["count"],
        "estimate": round(fallback * item["count"], 3),
        "source": f"fallback:{response.status_code}",
        "status": response.status_code,
    }


def main() -> None:
    api_key = load_api_key()
    balance = fetch_credit_balance(api_key)
    rows = [fetch_cost(api_key, item) for item in MANIFEST]
    total = round(sum(row["estimate"] for row in rows), 3)
    shortfall = round(max(0.0, total - float(balance["balance"])), 3)

    print("# Retro Diffusion Cost Estimate")
    print()
    print(f"Current balance: ${float(balance['balance']):.3f} ({balance['credits']} credits)")
    print(f"Projected total: ${total:.3f}")
    print(f"Projected shortfall: ${shortfall:.3f}")
    print()
    print("| Category | Style | Count | Estimate (USD) | Source |")
    print("| --- | --- | ---: | ---: | --- |")
    for row in rows:
        print(
            f"| {row['label']} | `{row['style']}` | {row['count']} | "
            f"{row['estimate']:.3f} | {row['source']} |"
        )
    print()
    print("Raw JSON:")
    print(json.dumps({"balance": balance, "rows": rows, "total": total, "shortfall": shortfall}, indent=2))


if __name__ == "__main__":
    main()
