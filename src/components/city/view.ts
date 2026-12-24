import { prefersReducedMotion } from '../../hooks/useMotionFx';
import { hasWebGL } from '../three/support';

export type View = 'town' | 'simple';
const KEY = 'ridho-view';

export const townAvailable = () => hasWebGL();

/**
 * Every visit starts in the town. The exceptions are visitors whose system asks for
 * less motion, browsers that can't run it, and a choice made earlier in this tab.
 */
export function initialView(): View {
  if (!hasWebGL()) return 'simple';
  try {
    // Choices used to be kept for good, which locked people out of the town.
    localStorage.removeItem(KEY);
    const chosen = sessionStorage.getItem(KEY);
    if (chosen === 'town' || chosen === 'simple') return chosen;
  } catch {
    // Storage blocked: fall through to the default.
  }
  return prefersReducedMotion() ? 'simple' : 'town';
}

/** Lasts as long as the tab, so a reload keeps the choice and a new visit starts fresh. */
export function rememberView(view: View) {
  try {
    sessionStorage.setItem(KEY, view);
  } catch {
    // Not remembered, still applied for this visit.
  }
}
