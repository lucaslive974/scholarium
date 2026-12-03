/**
 * Lightweight observable LIFO stack data structure.
 * Uses native push/pop operations internally and notifies subscribers on mutations,
 * making it easy to bridge directly into React via `useSyncExternalStore`.
 */
export class Stack<T> {
  private readonly data: T[];
  private readonly listeners = new Set<() => void>();
  private _version = 0;
  private snapshot: readonly T[];

  constructor(initialItems: readonly T[] = []) {
    this.data = [...initialItems];
    this.snapshot = [...this.data];
  }

  public get size(): number {
    return this.data.length;
  }

  public get isEmpty(): boolean {
    return this.data.length === 0;
  }

  public get version(): number {
    return this._version;
  }

  public get items(): readonly T[] {
    return this.snapshot;
  }

  public peek(): T | undefined {
    return this.data[this.data.length - 1];
  }

  public previous(): T | undefined {
    return this.data.length > 1 ? this.data[this.data.length - 2] : undefined;
  }

  public push(item: T): void {
    this.data.push(item);
    this.notify();
  }

  public pop(): T | undefined {
    if (this.data.length === 0) {
      return undefined;
    }
    const popped = this.data.pop();
    this.notify();
    return popped;
  }

  public remove(item: T): boolean {
    const index = this.data.lastIndexOf(item);
    if (index === -1) {
      return false;
    }
    this.data.splice(index, 1);
    this.notify();
    return true;
  }

  public reset(items: readonly T[] = []): void {
    this.data.length = 0;
    this.data.push(...items);
    this.notify();
  }

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify(): void {
    this._version += 1;
    this.snapshot = [...this.data];
    for (const listener of this.listeners) {
      listener();
    }
  }
}
