import { type BackHandler, NavigationHistory } from '@core/utils/navigationHistory';
import type { BookMetadata } from '@domain/BookMetadata';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export type { BackHandler } from '@core/utils/navigationHistory';

export type AppViewMode = 'library' | 'reader' | 'settings';
export type LibraryTabId = 'recents' | 'all' | 'highlights' | 'lists';

export interface NavigationContextValue {
  readonly currentView: AppViewMode;
  readonly previousView: AppViewMode | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly libraryTab: LibraryTabId;
  readonly selectedBook: BookMetadata | null;
  setCurrentView(view: AppViewMode): void;
  setLibraryTab(tab: LibraryTabId): void;
  openReader(book?: BookMetadata): void;
  openSettings(): void;
  goBack(): boolean;
  goForward(): boolean;
  registerBackHandler(handler: BackHandler): () => void;
}

export const NavigationContext = createContext<NavigationContextValue | null>(null);

export interface NavigationProviderProps {
  readonly children?: ReactNode;
  readonly initialView?: AppViewMode;
  readonly initialLibraryTab?: LibraryTabId;
}

function useNavigationHistory(initialView: AppViewMode): NavigationHistory<AppViewMode> {
  const historyRef = useRef<NavigationHistory<AppViewMode> | null>(null);
  if (!historyRef.current) {
    // 'library' always stays at the bottom of the back stack (size === 1 means root -> exit on mobile)
    const initialStack: readonly AppViewMode[] =
      initialView === 'library' ? ['library'] : ['library', initialView];
    historyRef.current = new NavigationHistory<AppViewMode>(initialStack);
  }
  const history = historyRef.current;

  useSyncExternalStore(
    history.subscribe,
    () => history.version,
    () => history.version
  );

  return history;
}

export function NavigationProvider({
  children,
  initialView = 'library',
  initialLibraryTab = 'recents',
}: NavigationProviderProps) {
  const history = useNavigationHistory(initialView);

  const [libraryTab, setLibraryTab] = useState<LibraryTabId>(initialLibraryTab);
  const [selectedBook, setSelectedBook] = useState<BookMetadata | null>(null);

  const setCurrentView = useCallback(
    (view: AppViewMode) => {
      history.push(view);
    },
    [history]
  );

  const openReader = useCallback(
    (book?: BookMetadata) => {
      if (book) {
        setSelectedBook(book);
      }
      history.push('reader');
    },
    [history]
  );

  const openSettings = useCallback(() => {
    history.push('settings');
  }, [history]);

  const goBack = useCallback((): boolean => history.goBack(), [history]);
  const goForward = useCallback((): boolean => history.goForward(), [history]);

  const registerBackHandler = useCallback(
    (handler: BackHandler): (() => void) => history.registerBackHandler(handler),
    [history]
  );

  const currentView = history.current ?? 'library';
  const previousView = history.previous ?? null;
  const canGoBack = history.canGoBack;
  const canGoForward = history.canGoForward;

  const value = useMemo<NavigationContextValue>(
    () => ({
      currentView,
      previousView,
      canGoBack,
      canGoForward,
      libraryTab,
      selectedBook,
      setCurrentView,
      setLibraryTab,
      openReader,
      openSettings,
      goBack,
      goForward,
      registerBackHandler,
    }),
    [
      currentView,
      previousView,
      canGoBack,
      canGoForward,
      libraryTab,
      selectedBook,
      setCurrentView,
      openReader,
      openSettings,
      goBack,
      goForward,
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
