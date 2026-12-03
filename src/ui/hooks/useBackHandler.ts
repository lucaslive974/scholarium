import { type BackHandler, NavigationContext } from '@providers/NavigationContext';
import { useContext, useEffect, useRef } from 'react';

/**
 * Registers an overlay/modal back handler on the NavigationContext LIFO stack while `isActive` is true.
 * Safely degrades to a no-op when rendered outside a NavigationProvider (e.g., isolated component tests).
 */
export function useBackHandler(isActive: boolean, handler?: BackHandler): void {
  const navigation = useContext(NavigationContext);
  const registerBackHandler = navigation?.registerBackHandler;
  const handlerRef = useRef<BackHandler | undefined>(undefined);
  handlerRef.current = handler;

  const hasHandler = Boolean(handler);

  useEffect(() => {
    if (!isActive || !hasHandler || !registerBackHandler) {
      return;
    }

    return registerBackHandler(() => handlerRef.current?.());
  }, [isActive, hasHandler, registerBackHandler]);
}
