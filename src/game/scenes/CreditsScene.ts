import Phaser from "phaser";

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super("Credits");
  }

  create(data?: { ending?: boolean }): void {
    const passed = (this.scene.settings.data as { ending?: boolean } | undefined) ?? data;
    const ending = passed?.ending === true;
    this.add.image(480, 270, ending ? "bg_citadel_run_near" : "bg_nebula_graveyard_far").setDisplaySize(960, 540).setTint(ending ? 0x9a7650 : 0x52606c);
    this.add.rectangle(480, 270, 960, 540, 0x02050a, 0.76);
    this.add.text(480, 72, ending ? "ARMADA FALLEN" : "STAR FERRET", { fontFamily: "monospace", fontSize: ending ? "38px" : "46px", color: "#f3c969", letterSpacing: 5 }).setOrigin(0.5);
    this.add.text(480, 172,
      ending
        ? "The Umber Regent is gone. Across the frontier,\nthe Crown Armada's signal towers fall silent.\n\nKite, Mica, and Bramble form on Sable's wings.\nThe war is over. The next flight is their own.\n\nSTAR FERRET WILL RETURN"
        : "An original browser rail shooter inspired by the\nflight-combat grammar of 1990s console classics.\n\nOriginal cast, ships, missions, dialogue, and world.\nBuilt with Phaser, TypeScript, and procedural audio.",
      { fontFamily: "monospace", fontSize: "15px", color: "#d7dde1", align: "center", lineSpacing: 8 },
    ).setOrigin(0.5, 0);
    if (ending) {
      [-1, 0, 1].forEach((offset, index) => {
        const craft = this.add.image(480 + offset * 105, 460 + Math.abs(offset) * 20, "ship_player_hd")
          .setDisplaySize(index === 1 ? 84 : 66, index === 1 ? 84 : 66)
          .setTint([0x55e8ff, 0xf3c969, 0x72ef9d][index]);
        this.tweens.add({ targets: craft, y: craft.y - 24, duration: 1200 + index * 180, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      });
    }
    const back = this.add.text(480, 424, "[ RETURN TO ROUTE MAP ]", { fontFamily: "monospace", fontSize: "14px", color: "#55e8ff", letterSpacing: 2 })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on("pointerover", () => back.setColor("#ffffff"));
    back.on("pointerout", () => back.setColor("#55e8ff"));
    back.on("pointerup", () => this.scene.start("MainMenu"));
    this.input.keyboard?.once("keydown-ESC", () => this.scene.start("MainMenu"));
    (window as any).__SF_CREDITS = { ending };
  }
}
