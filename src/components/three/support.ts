import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../hooks/useMotionFx';

let webglSupport: boolean | null = null;

function hasWebGL() {
  if (webglSupport !== null) return webglSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    webglSupport = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/** 3D is an enhancement: skipped without WebGL or when reduced motion is on. */
export const canUse3D = () =>
  typeof window !== 'undefined' && !prefersReducedMotion() && hasWebGL();

/**
 * `near` latches once the element is close, so the 3D chunk is only fetched
 * when needed; `visible` tracks the viewport so scenes stop rendering off-screen.
 */
export function useSceneVisibility<T extends HTMLElement>(margin = '600px 0px') {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nearIo = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        nearIo.disconnect();
      },
      { rootMargin: margin }
    );
    const visibleIo = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    nearIo.observe(el);
    visibleIo.observe(el);
    return () => {
      nearIo.disconnect();
      visibleIo.disconnect();
    };
  }, [margin]);

  return { ref, near, visible };
}
