"use client";

export const BEFORE_NAVIGATION = "quran-center:before-navigation";
export type NavigationRequest = CustomEvent<{ action: () => void }>;

/** Client actions that leave the page (e.g. sign-out) can honor unsaved form guards. */
export function requestNavigation(action: () => void) {
  const event: NavigationRequest = new CustomEvent(BEFORE_NAVIGATION, { cancelable: true, detail: { action } });
  if (window.dispatchEvent(event)) action();
}
