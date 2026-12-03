import { useNavigation } from '@providers/NavigationContext';
import {
  ANDROID_BACK_EVENT,
  isBrowser,
  isEditableTarget,
  syncMobileBackNavigation,
} from '@utils/dom';
import { useEffect } from 'react';
import { filter, fromEvent, map, merge } from 'rxjs';

export interface NavigationControlDependencies {
  readonly goBack: () => boolean;
  readonly goForward?: () => boolean;
}

type NavigationDirection = 'back' | 'forward';

interface NavigationTrigger {
  readonly direction: NavigationDirection;
  readonly event: KeyboardEvent | MouseEvent | null;
}

function isPlainAltShortcut(event: KeyboardEvent): boolean {
  return (
    event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !isEditableTarget(event.target)
  );
}

function resolveKeyDirection(event: KeyboardEvent): NavigationDirection | null {
  if (event.key === 'BrowserBack' || (event.key === 'ArrowLeft' && isPlainAltShortcut(event))) {
    return 'back';
  }
  if (event.key === 'BrowserForward' || (event.key === 'ArrowRight' && isPlainAltShortcut(event))) {
    return 'forward';
  }
  return null;
}

/**
 * Attaches global navigation back/forward listeners via RxJS streams:
 * - Android hardware/gesture back event dispatched by ScholariumPlatformPlugin (`scholarium:android-back`)
 * - Keyboard `BrowserBack`/`BrowserForward` and `Alt + ArrowLeft`/`ArrowRight` (outside editable fields)
 * - Mouse side Back (`button === 3`) and Forward (`button === 4`) buttons
 */
export function setupNavigationControlListeners(deps: NavigationControlDependencies): () => void {
  if (!isBrowser()) {
    return () => {};
  }

  const androidBack$ = fromEvent(window, ANDROID_BACK_EVENT).pipe(
    map((): NavigationTrigger => ({ direction: 'back', event: null }))
  );

  const keyNav$ = fromEvent<KeyboardEvent>(window, 'keydown').pipe(
    filter((event) => !event.defaultPrevented),
    map((event): NavigationTrigger | null => {
      const direction = resolveKeyDirection(event);
      return direction ? { direction, event } : null;
    }),
    filter((trigger): trigger is NavigationTrigger => trigger !== null)
  );

  const mouseNav$ = fromEvent<MouseEvent>(window, 'mouseup').pipe(
    map((event): NavigationTrigger | null => {
      if (event.button === 3) return { direction: 'back', event };
      if (event.button === 4) return { direction: 'forward', event };
      return null;
    }),
    filter((trigger): trigger is NavigationTrigger => trigger !== null)
  );

  const subscription = merge(androidBack$, keyNav$, mouseNav$).subscribe(({ direction, event }) => {
    const handled = direction === 'back' ? deps.goBack() : Boolean(deps.goForward?.());
    if (handled) {
      event?.preventDefault();
    }
  });

  return () => {
    subscription.unsubscribe();
  };
}

/**
 * Synchronizes Android native back interception state with `canGoBack` and registers global navigation listeners.
 */
export function useNavigationControls(): void {
  const { canGoBack, goBack, goForward } = useNavigation();

  useEffect(() => {
    void syncMobileBackNavigation(canGoBack);
  }, [canGoBack]);

  useEffect(() => {
    return setupNavigationControlListeners({ goBack, goForward });
  }, [goBack, goForward]);
}
