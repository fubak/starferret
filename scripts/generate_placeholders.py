"""Generate placeholder pixel-art assets for Star Ferret when RD API is unavailable."""
import math
import os
import random
from pathlib import Path
from PIL import Image, ImageDraw

BASE = Path("public/assets/images")


def ensure(path: str):
    p = BASE / path
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def draw_ship(w, h, colors, facing_up=True):
    """Draw a simple top-down spaceship."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2
    hull_color, accent_color, engine_color = colors

    if facing_up:
        # Nose
        d.polygon([(cx, 2), (cx - w // 4, h // 3), (cx + w // 4, h // 3)], fill=hull_color)
        # Body
        d.rectangle([cx - w // 3, h // 3, cx + w // 3, h * 3 // 4], fill=hull_color)
        # Wings
        d.polygon([(cx - w // 3, h // 2), (2, h * 2 // 3), (cx - w // 4, h * 3 // 4)], fill=accent_color)
        d.polygon([(cx + w // 3, h // 2), (w - 3, h * 2 // 3), (cx + w // 4, h * 3 // 4)], fill=accent_color)
        # Engine glow
        d.ellipse([cx - w // 5, h * 3 // 4, cx + w // 5, h - 2], fill=engine_color)
    else:
        # Nose pointing down
        d.polygon([(cx, h - 3), (cx - w // 4, h * 2 // 3), (cx + w // 4, h * 2 // 3)], fill=hull_color)
        # Body
        d.rectangle([cx - w // 3, h // 4, cx + w // 3, h * 2 // 3], fill=hull_color)
        # Wings
        d.polygon([(cx - w // 3, h // 2), (2, h // 3), (cx - w // 4, h // 4)], fill=accent_color)
        d.polygon([(cx + w // 3, h // 2), (w - 3, h // 3), (cx + w // 4, h // 4)], fill=accent_color)
        # Engine glow
        d.ellipse([cx - w // 5, 2, cx + w // 5, h // 4], fill=engine_color)

    return img


def draw_turret(w, h, colors):
    """Draw a circular turret."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2
    hull_color, accent_color, _ = colors
    # Base circle
    r = min(w, h) // 2 - 2
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hull_color)
    # Inner ring
    r2 = r * 2 // 3
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=accent_color)
    # Barrel
    d.rectangle([cx - 2, cy - r - 2, cx + 2, cy], fill=(200, 200, 220, 255))
    return img


def draw_boss(w, h):
    """Draw a large boss ship."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2
    # Main hull
    d.rounded_rectangle([20, 30, w - 20, h - 20], radius=12, fill=(80, 80, 100, 255))
    # Wings
    d.polygon([(20, cy), (4, cy + 40), (4, cy - 40)], fill=(60, 60, 80, 255))
    d.polygon([(w - 20, cy), (w - 4, cy + 40), (w - 4, cy - 40)], fill=(60, 60, 80, 255))
    # Bridge
    d.rounded_rectangle([cx - 20, 40, cx + 20, cy - 10], radius=6, fill=(100, 100, 120, 255))
    # Core (weak point - glowing red)
    d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=(255, 60, 40, 255))
    d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(255, 180, 80, 255))
    # Engine array
    for offset in [-30, -10, 10, 30]:
        d.ellipse([cx + offset - 5, h - 25, cx + offset + 5, h - 15], fill=(80, 160, 255, 255))
    return img


def draw_projectile(w, h, color, style="bolt"):
    """Draw a projectile sprite."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2

    if style == "bolt":
        # Glowing bolt
        r = min(w, h) // 2 - 1
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
        r2 = r * 2 // 3
        bright = tuple(min(255, c + 80) for c in color[:3]) + (255,)
        d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=bright)
    elif style == "missile":
        # Missile body
        d.rectangle([cx - 3, 2, cx + 3, h - 4], fill=(220, 220, 230, 255))
        d.polygon([(cx, 0), (cx - 3, 6), (cx + 3, 6)], fill=(220, 220, 230, 255))
        # Fins
        d.polygon([(cx - 3, h - 8), (cx - 6, h - 2), (cx - 3, h - 2)], fill=(180, 180, 190, 255))
        d.polygon([(cx + 3, h - 8), (cx + 6, h - 2), (cx + 3, h - 2)], fill=(180, 180, 190, 255))
        # Exhaust
        d.ellipse([cx - 4, h - 6, cx + 4, h], fill=(255, 160, 40, 255))
    elif style == "beam":
        # Thin beam
        d.rectangle([cx - 2, 0, cx + 2, h], fill=color)
        bright = tuple(min(255, c + 100) for c in color[:3]) + (255,)
        d.rectangle([cx - 1, 0, cx + 1, h], fill=bright)
    elif style == "bomb":
        r = min(w, h) // 2 - 2
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
        # Fuse
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(255, 200, 50, 255))

    return img


def draw_pickup(w, h, color):
    """Draw a pickup orb."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2
    r = min(w, h) // 2 - 2
    # Outer glow
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    # Inner bright
    r2 = r * 2 // 3
    bright = tuple(min(255, c + 60) for c in color[:3]) + (255,)
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=bright)
    # Core
    r3 = r // 3
    d.ellipse([cx - r3, cy - r3, cx + r3, cy + r3], fill=(255, 255, 255, 240))
    return img


def draw_explosion_sheet(frame_w, frame_h, num_frames):
    """Draw an explosion animation strip."""
    img = Image.new("RGBA", (frame_w * num_frames, frame_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    for i in range(num_frames):
        cx = i * frame_w + frame_w // 2
        cy = frame_h // 2
        t = i / (num_frames - 1)  # 0..1 progress

        # Expanding ring
        r = int(4 + t * (frame_w // 2 - 6))
        alpha = int(255 * (1.0 - t * 0.7))

        # Outer fire
        fire_r, fire_g = int(255 * (1 - t * 0.3)), int(200 * (1 - t * 0.6))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(fire_r, fire_g, 40, alpha))
        # Inner bright
        r2 = max(1, int(r * 0.6))
        d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=(255, 255, 200, min(255, alpha + 40)))

        # Debris particles
        random.seed(42 + i)
        for _ in range(3 + i * 2):
            angle = random.uniform(0, math.tau)
            dist = random.uniform(r * 0.3, r * 0.9)
            px = int(cx + math.cos(angle) * dist)
            py = int(cy + math.sin(angle) * dist)
            pr = random.randint(1, 3)
            if 0 <= px - pr and px + pr < frame_w * num_frames and 0 <= py - pr and py + pr < frame_h:
                d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(255, fire_g, 30, alpha))

    return img


def draw_spark_sheet(frame_w, frame_h, num_frames):
    """Draw a hit spark animation strip."""
    img = Image.new("RGBA", (frame_w * num_frames, frame_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    for i in range(num_frames):
        cx = i * frame_w + frame_w // 2
        cy = frame_h // 2
        t = i / max(1, num_frames - 1)
        r = int(3 + t * (frame_w // 3))
        alpha = int(255 * (1.0 - t * 0.8))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 220, alpha))
        r2 = max(1, r // 2)
        d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=(255, 255, 255, min(255, alpha + 30)))

    return img


def draw_background(w, h, palette, layer):
    """Draw a tileable background layer."""
    img = Image.new("RGBA", (w, h), palette["base"])
    d = ImageDraw.Draw(img)

    random.seed(hash(str(palette) + layer))

    if layer == "far":
        # Stars
        for _ in range(60):
            x = random.randint(0, w - 1)
            y = random.randint(0, h - 1)
            brightness = random.randint(120, 255)
            size = random.randint(1, 2)
            d.ellipse([x, y, x + size, y + size], fill=(brightness, brightness, brightness + random.randint(-20, 20), 255))
        # Nebula clouds
        for _ in range(4):
            cx = random.randint(0, w)
            cy = random.randint(0, h)
            r = random.randint(30, 80)
            color = palette.get("nebula", (60, 40, 80, 30))
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)

    elif layer == "mid":
        img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        # Structures/terrain
        for _ in range(5):
            x = random.randint(0, w - 40)
            y = random.randint(0, h - 40)
            sw = random.randint(20, 60)
            sh = random.randint(30, 80)
            color = palette.get("structure", (80, 80, 100, 120))
            d.rounded_rectangle([x, y, x + sw, y + sh], radius=4, fill=color)
            # Detail lines
            for _ in range(2):
                ly = y + random.randint(4, max(5, sh - 4))
                d.line([x + 2, ly, x + sw - 2, ly], fill=palette.get("detail", (100, 120, 140, 100)), width=1)

    elif layer == "near":
        img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        # Near debris/particles
        for _ in range(8):
            x = random.randint(0, w)
            y = random.randint(0, h)
            r = random.randint(3, 12)
            color = palette.get("debris", (100, 100, 120, 80))
            d.ellipse([x - r, y - r, x + r, y + r], fill=color)

    return img


def main():
    # Ships
    player_colors = ((220, 140, 40, 255), (180, 100, 30, 255), (80, 160, 255, 255))
    draw_ship(64, 64, player_colors, facing_up=True).save(ensure("ships/ship_player.png"))

    enemy_specs = {
        "ship_enemy_needle": (48, 48, ((180, 40, 40, 255), (140, 30, 30, 255), (255, 80, 40, 255))),
        "ship_enemy_pike": (48, 48, ((200, 50, 50, 255), (255, 100, 100, 255), (255, 120, 40, 255))),
        "ship_enemy_bramble": (56, 56, ((60, 100, 60, 255), (80, 140, 80, 255), (200, 160, 40, 255))),
        "ship_enemy_sniper": (48, 48, ((140, 80, 200, 255), (180, 120, 240, 255), (200, 100, 255, 255))),
        "ship_enemy_scarab": (32, 32, ((80, 200, 80, 255), (120, 240, 120, 255), (60, 255, 60, 255))),
        "ship_enemy_crown": (56, 56, ((200, 180, 60, 255), (240, 220, 100, 255), (255, 200, 60, 255))),
        "ship_enemy_engineer": (48, 48, ((60, 180, 200, 255), (80, 220, 240, 255), (40, 200, 255, 255))),
    }
    for name, (w, h, colors) in enemy_specs.items():
        draw_ship(w, h, colors, facing_up=False).save(ensure(f"ships/{name}.png"))

    draw_turret(48, 48, ((100, 110, 160, 255), (140, 150, 200, 255), (80, 120, 255, 255))).save(ensure("ships/ship_enemy_turret.png"))

    # Boss
    draw_boss(192, 192).save(ensure("bosses/boss_corsair_carrier.png"))
    draw_pickup(32, 32, (255, 60, 40, 255)).save(ensure("bosses/boss_weakpoint.png"))

    # Projectiles
    draw_projectile(16, 16, (80, 200, 255, 255), "bolt").save(ensure("projectiles/proj_player_blast.png"))
    draw_projectile(24, 24, (120, 180, 255, 255), "bolt").save(ensure("projectiles/proj_player_charge.png"))
    draw_projectile(16, 24, (255, 160, 40, 255), "missile").save(ensure("projectiles/proj_player_missile.png"))
    draw_projectile(12, 12, (80, 255, 120, 255), "bolt").save(ensure("projectiles/proj_drone_bolt.png"))
    draw_projectile(12, 16, (255, 60, 40, 255), "bolt").save(ensure("projectiles/proj_enemy_laser.png"))
    draw_projectile(16, 16, (180, 60, 255, 255), "bolt").save(ensure("projectiles/proj_enemy_plasma.png"))
    draw_projectile(20, 20, (200, 100, 40, 255), "bomb").save(ensure("projectiles/proj_enemy_bomb.png"))
    draw_projectile(16, 16, (255, 180, 40, 255), "bolt").save(ensure("projectiles/proj_boss_flak.png"))
    draw_projectile(8, 32, (180, 80, 255, 255), "beam").save(ensure("projectiles/proj_sniper_beam.png"))
    draw_turret(32, 32, ((60, 180, 80, 255), (80, 220, 100, 255), (40, 255, 60, 255))).save(ensure("projectiles/support_drone.png"))

    # Pickups
    draw_pickup(24, 24, (255, 60, 60, 255)).save(ensure("pickups/pickup_hull.png"))
    draw_pickup(24, 24, (60, 120, 255, 255)).save(ensure("pickups/pickup_shield.png"))
    draw_pickup(24, 24, (255, 220, 40, 255)).save(ensure("pickups/pickup_boost.png"))
    draw_pickup(24, 24, (255, 180, 40, 255)).save(ensure("pickups/pickup_salvage.png"))
    draw_pickup(24, 24, (60, 220, 100, 255)).save(ensure("pickups/pickup_support.png"))
    draw_pickup(24, 24, (240, 240, 255, 255)).save(ensure("pickups/pickup_score.png"))

    # FX
    draw_explosion_sheet(64, 64, 6).save(ensure("fx/fx_explosion.png"))
    draw_spark_sheet(32, 32, 4).save(ensure("fx/fx_hit_spark.png"))
    draw_spark_sheet(16, 16, 4).save(ensure("fx/fx_muzzle_flash.png"))

    # Backgrounds
    bg_palettes = {
        "border_orbit": {"base": (10, 8, 24, 255), "nebula": (40, 20, 80, 35), "structure": (60, 65, 90, 130), "detail": (80, 100, 140, 110), "debris": (70, 75, 100, 90)},
        "glass_canyon": {"base": (8, 16, 28, 255), "nebula": (30, 60, 100, 35), "structure": (60, 90, 130, 130), "detail": (80, 140, 200, 110), "debris": (100, 160, 220, 80)},
        "verdant_monolith": {"base": (8, 20, 12, 255), "nebula": (20, 60, 30, 40), "structure": (40, 80, 50, 130), "detail": (60, 120, 70, 110), "debris": (80, 140, 60, 90)},
        "nebula_graveyard": {"base": (12, 14, 20, 255), "nebula": (20, 50, 60, 40), "structure": (50, 60, 70, 120), "detail": (70, 90, 100, 100), "debris": (60, 70, 80, 90)},
        "magma_hive": {"base": (24, 10, 8, 255), "nebula": (80, 30, 10, 40), "structure": (100, 60, 40, 130), "detail": (140, 80, 40, 120), "debris": (200, 100, 30, 80)},
        "citadel_run": {"base": (16, 8, 12, 255), "nebula": (60, 20, 30, 35), "structure": (80, 50, 60, 140), "detail": (120, 60, 50, 120), "debris": (140, 60, 40, 90)},
    }
    for mission_id, palette in bg_palettes.items():
        for layer in ("far", "mid", "near"):
            draw_background(256, 512, palette, layer).save(ensure(f"backgrounds/bg_{mission_id}_{layer}.png"))

    print("All placeholder assets generated successfully!")


if __name__ == "__main__":
    main()
