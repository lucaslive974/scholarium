import { NavigationHistory } from '@core/utils/navigationHistory';
import { describe, expect, it, vi } from 'vitest';

describe('NavigationHistory', () => {
  it('initializes with root items and tracks current, previous, canGoBack, and canGoForward', () => {
    const history = new NavigationHistory<string>(['library']);
    expect(history.current).toBe('library');
    expect(history.previous).toBeUndefined();
    expect(history.canGoBack).toBe(false);
    expect(history.canGoForward).toBe(false);
    expect(history.version).toBe(0);
  });

  it('pushes views, ignores duplicate top, and clears forward stack on new push', () => {
    const history = new NavigationHistory<string>(['library']);
    const listener = vi.fn();
    const unsubscribe = history.subscribe(listener);

    expect(history.push('reader')).toBe(true);
    expect(history.current).toBe('reader');
    expect(history.previous).toBe('library');
    expect(history.canGoBack).toBe(true);
    expect(history.canGoForward).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    // Duplicate top ignored
    expect(history.push('reader')).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    // Go back moves reader to next stack
    expect(history.goBack()).toBe(true);
    expect(history.current).toBe('library');
    expect(history.canGoBack).toBe(false);
    expect(history.canGoForward).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);

    // Pushing a new view clears the forward stack
    expect(history.push('settings')).toBe(true);
    expect(history.current).toBe('settings');
    expect(history.canGoForward).toBe(false);
    expect(history.goForward()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    history.goBack();
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('supports multi-step goBack and goForward transitions', () => {
    const history = new NavigationHistory<string>(['library']);
    history.push('reader');
    history.push('settings');

    // settings -> reader -> library
    expect(history.goBack()).toBe(true);
    expect(history.current).toBe('reader');
    expect(history.canGoForward).toBe(true);

    expect(history.goBack()).toBe(true);
    expect(history.current).toBe('library');
    expect(history.goBack()).toBe(false);

    // library -> reader -> settings
    expect(history.goForward()).toBe(true);
    expect(history.current).toBe('reader');

    expect(history.goForward()).toBe(true);
    expect(history.current).toBe('settings');
    expect(history.canGoForward).toBe(false);
    expect(history.goForward()).toBe(false);
  });

  it('executes registered back handlers in LIFO order and blocks goForward while overlays are active', () => {
    const history = new NavigationHistory<string>(['library']);
    history.push('reader');
    history.goBack(); // library (with reader in next)
    expect(history.canGoForward).toBe(true);

    const callOrder: string[] = [];
    const lowerHandler = vi.fn(() => {
      callOrder.push('lower');
    });
    const passThroughHandler = vi.fn(() => {
      callOrder.push('passThrough');
      return false;
    });
    const topHandler = vi.fn(() => {
      callOrder.push('top');
    });

    const listener = vi.fn();
    history.subscribe(listener);

    const unregLower = history.registerBackHandler(lowerHandler);
    const unregPassThrough = history.registerBackHandler(passThroughHandler);
    const unregTop = history.registerBackHandler(topHandler);

    // Active overlays enable canGoBack and block canGoForward
    expect(history.canGoBack).toBe(true);
    expect(history.canGoForward).toBe(false);
    expect(history.goForward()).toBe(false);

    // Top handler consumes first
    expect(history.goBack()).toBe(true);
    expect(callOrder).toEqual(['top']);
    expect(lowerHandler).not.toHaveBeenCalled();

    // Unregister top -> passThrough returns false -> falls through to lower
    unregTop();
    unregTop(); // idempotent
    expect(history.goBack()).toBe(true);
    expect(callOrder).toEqual(['top', 'passThrough', 'lower']);

    // Unregister remaining -> overlays cleared, goForward available again
    unregPassThrough();
    unregLower();
    expect(history.canGoBack).toBe(false);
    expect(history.canGoForward).toBe(true);
    expect(history.goForward()).toBe(true);
    expect(history.current).toBe('reader');
  });
});
