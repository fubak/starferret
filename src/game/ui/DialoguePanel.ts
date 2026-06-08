import Phaser from 'phaser'

export interface DialogueLine {
  speakerId?: string
  text: string
}

export class DialoguePanel extends Phaser.GameObjects.Container {
  private bg!: Phaser.GameObjects.Rectangle
  private speakerText!: Phaser.GameObjects.Text
  private bodyText!: Phaser.GameObjects.Text
  private lines: DialogueLine[] = []
  private lineIndex = 0

  constructor(scene: Phaser.Scene) {
    super(scene, 240, 220)
    this.bg = scene.add.rectangle(0, 0, 440, 44, 0x1b2430, 0.9)
    this.speakerText = scene.add.text(-210, -14, '', { fontSize: '11px', color: '#4fe3d6', fontFamily: 'monospace' })
    this.bodyText = scene.add.text(-210, 0, '', { fontSize: '13px', color: '#ffffff', fontFamily: 'monospace', wordWrap: { width: 420 } })
    this.add([this.bg, this.speakerText, this.bodyText])
    this.setScrollFactor(0).setDepth(95).setVisible(false)
    scene.add.existing(this)
  }

  show(lines: DialogueLine[]): void {
    this.scene.input.off('pointerup')
    if (!lines || lines.length === 0) {
      this.hide()
      return
    }
    this.lines = lines
    this.lineIndex = 0
    this.setVisible(true)
    this.showLine()
    this.scene.input.once('pointerup', () => this.advance())
  }

  private showLine(): void {
    const line = this.lines[this.lineIndex]
    if (!line) { this.hide(); return }
    this.speakerText.setText(line.speakerId ? line.speakerId.toUpperCase() + ':' : '')
    this.bodyText.setText(line.text)
  }

  private advance(): void {
    this.lineIndex++
    if (this.lineIndex >= this.lines.length) { this.hide(); return }
    this.showLine()
    this.scene.input.once('pointerup', () => this.advance())
  }

  hide(): void {
    this.scene.input.off('pointerup')
    this.setVisible(false)
    this.lines = []
    this.lineIndex = 0
  }
}
