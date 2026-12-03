import { Stack } from './stack';

/**
 * Overlay/modal back interceptor.
 * Returning `false` explicitly passes the back event down to lower handlers or the view stack.
 * Returning `true` or `void` marks the back event as consumed.
 */
export type BackHandler = (() => boolean) | (() => void);

/**
 * Reactive navigation history manager combining three internal structures:
 * - `back`: LIFO stack of visited views (root stays at bottom).
 * - `next`: LIFO stack of popped views for forward navigation (cleared on new pushes).
 * - `handlers`: insertion-ordered Set of active overlay back interceptors with O(1) add/delete.
 *
 * Emits a single subscriber notification per atomic operation, ready for `useSyncExternalStore`.
 */
export class NavigationHistory<T> {
  private readonly back: Stack<T>;
  private readonly next = new Stack<T>();
  private readonly handlers = new Set<BackHandler>();
  private readonly listeners = new Set<() => void>();
  private _version = 0;

  constructor(initialItems: readonly T[]) {
    this.back = new Stack<T>(initialItems);
  }

  public get current(): T | undefined {
    return this.back.peek();
  }

  public get previous(): T | undefined {
    return this.back.previous();
  }

  public get canGoBack(): boolean {
    return this.back.size > 1 || this.handlers.size > 0;
  }

  public get canGoForward(): boolean {
    return !this.next.isEmpty && this.handlers.size === 0;
  }

  public get version(): number {
    return this._version;
  }

  public push(item: T): boolean {
    if (this.back.peek() === item) {
      return false;
    }
    this.back.push(item);
    if (!this.next.isEmpty) {
      this.next.reset();
    }
    this.notify();
    return true;
  }

  public goBack(): boolean {
    if (this.runBackHandlers()) {
      return true;
    }
    if (this.back.size <= 1) {
      return false;
    }
    const popped = this.back.pop();
    if (popped !== undefined) {
      this.next.push(popped);
    }
    this.notify();
    return true;
  }

  public goForward(): boolean {
    if (this.handlers.size > 0 || this.next.isEmpty) {
      return false;
    }
    const forward = this.next.pop();
    if (forward === undefined) {
      return false;
    }
    this.back.push(forward);
    this.notify();
    return true;
  }

  public registerBackHandler(handler: BackHandler): () => void {
    this.handlers.add(handler);
    this.notify();

    return () => {
      if (this.handlers.delete(handler)) {
        this.notify();
      }
    };
  }

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private runBackHandlers(): boolean {
    return [...this.handlers].reverse().some((handler) => handler() !== false);
  }

  private notify(): void {
    this._version += 1;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
