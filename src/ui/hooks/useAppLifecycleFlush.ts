import { isBrowser } from '@utils/dom';
import { appLogger } from '@utils/logger';
import { useEffect, useRef } from 'react';
import { filter, fromEvent, merge, type Subscription } from 'rxjs';

export type LifecycleFlushHandler = () => Promise<void> | void;

export interface CloseRequestedEventLike {
  preventDefault(): void;
}

export type WindowCloseSubscriber = (
  handler: (event: CloseRequestedEventLike) => Promise<void> | void
) => Promise<() => void>;

export interface AppLifecycleFlushDependencies {
  readonly onFlush: LifecycleFlushHandler;
  readonly subscribeWindowClose?: WindowCloseSubscriber;
  readonly closeWindow?: () => Promise<void>;
}

async function subscribeTauriWindowClose(
  handler: (event: CloseRequestedEventLike) => Promise<void> | void
): Promise<() => void> {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow().onCloseRequested(handler);
}

async function closeTauriWindow(): Promise<void> {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  await getCurrentWindow().close();
}

/**
 * Attaches application lifecycle flush listeners:
 * - Mobile & Web backgrounding: RxJS stream on `visibilitychange` (`document.hidden === true`) and `pagehide`.
 * - Desktop window close: Tauri `onCloseRequested` interceptor that awaits `onFlush()` before re-triggering close.
 */
export function setupAppLifecycleFlush(deps: AppLifecycleFlushDependencies): () => void {
  let isCancelled = false;
  let isClosing = false;
  let subscription: Subscription | null = null;
  let unlistenWindowClose: (() => void) | undefined;

  const runFlushSafely = async (): Promise<void> => {
    try {
      await deps.onFlush();
    } catch (err) {
      appLogger.warn(`Lifecycle flush failed: ${String(err)}`, 'lifecycle');
    }
  };

  if (isBrowser()) {
    const hidden$ = fromEvent(document, 'visibilitychange').pipe(filter(() => document.hidden));
    const pageHide$ = fromEvent(window, 'pagehide');

    subscription = merge(hidden$, pageHide$).subscribe(() => {
      void runFlushSafely();
    });
  }

  const shouldBindWindowClose =
    Boolean(deps.subscribeWindowClose) || (!__IS_MOBILE__ && isBrowser());

  if (shouldBindWindowClose) {
    const subscribe = deps.subscribeWindowClose ?? subscribeTauriWindowClose;
    const closeWindow = deps.closeWindow ?? closeTauriWindow;

    void (async () => {
      try {
        const unlisten = await subscribe(async (event) => {
          if (isClosing) {
            return;
          }
          isClosing = true;
          event.preventDefault();
          try {
            await runFlushSafely();
          } finally {
            await closeWindow();
          }
        });

        if (isCancelled) {
          unlisten();
        } else {
          unlistenWindowClose = unlisten;
        }
      } catch {
        // Ignore when running outside a native Tauri desktop window (e.g., tests or browser preview)
      }
    })();
  }

  return () => {
    isCancelled = true;
    subscription?.unsubscribe();
    unlistenWindowClose?.();
  };
}

/**
 * Flushes pending state when the app goes to background (mobile/web) or when the desktop window is closed.
 */
export function useAppLifecycleFlush(onFlush: LifecycleFlushHandler): void {
  const onFlushRef = useRef<LifecycleFlushHandler>(onFlush);
  onFlushRef.current = onFlush;

  useEffect(() => {
    return setupAppLifecycleFlush({
      onFlush: () => onFlushRef.current(),
    });
  }, []);
}
