import { useEffect, useLayoutEffect } from 'react';

/**
 * Pure DOM and browser environment utility helpers for SSR/Node safety.
 */

/**
 * Returns true if window is defined in the current runtime.
 */
export const hasWindow = (): boolean => typeof window !== 'undefined';

/**
 * Returns true if document is defined in the current runtime.
 */
export const hasDocument = (): boolean => typeof document !== 'undefined';

/**
 * Returns true if executed in a standard browser runtime with window and document available.
 */
export const isBrowser = (): boolean => hasWindow() && hasDocument();

/**
 * Isomorphic layout effect hook that safely resolves to useLayoutEffect in the browser
 * and useEffect in server-side/Node environments.
 */
export const useIsomorphicLayoutEffect = hasWindow() ? useLayoutEffect : useEffect;

/**
 * Returns true if the IntersectionObserver API is supported in the current environment.
 */
export const hasIntersectionObserver = (): boolean => typeof IntersectionObserver !== 'undefined';

/**
 * Returns true if the ResizeObserver API is supported in the current environment.
 */
export const hasResizeObserver = (): boolean => typeof ResizeObserver !== 'undefined';

/**
 * Returns true if the localStorage API is available in the current runtime.
 */
export const hasLocalStorage = (): boolean => typeof localStorage !== 'undefined';

/**
 * Safely queries a single DOM element matching the selector.
 * Returns null in non-browser runtimes or when the element is not found.
 */
export function selectElement<E extends Element = HTMLElement>(
  selector: string,
  parent?: ParentNode
): E | null {
  if (parent) {
    return parent.querySelector<E>(selector);
  }
  if (!hasDocument()) return null;
  return document.querySelector<E>(selector);
}

/**
 * Safely queries all DOM elements matching the selector.
 * Returns an empty array in non-browser runtimes or when no elements match.
 */
export function selectElements<E extends Element = HTMLElement>(
  selector: string,
  parent?: ParentNode
): E[] {
  if (parent) {
    return Array.from(parent.querySelectorAll<E>(selector));
  }
  if (!hasDocument()) return [];
  return Array.from(document.querySelectorAll<E>(selector));
}

/**
 * Safely triggers scrollTo on the provided HTMLElement container, falling back to window when omitted.
 */
export function safeScrollTo(options: ScrollToOptions, container: HTMLElement | null = null): void {
  if (container) {
    container.scrollTo?.(options);
    return;
  }
  if (hasWindow()) {
    window.scrollTo?.(options);
  }
}

/**
 * Safely triggers window.scrollBy if window and scrollBy are defined.
 */
export function safeScrollBy(x: number, y: number): void {
  if (hasWindow() && typeof window.scrollBy === 'function') {
    window.scrollBy(x, y);
  }
}

/**
 * Safely invokes window.requestAnimationFrame if available.
 */
export function safeRequestAnimationFrame(callback: FrameRequestCallback): number | null {
  if (hasWindow() && typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(callback);
  }
  return null;
}

/**
 * Retrieves the viewport width or returns a fallback when running outside the browser.
 */
export function getViewportWidth(fallback = 1024): number {
  return hasWindow() ? window.innerWidth : fallback;
}

/**
 * Retrieves the viewport height or returns a fallback when running outside the browser.
 */
export function getViewportHeight(fallback = 768): number {
  return hasWindow() ? window.innerHeight : fallback;
}

/**
 * Retrieves the device pixel ratio or returns a fallback.
 */
export function getDevicePixelRatio(fallback = 1): number {
  return hasWindow() ? window.devicePixelRatio || fallback : fallback;
}

/**
 * Safely retrieves the current window selection.
 */
export function getWindowSelection(): Selection | null {
  return hasWindow() && typeof window.getSelection === 'function' ? window.getSelection() : null;
}

const EDITABLE_ELEMENT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Returns true when the given DOM event target is an editable form control or contentEditable element.
 * Safe to call in SSR/Node environments where `HTMLElement` is undefined.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target) {
    return false;
  }
  if ('isContentEditable' in target && target.isContentEditable === true) {
    return true;
  }
  return (
    'tagName' in target &&
    typeof target.tagName === 'string' &&
    EDITABLE_ELEMENT_TAGS.has(target.tagName.toUpperCase())
  );
}

/**
 * Custom DOM event dispatched by the Android platform plugin when the system back button or gesture is triggered.
 */
export const ANDROID_BACK_EVENT = 'scholarium:android-back';

/**
 * Synchronizes Android system bar icon appearance with the active theme when running on mobile.
 */
export async function syncMobileSystemBars(isDark: boolean): Promise<void> {
  if (!__IS_MOBILE__ || !hasWindow()) {
    return;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('plugin:scholarium-android|set_system_bars', { isDark });
  } catch {
    // Ignore when running outside a Tauri mobile runtime (e.g., tests or browser preview)
  }
}

/**
 * Synchronizes whether Android's OnBackPressedDispatcher should intercept back events
 * (enabled when the app has overlays or view history to pop, disabled on root for native predictive back).
 */
export async function syncMobileBackNavigation(enabled: boolean): Promise<void> {
  if (!__IS_MOBILE__ || !hasWindow()) {
    return;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('plugin:scholarium-android|set_back_navigation_enabled', { enabled });
  } catch {
    // Ignore when running outside a Tauri mobile runtime (e.g., tests or browser preview)
  }
}
