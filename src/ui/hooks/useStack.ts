import { Stack } from '@core/utils/stack';
import { useRef, useSyncExternalStore } from 'react';

/**
 * React-connected LIFO stack hook.
 * Holds a stable `Stack<T>` instance in a ref and automatically triggers component re-renders
 * whenever `push`, `pop`, `remove`, or `reset` mutates the stack.
 */
export function useStack<T>(initialItems?: readonly T[]): Stack<T> {
  const stackRef = useRef<Stack<T> | null>(null);
  if (!stackRef.current) {
    stackRef.current = new Stack<T>(initialItems);
  }
  const stack = stackRef.current;

  useSyncExternalStore(
    stack.subscribe,
    () => stack.version,
    () => stack.version
  );

  return stack;
}
