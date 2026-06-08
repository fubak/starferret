import Phaser from 'phaser'

export class MissionBanner extends Phaser.GameObjects.Container {
  private bg!: Phaser.GameObjects.Rectangle
  private label!: Phaser.GameObjects.Text

  constructor(scene: Phaser.Scene) {
    super(scene, 240, -40)
    this.bg = scene.add.rectangle(0, 0, 300, 36, 0x1b2430, 0.85).setScrollFactor(0)
    this.label = scene.add.text(0, 0, '', { fontSize: '20px', color: '#f3c969', fontFamily: 'monospace' }).setOrigin(0.5).setScrollFactor(0)
    this.add([this.bg, this.label])
    this.setScrollFactor(0).setDepth(90)
    scene.add.existing(this)
  }

  show(missionName: string): void {
    this.scene.tweens.killTweensOf(this)
    this.label.setText(missionName)
    this.setY(-40)
    this.scene.tweens.add({
      targets: this,
      y: 24,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        this.scene.time.delayedCall(2000, () => {
          this.scene.tweens.add({ targets: this, y: -40, duration: 300, ease: 'Power2' })
        })
      }
    })
  }
}
