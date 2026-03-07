export class Timer {
  constructor(private duration: number) {}

  isExpired(elapsed: number) {
    return elapsed >= this.duration;
  }
}
