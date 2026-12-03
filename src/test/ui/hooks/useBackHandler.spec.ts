import { useBackHandler } from '@hooks/useBackHandler';
import { NavigationProvider } from '@providers/NavigationContext';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

describe('useBackHandler', () => {
  it('renders safely when used outside NavigationProvider', () => {
    function StandaloneOverlay() {
      useBackHandler(true, vi.fn());
      return React.createElement('div', null, 'overlay');
    }

    expect(() => renderToStaticMarkup(React.createElement(StandaloneOverlay))).not.toThrow();
  });

  it('renders safely inside NavigationProvider when active and inactive', () => {
    function ManagedOverlay({ isOpen }: { readonly isOpen: boolean }) {
      useBackHandler(isOpen, vi.fn());
      return React.createElement('div', null, isOpen ? 'open' : 'closed');
    }

    const openMarkup = renderToStaticMarkup(
      React.createElement(
        NavigationProvider,
        null,
        React.createElement(ManagedOverlay, { isOpen: true })
      )
    );
    expect(openMarkup).toContain('open');

    const closedMarkup = renderToStaticMarkup(
      React.createElement(
        NavigationProvider,
        null,
        React.createElement(ManagedOverlay, { isOpen: false })
      )
    );
    expect(closedMarkup).toContain('closed');
  });
});
