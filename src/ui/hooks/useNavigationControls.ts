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
}

function isBackKeyEvent(event: KeyboardEvent): boolean {
  if (event.key === 'BrowserBack') {
    return true;
  }
  return (
    event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    event.key === 'ArrowLeft' &&
    !isEditableTarget(event.target)
  );
}

/**
 * Attaches global navigation back listeners via RxJS streams:
 * - Android hardware/gesture back event dispatched by ScholariumPlatformPlugin (`scholarium:android-back`)
 * - Keyboard `BrowserBack` and `Alt + ArrowLeft` (outside editable fields)
 * - Mouse side Back button (`mouseup` button 3)
 */
export function setupNavigationControlListeners(deps: NavigationControlDependencies): () => void {
  if (!isBrowser()) {
    return () => {};
  }

  const androidBack$ = fromEvent(window, ANDROID_BACK_EVENT).pipe(map(() => null));

  const keyBack$ = fromEvent<KeyboardEvent>(window, 'keydown').pipe(
    filter((event) => !event.defaultPrevented && isBackKeyEvent(event))
  );

  const mouseBack$ = fromEvent<MouseEvent>(window, 'mouseup').pipe(
    filter((event) => event.button === 3)
  );

  const subscription = merge(androidBack$, keyBack$, mouseBack$).subscribe((preventableEvent) => {
    if (deps.goBack()) {
      preventableEvent?.preventDefault();
    }
  });

  return () => {
    subscription.unsubscribe();
  };
}

/**
 * Synchronizes Android native back interception state with `canGoBack` and registers global back listeners.
 */
export function useNavigationControls(): void {
  const { canGoBack, goBack } = useNavigation();

  useEffect(() => {
    void syncMobileBackNavigation(canGoBack);
  }, [canGoBack]);

  useEffect(() => {
    return setupNavigationControlListeners({ goBack });
  }, [goBack]);
}
