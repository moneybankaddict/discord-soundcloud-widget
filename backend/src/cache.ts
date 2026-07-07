export class TimedCache<T> {
  private value: T | null = null;
  private expiresAt = 0;

  public constructor(private readonly ttlMs: number) {}

  public get(now = Date.now()): T | null {
    if (this.value === null || now >= this.expiresAt) {
      return null;
    }

    return this.value;
  }

  public set(value: T, now = Date.now()): void {
    this.value = value;
    this.expiresAt = now + this.ttlMs;
  }

  public clear(): void {
    this.value = null;
    this.expiresAt = 0;
  }
}
