import {
  type CloseRequestedEventLike,
  setupAppLifecycleFlush,
  useAppLifecycleFlush,
} from '@hooks/useAppLifecycleFlush';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

describe('useAppLifecycleFlush / setupAppLifecycleFlush', () => {
  it('flushes on visibilitychange when document becomes hidden and on pagehide', () => {
    const onFlush = vi.fn();
    const windowListeners = new Map<string, EventListener>();
    const documentListeners = new Map<string, EventListener>();

    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;

    let isHidden = false;
    globalThis.window = {
      addEventListener: vi.fn((event: string, handler: EventListener) => {
        windowListeners.set(event, handler);
      }),
      removeEventListener: vi.fn((event: string) => {
        windowListeners.delete(event);
      }),
    } as unknown as Window & typeof globalThis;

    globalThis.document = {
      get hidden() {
        return isHidden;
      },
      addEventListener: vi.fn((event: string, handler: EventListener) => {
        documentListeners.set(event, handler);
      }),
      removeEventListener: vi.fn((event: string) => {
        documentListeners.delete(event);
      }),
    } as unknown as Document;

    try {
      const cleanup = setupAppLifecycleFlush({
        onFlush,
        subscribeWindowClose: async () => () => {},
      });

      expect(documentListeners.has('visibilitychange')).toBe(true);
      expect(windowListeners.has('pagehide')).toBe(true);

      // Visible -> ignored
      isHidden = false;
      documentListeners.get('visibilitychange')?.({} as Event);
      expect(onFlush).not.toHaveBeenCalled();

      // Hidden -> flushed
      isHidden = true;
      documentListeners.get('visibilitychange')?.({} as Event);
      expect(onFlush).toHaveBeenCalledTimes(1);

      // pagehide -> flushed
      windowListeners.get('pagehide')?.({} as Event);
      expect(onFlush).toHaveBeenCalledTimes(2);

      // Cleanup detaches all listeners
      cleanup();
      expect(documentListeners.size).toBe(0);
      expect(windowListeners.size).toBe(0);
    } finally {
      globalThis.window = originalWindow;
      globalThis.document = originalDocument;
    }
  });

  it('intercepts desktop window close, awaits onFlush, then closes without looping', async () => {
    const flushDeferred = { resolve: () => {} };
    const onFlush = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          flushDeferred.resolve = resolve;
        })
    );
    const closeWindow = vi.fn(async () => {});
    const unlisten = vi.fn();

    let closeHandler: ((event: CloseRequestedEventLike) => Promise<void> | void) | null = null;

    const cleanup = setupAppLifecycleFlush({
      onFlush,
      closeWindow,
      subscribeWindowClose: async (handler) => {
        closeHandler = handler;
        return unlisten;
      },
    });

    await Promise.resolve();
    expect(closeHandler).not.toBeNull();

    const firstEvent: CloseRequestedEventLike = { preventDefault: vi.fn() };
    const closePromise = (closeHandler as unknown as (e: CloseRequestedEventLike) => Promise<void>)(
      firstEvent
    );

    expect(firstEvent.preventDefault).toHaveBeenCalledOnce();
    expect(onFlush).toHaveBeenCalledOnce();
    expect(closeWindow).not.toHaveBeenCalled();

    // Second close event while already closing should not preventDefault or re-flush
    const secondEvent: CloseRequestedEventLike = { preventDefault: vi.fn() };
    await (closeHandler as unknown as (e: CloseRequestedEventLike) => Promise<void>)(secondEvent);
    expect(secondEvent.preventDefault).not.toHaveBeenCalled();
    expect(onFlush).toHaveBeenCalledOnce();

    // Complete flush -> window closes
    flushDeferred.resolve();
    await closePromise;
    expect(closeWindow).toHaveBeenCalledOnce();

    cleanup();
    expect(unlisten).toHaveBeenCalledOnce();
  });

  it('still closes desktop window when onFlush rejects', async () => {
    const onFlush = vi.fn(async () => {
      throw new Error('IPC error');
    });
    const closeWindow = vi.fn(async () => {});
    let closeHandler: ((event: CloseRequestedEventLike) => Promise<void> | void) | null = null;

    const cleanup = setupAppLifecycleFlush({
      onFlush,
      closeWindow,
      subscribeWindowClose: async (handler) => {
        closeHandler = handler;
        return () => {};
      },
    });

    await Promise.resolve();
    const closeEvent: CloseRequestedEventLike = { preventDefault: vi.fn() };
    await (closeHandler as unknown as (e: CloseRequestedEventLike) => Promise<void>)(closeEvent);

    expect(closeEvent.preventDefault).toHaveBeenCalledOnce();
    expect(closeWindow).toHaveBeenCalledOnce();
    cleanup();
  });

  it('unsubscribes immediately if cleanup runs before async window listener resolves', async () => {
    const unlisten = vi.fn();
    const subscribeDeferred = { resolve: (_fn: () => void) => {} };

    const cleanup = setupAppLifecycleFlush({
      onFlush: vi.fn(),
      subscribeWindowClose: () =>
        new Promise((resolve) => {
          subscribeDeferred.resolve = resolve;
        }),
    });

    cleanup();
    subscribeDeferred.resolve(unlisten);
    await Promise.resolve();
    await Promise.resolve();

    expect(unlisten).toHaveBeenCalledOnce();
  });

  it('mounts useAppLifecycleFlush cleanly', () => {
    function Consumer() {
      useAppLifecycleFlush(vi.fn());
      return null;
    }

    expect(() => renderToStaticMarkup(React.createElement(Consumer))).not.toThrow();
  });
});
