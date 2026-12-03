import type { BookMetadata } from '@domain/BookMetadata';
import { useStack } from '@hooks/useStack';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';

export type AppViewMode = 'library' | 'reader' | 'settings';
export type LibraryTabId = 'recents' | 'all' | 'highlights' | 'lists';

/**
 * Overlay/modal back interceptor.
 * Returning `false` explicitly passes the back event down to lower handlers or the view stack.
 * Returning `true` or `void` marks the back event as consumed.
 */
export type BackHandler = (() => boolean) | (() => void);

/**
 * Executes registered back handlers in LIFO order, short-circuiting on the first handler
 * that consumes the back action (returns `true` or `void`).
 */
export function runBackHandlers(handlers: readonly BackHandler[]): boolean {
  return [...handlers].reverse().some((handler) => handler() !== false);
}

export interface NavigationContextValue {
  readonly currentView: AppViewMode;
  readonly previousView: AppViewMode | null;
  readonly canGoBack: boolean;
  readonly libraryTab: LibraryTabId;
  readonly selectedBook: BookMetadata | null;
  setCurrentView(view: AppViewMode): void;
  setLibraryTab(tab: LibraryTabId): void;
  openReader(book?: BookMetadata): void;
  openSettings(): void;
  goBack(): boolean;
  registerBackHandler(handler: BackHandler): () => void;
}

export const NavigationContext = createContext<NavigationContextValue | null>(null);

export interface NavigationProviderProps {
  readonly children?: ReactNode;
  readonly initialView?: AppViewMode;
  readonly initialLibraryTab?: LibraryTabId;
}

export function NavigationProvider({
  children,
  initialView = 'library',
  initialLibraryTab = 'recents',
}: NavigationProviderProps) {
  // 'library' always stays at the bottom of the stack (size === 1 means root -> exit on mobile)
  const viewStack = useStack<AppViewMode>(
    initialView === 'library' ? ['library'] : ['library', initialView]
  );
  const backHandlers = useStack<BackHandler>();

  const [libraryTab, setLibraryTab] = useState<LibraryTabId>(initialLibraryTab);
  const [selectedBook, setSelectedBook] = useState<BookMetadata | null>(null);

  const setCurrentView = useCallback(
    (view: AppViewMode) => {
      if (viewStack.peek() === view) {
        return;
      }
      viewStack.push(view);
    },
    [viewStack]
  );

  const openReader = useCallback(
    (book?: BookMetadata) => {
      if (book) {
        setSelectedBook(book);
      }
      setCurrentView('reader');
    },
    [setCurrentView]
  );

  const openSettings = useCallback(() => {
    setCurrentView('settings');
  }, [setCurrentView]);

  const goBack = useCallback((): boolean => {
    if (runBackHandlers(backHandlers.items)) {
      return true;
    }

    if (viewStack.size <= 1) {
      return false;
    }

    viewStack.pop();
    return true;
  }, [backHandlers, viewStack]);

  const registerBackHandler = useCallback(
    (handler: BackHandler): (() => void) => {
      backHandlers.push(handler);
      return () => {
        backHandlers.remove(handler);
      };
    },
    [backHandlers]
  );

  const currentView = viewStack.peek() ?? 'library';
  const previousView = viewStack.previous() ?? null;
  const canGoBack = viewStack.size > 1 || !backHandlers.isEmpty;

  const value = useMemo<NavigationContextValue>(
    () => ({
      currentView,
      previousView,
      canGoBack,
      libraryTab,
      selectedBook,
      setCurrentView,
      setLibraryTab,
      openReader,
      openSettings,
      goBack,
      registerBackHandler,
    }),
    [
      currentView,
      previousView,
      canGoBack,
      libraryTab,
      selectedBook,
      setCurrentView,
      openReader,
      openSettings,
      goBack,
      registerBackHandler,
    ]
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): NavigationContextValue {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
}
