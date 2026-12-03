import {
  setupNavigationControlListeners,
  useNavigationControls,
} from '@hooks/useNavigationControls';
import { NavigationProvider } from '@providers/NavigationContext';
import { ANDROID_BACK_EVENT } from '@utils/dom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

describe('useNavigationControls / setupNavigationControlListeners', () => {
  it('wires android back event, keyboard shortcuts, and mouse back button', () => {
    const goBack = vi.fn(() => true);
    const listeners = new Map<string, EventListener>();

    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;

    globalThis.window = {
      addEventListener: vi.fn((event: string, handler: EventListener) => {
        listeners.set(event, handler);
      }),
      removeEventListener: vi.fn((event: string) => {
        listeners.delete(event);
      }),
    } as unknown as Window & typeof globalThis;
    globalThis.document = {} as unknown as Document;

    try {
      const cleanup = setupNavigationControlListeners({ goBack });

      expect(listeners.has(ANDROID_BACK_EVENT)).toBe(true);
      expect(listeners.has('keydown')).toBe(true);
      expect(listeners.has('mouseup')).toBe(true);

      // 1. Android back custom event
      const androidEvent = { preventDefault: vi.fn() } as unknown as Event;
      listeners.get(ANDROID_BACK_EVENT)?.(androidEvent);
      expect(goBack).toHaveBeenCalledTimes(1);

      // 2. BrowserBack key
      const browserBackEvent = {
        key: 'BrowserBack',
        altKey: false,
        defaultPrevented: false,
        target: null,
        preventDefault: vi.fn(),
      } as unknown as KeyboardEvent;
      listeners.get('keydown')?.(browserBackEvent);
      expect(goBack).toHaveBeenCalledTimes(2);
      expect(browserBackEvent.preventDefault).toHaveBeenCalledOnce();

      // 3. Alt + ArrowLeft outside editable fields
      const altLeftEvent = {
        key: 'ArrowLeft',
        altKey: true,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        defaultPrevented: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      } as unknown as KeyboardEvent;
      listeners.get('keydown')?.(altLeftEvent);
      expect(goBack).toHaveBeenCalledTimes(3);
      expect(altLeftEvent.preventDefault).toHaveBeenCalledOnce();

      // 4. Alt + ArrowLeft ignored inside INPUT / TEXTAREA / contentEditable
      const inputEvent = {
        key: 'ArrowLeft',
        altKey: true,
        defaultPrevented: false,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      } as unknown as KeyboardEvent;
      listeners.get('keydown')?.(inputEvent);
      expect(goBack).toHaveBeenCalledTimes(3);

      const editableEvent = {
        key: 'ArrowLeft',
        altKey: true,
        defaultPrevented: false,
        target: { tagName: 'DIV', isContentEditable: true },
        preventDefault: vi.fn(),
      } as unknown as KeyboardEvent;
      listeners.get('keydown')?.(editableEvent);
      expect(goBack).toHaveBeenCalledTimes(3);

      // 5. Mouse side back button (button === 3)
      const mouseBackEvent = {
        button: 3,
        preventDefault: vi.fn(),
      } as unknown as MouseEvent;
      listeners.get('mouseup')?.(mouseBackEvent);
      expect(goBack).toHaveBeenCalledTimes(4);
      expect(mouseBackEvent.preventDefault).toHaveBeenCalledOnce();

      // 6. Regular left click (button === 0) ignored
      const leftClickEvent = {
        button: 0,
        preventDefault: vi.fn(),
      } as unknown as MouseEvent;
      listeners.get('mouseup')?.(leftClickEvent);
      expect(goBack).toHaveBeenCalledTimes(4);
      expect(leftClickEvent.preventDefault).not.toHaveBeenCalled();

      // 7. Cleanup detaches listeners
      cleanup();
      expect(listeners.size).toBe(0);
    } finally {
      globalThis.window = originalWindow;
      globalThis.document = originalDocument;
    }
  });

  it('does not call preventDefault when goBack returns false', () => {
    const goBack = vi.fn(() => false);
    const listeners = new Map<string, EventListener>();

    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;

    globalThis.window = {
      addEventListener: vi.fn((event: string, handler: EventListener) => {
        listeners.set(event, handler);
      }),
      removeEventListener: vi.fn(),
    } as unknown as Window & typeof globalThis;
    globalThis.document = {} as unknown as Document;

    try {
      const cleanup = setupNavigationControlListeners({ goBack });

      const mouseBackEvent = {
        button: 3,
        preventDefault: vi.fn(),
      } as unknown as MouseEvent;
      listeners.get('mouseup')?.(mouseBackEvent);

      expect(goBack).toHaveBeenCalledOnce();
      expect(mouseBackEvent.preventDefault).not.toHaveBeenCalled();

      cleanup();
    } finally {
      globalThis.window = originalWindow;
      globalThis.document = originalDocument;
    }
  });

  it('mounts cleanly inside NavigationProvider', () => {
    function Consumer() {
      useNavigationControls();
      return null;
    }

    expect(() =>
      renderToStaticMarkup(
        React.createElement(NavigationProvider, null, React.createElement(Consumer))
      )
    ).not.toThrow();
  });
});
