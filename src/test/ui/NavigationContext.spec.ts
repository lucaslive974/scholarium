import type { BookMetadata } from '@domain/BookMetadata';
import { BookFormat } from '@domain/types';
import { NavigationProvider, useNavigation } from '@providers/NavigationContext';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

describe('NavigationContext & useNavigation', () => {
  const dummyBook: BookMetadata = {
    bookHash: 'nav-test-book',
    title: 'The Republic',
    author: 'Plato',
    format: BookFormat.EPUB,
    currentPage: 1,
    totalPages: 300,
    percentage: 0,
    tags: [],
    lastReadAt: new Date(1_700_000_000_000),
    updatedAt: new Date(1_700_000_000_000),
  };

  function ConsumerComponent() {
    const { currentView, previousView, canGoBack, libraryTab, selectedBook } = useNavigation();
    return React.createElement(
      'div',
      { 'data-testid': 'nav-consumer' },
      `${currentView}-${previousView ?? 'none'}-${String(canGoBack)}-${libraryTab}-${selectedBook?.title ?? 'none'}`
    );
  }

  function captureNavigation(props?: {
    readonly initialView?: 'library' | 'reader' | 'settings';
    readonly initialLibraryTab?: 'recents' | 'all' | 'highlights' | 'lists';
  }) {
    let capturedNav: ReturnType<typeof useNavigation> | null = null;
    function ActionTester() {
      capturedNav = useNavigation();
      return null;
    }

    renderToStaticMarkup(
      React.createElement(NavigationProvider, props ?? null, React.createElement(ActionTester))
    );

    if (!capturedNav) {
      throw new Error('capturedNav is null');
    }
    return capturedNav as ReturnType<typeof useNavigation>;
  }

  it('throws error when used outside NavigationProvider', () => {
    expect(() => renderToStaticMarkup(React.createElement(ConsumerComponent))).toThrow(
      'useNavigation must be used within a NavigationProvider'
    );
  });

  it('renders default library view with no previousView, canGoBack false, and recents tab', () => {
    const markup = renderToStaticMarkup(
      React.createElement(NavigationProvider, null, React.createElement(ConsumerComponent))
    );
    expect(markup).toContain('library-none-false-recents-none');
  });

  it('renders custom initial view above library root and custom library tab when provided', () => {
    const markup = renderToStaticMarkup(
      React.createElement(
        NavigationProvider,
        { initialView: 'settings', initialLibraryTab: 'highlights' },
        React.createElement(ConsumerComponent)
      )
    );
    expect(markup).toContain('settings-library-true-highlights-none');
  });

  it('manages view history stack with push, deduplication, and pop via goBack', () => {
    const nav = captureNavigation();

    expect(nav.currentView).toBe('library');
    expect(nav.previousView).toBeNull();
    expect(nav.canGoBack).toBe(false);
    expect(nav.goBack()).toBe(false);

    // library -> reader -> settings
    nav.openReader(dummyBook);
    nav.openReader(dummyBook); // duplicate ignored
    nav.openSettings();
    nav.openSettings(); // duplicate ignored

    // settings -> reader -> library
    expect(nav.goBack()).toBe(true);
    expect(nav.goBack()).toBe(true);
    expect(nav.goBack()).toBe(false);

    // library -> reader -> settings via goForward
    expect(nav.goForward()).toBe(true);
    expect(nav.goForward()).toBe(true);
    expect(nav.goForward()).toBe(false);

    // navigating to library preserves history and clears forward stack
    expect(nav.goBack()).toBe(true); // settings -> reader
    expect(nav.goBack()).toBe(true); // reader -> library
    nav.setCurrentView('settings');
    expect(nav.goForward()).toBe(false);
    nav.setCurrentView('library');
    nav.setCurrentView('library'); // duplicate ignored
    expect(nav.goBack()).toBe(true); // library -> settings
    expect(nav.goBack()).toBe(true); // settings -> root library
    expect(nav.goBack()).toBe(false); // root library -> exit
    nav.setLibraryTab('lists');
  });

  it('pops back to library root when initialized with a non-library view', () => {
    const nav = captureNavigation({ initialView: 'settings' });
    expect(nav.goBack()).toBe(true);
    expect(nav.goBack()).toBe(false);
  });

  it('executes registered back handlers in LIFO order before popping views', () => {
    const nav = captureNavigation();
    nav.openReader(dummyBook);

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

    const unregLower = nav.registerBackHandler(lowerHandler);
    const unregPassThrough = nav.registerBackHandler(passThroughHandler);
    const unregTop = nav.registerBackHandler(topHandler);

    // Top handler consumes first
    expect(nav.goBack()).toBe(true);
    expect(callOrder).toEqual(['top']);
    expect(lowerHandler).not.toHaveBeenCalled();

    // Unregister top -> passThrough returns false -> falls through to lower
    unregTop();
    unregTop(); // idempotent
    expect(nav.goBack()).toBe(true);
    expect(callOrder).toEqual(['top', 'passThrough', 'lower']);

    // Unregister remaining handlers -> pops reader back to library, then root returns false
    unregPassThrough();
    unregLower();
    expect(nav.goBack()).toBe(true);
    expect(nav.goBack()).toBe(false);
  });
});
