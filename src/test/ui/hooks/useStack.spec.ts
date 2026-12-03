import { useStack } from '@hooks/useStack';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

describe('useStack', () => {
  it('creates a reactive Stack initialized with the provided items', () => {
    function Consumer() {
      const stack = useStack<string>(['library', 'reader']);
      return React.createElement(
        'div',
        null,
        `${stack.peek() ?? 'empty'}-${stack.previous() ?? 'none'}-${stack.size}`
      );
    }

    const markup = renderToStaticMarkup(React.createElement(Consumer));
    expect(markup).toContain('reader-library-2');
  });

  it('defaults to an empty stack when no initial items are provided', () => {
    function Consumer() {
      const stack = useStack<number>();
      return React.createElement('div', null, `size:${stack.size}`);
    }

    const markup = renderToStaticMarkup(React.createElement(Consumer));
    expect(markup).toContain('size:0');
  });
});
