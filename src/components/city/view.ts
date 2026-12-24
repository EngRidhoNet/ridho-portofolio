import { prefersReducedMotion } from '../../hooks/useMotionFx';
import { hasWebGL } from '../three/support';

export type View = 'town' | 'simple';
const KEY = 'ridho-view';

export const townAvailable = () => hasWebGL();

/** The town, unless the visitor chose otherwise, asked for less motion, or can't run it. */
export function initialView(): View {
  if (!hasWebGL()) return 'simple';
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'town' || stored === 'simple') return stored;
  } catch {
    // Storage blocked: fall through to the default.
  }
  return prefersReducedMotion() ? 'simple' : 'town';
}

export function rememberView(view: View) {
  try {
    localStorage.setItem(KEY, view);
  } catch {
    // Not remembered, still applied for this visit.
  }
}
