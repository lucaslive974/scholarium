import { Stack } from '@core/utils/stack';
import { describe, expect, it, vi } from 'vitest';

describe('Stack', () => {
  it('initializes empty by default or with initial items', () => {
    const empty = new Stack<string>();
    expect(empty.size).toBe(0);
    expect(empty.isEmpty).toBe(true);
    expect(empty.peek()).toBeUndefined();
    expect(empty.previous()).toBeUndefined();
    expect(empty.items).toEqual([]);

    const seeded = new Stack<string>(['library', 'reader']);
    expect(seeded.size).toBe(2);
    expect(seeded.isEmpty).toBe(false);
    expect(seeded.peek()).toBe('reader');
    expect(seeded.previous()).toBe('library');
    expect(seeded.items).toEqual(['library', 'reader']);
  });

  it('pushes and pops items in LIFO order while updating version and notifying subscribers', () => {
    const stack = new Stack<string>(['library']);
    const listener = vi.fn();
    const unsubscribe = stack.subscribe(listener);

    expect(stack.version).toBe(0);

    stack.push('reader');
    expect(stack.peek()).toBe('reader');
    expect(stack.previous()).toBe('library');
    expect(stack.size).toBe(2);
    expect(stack.version).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    stack.push('settings');
    expect(stack.peek()).toBe('settings');
    expect(stack.previous()).toBe('reader');
    expect(stack.version).toBe(2);
    expect(listener).toHaveBeenCalledTimes(2);

    expect(stack.pop()).toBe('settings');
    expect(stack.peek()).toBe('reader');
    expect(stack.version).toBe(3);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    expect(stack.pop()).toBe('reader');
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('returns undefined and does not notify when popping an empty stack', () => {
    const stack = new Stack<string>();
    const listener = vi.fn();
    stack.subscribe(listener);

    expect(stack.pop()).toBeUndefined();
    expect(stack.version).toBe(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it('removes a specific item and ignores missing items', () => {
    const a = () => {};
    const b = () => {};
    const c = () => {};
    const stack = new Stack([a, b]);
    const listener = vi.fn();
    stack.subscribe(listener);

    expect(stack.remove(c)).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    expect(stack.remove(a)).toBe(true);
    expect(stack.items).toEqual([b]);
    expect(listener).toHaveBeenCalledTimes(1);

    // Idempotent second removal
    expect(stack.remove(a)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('resets stack contents and notifies subscribers', () => {
    const stack = new Stack<string>(['library', 'reader', 'settings']);
    const listener = vi.fn();
    stack.subscribe(listener);

    stack.reset(['library']);
    expect(stack.items).toEqual(['library']);
    expect(stack.size).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    stack.reset();
    expect(stack.isEmpty).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
