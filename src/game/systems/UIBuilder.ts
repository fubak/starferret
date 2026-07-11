import { ObjectiveStatus } from "./MissionDirector";

export interface HudRefs {
  missionTitle: Phaser.GameObjects.Text;
  salvageText: Phaser.GameObjects.Text;
  objectiveContainer: Phaser.GameObjects.Container;
}

export class UIBuilder {
  constructor(private scene: Phaser.Scene) {}

  buildHUD(): HudRefs {
    const missionTitle = this.scene.add
      .text(24, 24, "", { fontSize: "36px", color: "#f3c969" })
      .setScrollFactor(0)
      .setDepth(80);
    const salvageText = this.scene.add
      .text(720, 24, "", { fontSize: "28px", color: "#f3c969" })
      .setScrollFactor(0)
      .setDepth(80);
    const objectiveContainer = this.scene.add
      .container(24, 80)
      .setScrollFactor(0)
      .setDepth(80);
    return { missionTitle, salvageText, objectiveContainer };
  }

  renderObjectives(
    container: Phaser.GameObjects.Container,
    objectives: ObjectiveStatus[],
  ): void {
    container.removeAll(true);
    objectives.forEach((obj, index) => {
      const line =
        (obj.completed ? "[x] " : "[ ] ") +
        obj.name +
        (obj.target ? " (" + obj.progress + "/" + obj.target + ")" : "");
      const text = this.scene.add.text(0, index * 32, line, {
        fontSize: "28px",
        color: "#ffffff",
      });
      container.add(text);
    });
  }
}
